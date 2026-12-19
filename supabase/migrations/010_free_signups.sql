-- Free packs (FROSTBITE, 19 Dec 2026). New table only; nothing existing is touched.
-- One row per email per free pack. confirmed_at is set when they open the emailed sign-in link (proves the address is theirs).
-- Only confirmed addresses are added to the Kit "Prompts list"; kit_synced_at records when that happened.
-- Same lockdown as the other unposed_ tables: RLS on, no policies, no grants for anon/authenticated (service key only).

create table if not exists public.unposed_free_signups (
  email         text not null check (email = lower(email)),
  product_id    text not null,
  created_at    timestamptz not null default now(),
  confirmed_at  timestamptz,
  kit_synced_at timestamptz,
  primary key (email, product_id)
);
create index if not exists unposed_free_signups_pending_idx on public.unposed_free_signups (created_at) where confirmed_at is not null and kit_synced_at is null;
alter table public.unposed_free_signups enable row level security;
revoke all on public.unposed_free_signups from anon, authenticated;
comment on table public.unposed_free_signups is 'UNPOSED: free pack signups (e.g. frostbite). Private, service key only.';
