-- Love note wall (Allie, 19 Dec 2026): members can now read each other's notes.
-- Existing notes were written under "this goes to Allie", so they stay private (public = false).
-- Only notes written after the wall launched, under the new "everyone can see this" wording, are public.
-- Adds columns only. Email is never returned to members: the wall shows display_name (or "A member").

alter table public.unposed_love_notes
  add column if not exists display_name text check (display_name is null or char_length(display_name) between 1 and 40),
  add column if not exists public boolean not null default false;
create index if not exists unposed_love_notes_wall_idx on public.unposed_love_notes (created_at desc) where public;
