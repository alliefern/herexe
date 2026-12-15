-- her.exe events: guest RSVPs for Kate's parties (The Reboot first, more later)
-- Run once in the Supabase SQL editor after 001_members.sql (or `supabase db push`).
--
-- Nothing here is readable from the browser. Applications and reference photos are only
-- touched by the /api/collab functions using the service role key:
--   start  -> creates the row and hands out one-time upload links
--   submit -> checks the photos landed, saves the answers
--   admin  -> Allie's review page, behind COLLAB_ADMIN_KEY

create table public.collab_applications (
  id               uuid primary key default gen_random_uuid(),
  event            text not null,                      -- 'reboot-2026'
  status           text not null default 'uploading'
                   check (status in ('uploading', 'pending', 'shortlist', 'accepted', 'declined', 'withdrawn')),
  headliner        boolean not null default false,     -- one of the 5 collaborators on the main carousel
  token_hash       text not null,                      -- sha256 of the one-time token that lets the browser finish its own RSVP
  email            text not null,
  creator_name     text not null default '',
  creator_handle   text not null default '',
  character_name   text not null default '',
  character_handle text not null default '',
  answers          jsonb not null default '{}',        -- everything else from the form
  photos           jsonb not null default '[]',        -- [{ "path": "...", "kind": "ref" | "outfit" }]
  admin_notes      text not null default '',
  created_at       timestamptz not null default now(),
  submitted_at     timestamptz,
  updated_at       timestamptz not null default now()
);

-- One RSVP per email per event. Half-finished uploads don't count, so a dropped connection never locks anyone out.
create unique index collab_one_per_email
  on public.collab_applications (event, lower(email))
  where status not in ('uploading', 'withdrawn');

create index collab_by_event on public.collab_applications (event, status, submitted_at desc);

alter table public.collab_applications enable row level security;
-- No policies on purpose: anon and logged-in members can't read or write this table at all.
revoke all on public.collab_applications from anon, authenticated;

create or replace function public.touch_collab()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  new.id = old.id;
  new.created_at = old.created_at;
  return new;
end;
$$;

create trigger collab_touch before update on public.collab_applications
  for each row execute function public.touch_collab();

-- Private bucket for reference photos. No storage policies: uploads only work through
-- the signed links /api/collab/start creates, and viewing only through signed links on the review page.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('collab-refs', 'collab-refs', false, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
