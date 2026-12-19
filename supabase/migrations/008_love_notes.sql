-- Love notes (Allie, 19 Dec 2026): the little letter on the members area where people leave her a message.
-- New table only. Nothing existing is touched. Same lockdown as the other unposed_ tables:
-- RLS on, no policies, no grants for anon/authenticated. Only the herexe Vercel functions (service key) can read or write.

create table if not exists public.unposed_love_notes (
  id         bigint generated always as identity primary key,
  email      text not null check (email = lower(email)),   -- the signed-in member's email; shown to Allie only
  message    text not null check (char_length(message) between 1 and 600),
  created_at timestamptz not null default now()
);
create index if not exists unposed_love_notes_email_idx on public.unposed_love_notes (email, created_at desc);
alter table public.unposed_love_notes enable row level security;
revoke all on public.unposed_love_notes from anon, authenticated;
comment on table public.unposed_love_notes is 'UNPOSED: messages members leave for Allie via the letter icon in the members area. Private, service key only.';
