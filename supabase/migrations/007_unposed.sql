-- UNPOSED members area (Allie, 18 Dec 2026). Replaces the old members area (001_members.sql, never applied).
-- Lives in the shared myiprefinery project, so everything is prefixed `unposed_` and nothing here touches
-- auth.users, the existing sign-up trigger, or any other app's tables. Login is our own email magic link
-- (api/unposed-*.js), not Supabase Auth.
--
-- Lockdown: RLS on, no policies, no grants for anon/authenticated. Only the herexe Vercel functions
-- (service key) can read or write.

create table if not exists public.unposed_members (
  email           text primary key check (email = lower(email)),
  characters      jsonb   not null default '[]'::jsonb,
  active_character text,
  sound           boolean not null default true,
  created_at      timestamptz not null default now(),
  last_login_at   timestamptz
);
comment on table public.unposed_members is 'UNPOSED: people who have signed in to herexe.com/members. characters = their saved character notes (jsonb array). Private, service key only.';

create table if not exists public.unposed_access (
  email      text not null check (email = lower(email)),
  product_id text not null,
  source     text not null default 'stripe',   -- stripe | gift | comp
  reference  text,                              -- Stripe checkout session id
  granted_at timestamptz not null default now(),
  primary key (email, product_id)
);
comment on table public.unposed_access is 'UNPOSED: who owns what, keyed by the email they paid with. Only the Stripe webhook (or Allie, by hand) adds rows.';

create table if not exists public.unposed_login_tokens (
  token_hash text primary key,                  -- sha256 of the link token; the token itself is only ever in the email
  email      text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);
create index if not exists unposed_login_tokens_email_idx on public.unposed_login_tokens (email, created_at desc);
comment on table public.unposed_login_tokens is 'UNPOSED: one-time magic-link tokens. Single use, 30 minutes. Safe to delete rows older than a day.';

-- The prompt text itself is not in the database. It ships as AES-256-GCM ciphertext (api/_data/unposed.enc.js)
-- and is decrypted on the server with UNPOSED_DATA_KEY, so the public repo never holds readable prompts.

create table if not exists public.unposed_waitlist (
  email      text not null check (email = lower(email)),
  product_id text not null,
  created_at timestamptz not null default now(),
  primary key (email, product_id)
);

alter table public.unposed_members      enable row level security;
alter table public.unposed_access       enable row level security;
alter table public.unposed_login_tokens enable row level security;
alter table public.unposed_waitlist     enable row level security;

revoke all on public.unposed_members, public.unposed_access, public.unposed_login_tokens,
              public.unposed_waitlist from anon, authenticated;
