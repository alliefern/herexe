-- After Hours: 2027 (a her.exe event): guest applications for Kate Francis's NYE party (herexe.com/collab)
-- Lives in the shared "myiprefinery" Supabase project (not the members-area project).
-- Run once in that project's SQL editor. Only creates collab_* objects, so it touches nothing else.
--
-- Nothing here is readable or writable from the browser. Every read and write goes through
-- the Vercel functions in api/collab-*.js with the service key, so applicant emails and
-- reference photos are never exposed to the public anon key.

create table if not exists public.collab_applications (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  event           text not null default 'after-hours-2027',
  status          text not null default 'pending'
                  check (status in ('pending', 'approved', 'waitlist', 'rejected')),

  -- the human
  applicant_name  text not null check (char_length(applicant_name) between 1 and 80),
  email           text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  applicant_ig    text not null check (applicant_ig ~ '^[a-zA-Z0-9_.]{1,30}$'),

  -- the character
  character_name  text not null check (char_length(character_name) between 1 and 80),
  character_ig    text not null check (character_ig ~ '^[a-zA-Z0-9_.]{1,30}$'),
  bio             text not null default '' check (char_length(bio) <= 160),
  personality     text not null default '' check (char_length(personality) <= 80),
  style           text not null default '' check (char_length(style) <= 80),

  -- the look
  hair            text not null default '' check (char_length(hair) <= 120),
  eyes            text not null default '' check (char_length(eyes) <= 120),
  skin            text not null default '' check (char_length(skin) <= 120),
  signature       text not null default '' check (char_length(signature) <= 400),

  -- reference photos in the private collab-refs bucket
  ref_paths       text[] not null check (cardinality(ref_paths) between 3 and 6),
  outfit_path     text,

  -- house rules
  rules_never     text not null default '' check (char_length(rules_never) <= 600),
  rules_always    text not null default '' check (char_length(rules_always) <= 600),

  -- party fit + story
  outfit_choice   text not null check (outfit_choice in ('pick', 'own', 'stylist')),
  outfit_vibe     text not null default '' check (char_length(outfit_vibe) <= 80),
  outfit_notes    text not null default '' check (char_length(outfit_notes) <= 400),
  knows_kate      text not null default '' check (char_length(knows_kate) <= 80),
  story           text not null default '' check (char_length(story) <= 600),
  midnight_plan   text not null default '' check (char_length(midnight_plan) <= 300),
  comfort         text[] not null default '{}',

  -- opt-ins
  reel_opt_in     boolean not null default false,
  future_events   boolean not null default false,
  sponsored_looks boolean not null default false,

  -- door check + fine print, stored with the time they were ticked
  consents        jsonb not null,

  -- review
  review_note     text not null default '',
  reviewed_at     timestamptz
);

-- One application per character per event.
create unique index if not exists collab_one_per_character
  on public.collab_applications (event, lower(character_ig));
create index if not exists collab_by_status on public.collab_applications (event, status, created_at);

-- RLS on with no policies = the anon and authenticated roles can't touch it. Service key only.
alter table public.collab_applications enable row level security;

-- Private bucket for reference photos. 10 MB per image, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('collab-refs', 'collab-refs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
-- No storage policies on purpose: uploads use one-time signed URLs minted by api/collab-upload.js,
-- and the review page reads photos through short-lived signed URLs from api/collab-review.js.

comment on table public.collab_applications is
  'HER.EXE / AFTER HOURS 2027: guest RSVPs for Kate Francis''s NYE party from herexe.com/collab. Written and read only by the herexe Vercel functions (service key). Holds applicant emails and links to reference photos in the private collab-refs bucket, so keep it private. Delete photos after the event.';
