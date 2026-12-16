-- After Hours: 2027 guest lounge (herexe.com/collab/lounge) and Allie's backstage (/collab/backstage).
-- Same shared "myiprefinery" project as 002_collab.sql. Only adds lounge_* objects and a few
-- columns on collab_applications, so it touches nothing else in the project.
--
-- Lockdown: every table below has RLS on and NO policies, and anon/authenticated lose every grant.
-- The browser never talks to these tables. Every read and write goes through api/lounge.js
-- (scoped to the one guest whose private key was sent) or api/lounge-admin.js (Allie's admin key),
-- both using the service key. So a guest can't see anyone's reference photos, anyone else's
-- proofs, or hidden posts, even with the public anon key and a lot of free time.

-- ─────────────────────────────────────────────────────────────
-- Guests = approved rows in collab_applications
-- ─────────────────────────────────────────────────────────────
alter table public.collab_applications
  add column if not exists photo_ops       text[] not null default '{}',
  add column if not exists lounge_key_hash text,          -- sha256 of the guest's private link key. Never the key itself.
  add column if not exists lounge_key_at   timestamptz,   -- when the current link was issued
  add column if not exists guest_rsvp      text,          -- the guest's own answer to the invitation
  add column if not exists guest_rsvp_at   timestamptz,
  add column if not exists lounge_bio      text not null default '',
  add column if not exists lounge_portrait text,          -- path in the private lounge bucket. Guest-chosen, shown to other guests.
  add column if not exists lounge_muted    boolean not null default false,
  add column if not exists lounge_seen_at  timestamptz;

alter table public.collab_applications
  drop constraint if exists collab_photo_ops_valid,
  add constraint collab_photo_ops_valid check (
    photo_ops <@ array['arrivals', 'step_repeat', 'photo_booth', 'midnight_table', 'morning_after']::text[]
  ),
  drop constraint if exists collab_guest_rsvp_valid,
  add constraint collab_guest_rsvp_valid check (guest_rsvp is null or guest_rsvp in ('attending', 'not_attending')),
  drop constraint if exists collab_lounge_bio_len,
  add constraint collab_lounge_bio_len check (char_length(lounge_bio) <= 200);

create unique index if not exists collab_lounge_key on public.collab_applications (lounge_key_hash)
  where lounge_key_hash is not null;

-- ─────────────────────────────────────────────────────────────
-- The lounge: posts, replies, reports
-- ─────────────────────────────────────────────────────────────
create table if not exists public.lounge_posts (
  id            uuid primary key default gen_random_uuid(),
  event         text not null default 'after-hours-2027',
  guest_id      uuid not null references public.collab_applications (id) on delete cascade,
  body          text not null check (char_length(body) between 1 and 1000),
  photo_path    text,                                       -- lounge bucket, posts/<guest>/...
  photo_op      text check (photo_op is null or photo_op in ('arrivals', 'step_repeat', 'photo_booth', 'midnight_table', 'morning_after')),
  looking_for   boolean not null default false,             -- "looking for someone to shoot this with"
  attested      jsonb,                                      -- the house-rules tick for photo posts, with time
  created_at    timestamptz not null default now(),
  hidden_at     timestamptz,                                -- set by Allie. Hidden posts vanish for guests.
  hidden_reason text not null default ''
);
create index if not exists lounge_posts_feed on public.lounge_posts (event, created_at desc);

create table if not exists public.lounge_replies (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.lounge_posts (id) on delete cascade,
  guest_id   uuid not null references public.collab_applications (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 600),
  created_at timestamptz not null default now(),
  hidden_at  timestamptz
);
create index if not exists lounge_replies_by_post on public.lounge_replies (post_id, created_at);

create table if not exists public.lounge_reports (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid references public.lounge_posts (id) on delete cascade,
  reply_id    uuid references public.lounge_replies (id) on delete cascade,
  guest_id    uuid not null references public.collab_applications (id) on delete cascade,
  reason      text not null default '' check (char_length(reason) <= 300),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  check ((post_id is null) <> (reply_id is null))
);
create unique index if not exists lounge_one_report_post on public.lounge_reports (post_id, guest_id) where post_id is not null;
create unique index if not exists lounge_one_report_reply on public.lounge_reports (reply_id, guest_id) where reply_id is not null;

-- ─────────────────────────────────────────────────────────────
-- Find friends: "shoot with me?" requests between guests
-- ─────────────────────────────────────────────────────────────
create table if not exists public.lounge_pairs (
  id         uuid primary key default gen_random_uuid(),
  from_guest uuid not null references public.collab_applications (id) on delete cascade,
  to_guest   uuid not null references public.collab_applications (id) on delete cascade,
  photo_op   text not null check (photo_op in ('arrivals', 'step_repeat', 'photo_booth', 'midnight_table', 'morning_after')),
  note       text not null default '' check (char_length(note) <= 300),
  status     text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_guest <> to_guest)
);
create unique index if not exists lounge_one_pair on public.lounge_pairs (from_guest, to_guest, photo_op);

-- ─────────────────────────────────────────────────────────────
-- For your approval: photos Allie made, and every guest's yes / edits / pull
-- ─────────────────────────────────────────────────────────────
create table if not exists public.lounge_proofs (
  id          uuid primary key default gen_random_uuid(),
  event       text not null default 'after-hours-2027',
  photo_op    text not null check (photo_op in ('arrivals', 'step_repeat', 'photo_booth', 'midnight_table', 'morning_after')),
  title       text not null default '' check (char_length(title) <= 120),
  caption     text not null default '' check (char_length(caption) <= 2200),
  image_path  text not null,                                -- lounge bucket, proofs/...
  version     int  not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  archived_at timestamptz
);

-- One row per guest in the photo. A photo only clears when everyone in it has said yes.
create table if not exists public.lounge_proof_guests (
  proof_id   uuid not null references public.lounge_proofs (id) on delete cascade,
  guest_id   uuid not null references public.collab_applications (id) on delete cascade,
  status     text not null default 'awaiting' check (status in ('awaiting', 'approved', 'edits', 'pulled')),
  note       text not null default '' check (char_length(note) <= 1000),
  decided_at timestamptz,
  primary key (proof_id, guest_id)
);
create index if not exists lounge_proofs_by_guest on public.lounge_proof_guests (guest_id);

-- Paper trail: every decision, edit request and new version.
create table if not exists public.lounge_proof_log (
  id         bigint generated always as identity primary key,
  proof_id   uuid not null references public.lounge_proofs (id) on delete cascade,
  guest_id   uuid references public.collab_applications (id) on delete set null, -- null = Allie
  action     text not null,                                 -- approved | edits | pulled | new_version | created
  note       text not null default '',
  version    int  not null,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Lockdown
-- ─────────────────────────────────────────────────────────────
alter table public.lounge_posts        enable row level security;
alter table public.lounge_replies      enable row level security;
alter table public.lounge_reports      enable row level security;
alter table public.lounge_pairs        enable row level security;
alter table public.lounge_proofs       enable row level security;
alter table public.lounge_proof_guests enable row level security;
alter table public.lounge_proof_log    enable row level security;

revoke all on public.lounge_posts, public.lounge_replies, public.lounge_reports, public.lounge_pairs,
              public.lounge_proofs, public.lounge_proof_guests, public.lounge_proof_log
  from anon, authenticated;
revoke all on public.collab_applications from anon, authenticated;

-- Private bucket for lounge portraits, lounge photos and proofs. No storage policies on purpose:
-- uploads use one-time signed URLs and every view is a 1-hour signed link minted by the server
-- for someone allowed to see it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lounge', 'lounge', false, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

comment on table public.lounge_proofs is
  'HER.EXE / AFTER HOURS 2027: photos Allie generated, waiting on guest approval at herexe.com/collab/lounge. Service key only.';
