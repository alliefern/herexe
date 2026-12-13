-- her.exe members area
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- Public: catalogue metadata (titles, prices, lesson names).
-- Private: lesson bodies, videos and downloads. Only readable by members who own the file.

create extension if not exists citext;

-- ─────────────────────────────────────────────────────────────
-- Profiles
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     citext not null unique
               check (username ~ '^[a-zA-Z0-9_.]{3,24}$'),
  display_name text not null default '',
  avatar       text not null default 'pink',
  bio          text not null default '' check (char_length(bio) <= 280),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "read own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ─────────────────────────────────────────────────────────────
-- Catalogue
-- ─────────────────────────────────────────────────────────────
create table public.products (
  id              text primary key,                 -- 'pack', 'course', ...
  file_no         int  not null,                    -- FILE 001
  kind            text not null,                    -- 'Course', 'Scene pack', 'Skill'
  title           text not null,
  tagline         text not null default '',
  description     text not null default '',
  price_cents     int  not null default 0,
  currency        text not null default 'usd',
  stripe_price_id text,                             -- price_... from Stripe
  cover           text not null default '',         -- '/city.webp'
  accent          text not null default 'hot',      -- hot | lime | ink | pink | ice
  status          text not null default 'draft'
                  check (status in ('draft', 'live', 'soon', 'retired')),
  release_at      timestamptz,                      -- real date only. never fake a countdown.
  includes        text[] not null default '{}',     -- buying this also unlocks these ids
  upgrade_from    text references public.products (id),
  upgrade_coupon  text,                             -- Stripe coupon id applied when buyer owns upgrade_from
  sort            int  not null default 0,
  created_at      timestamptz not null default now()
);

create table public.modules (
  id         text primary key,
  product_id text not null references public.products (id) on delete cascade,
  title      text not null,
  sort       int  not null default 0
);

create table public.lessons (
  id           text primary key,
  product_id   text not null references public.products (id) on delete cascade,
  module_id    text references public.modules (id) on delete set null,
  title        text not null,
  summary      text not null default '',
  duration_min int  not null default 0,
  is_preview   boolean not null default false,      -- free taster lesson
  sort         int  not null default 0
);

-- The paid part. Separate table so the RLS rule is impossible to get wrong.
create table public.lesson_content (
  lesson_id  text primary key references public.lessons (id) on delete cascade,
  body_md    text not null default '',
  video_url  text,
  downloads  jsonb not null default '[]'            -- [{ "label": "Workbook", "url": "https://..." }]
);

alter table public.products       enable row level security;
alter table public.modules        enable row level security;
alter table public.lessons        enable row level security;
alter table public.lesson_content enable row level security;

create policy "catalogue is public" on public.products
  for select using (status <> 'draft');
create policy "modules are public" on public.modules
  for select using (exists (select 1 from public.products p where p.id = product_id and p.status <> 'draft'));
create policy "lesson titles are public" on public.lessons
  for select using (exists (select 1 from public.products p where p.id = product_id and p.status <> 'draft'));

-- ─────────────────────────────────────────────────────────────
-- Ownership
-- ─────────────────────────────────────────────────────────────
create table public.entitlements (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  source     text not null default 'stripe',        -- stripe | gift | comp | claim
  reference  text,                                  -- Stripe checkout session id
  granted_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- Bought before they had an account. Claimed automatically on sign-up.
create table public.pending_entitlements (
  email      citext not null,
  product_id text not null references public.products (id) on delete cascade,
  reference  text,
  created_at timestamptz not null default now(),
  primary key (email, product_id)
);

alter table public.entitlements         enable row level security;
alter table public.pending_entitlements enable row level security;

create policy "read own entitlements" on public.entitlements
  for select using (auth.uid() = user_id);
-- No insert/update policies: only the service role (Stripe webhook) can grant.

create or replace function public.owns(p_product text)
returns boolean language sql stable security definer set search_path = public as $$
  -- owning a bundle (e.g. the course) also unlocks whatever it includes (e.g. the pack)
  select exists (
    select 1 from public.entitlements e
    join public.products p on p.id = e.product_id
    where e.user_id = auth.uid()
      and (e.product_id = p_product or p_product = any (p.includes))
  );
$$;

create policy "members read what they own" on public.lesson_content
  for select using (
    exists (
      select 1 from public.lessons l
      where l.id = lesson_id and (l.is_preview or public.owns(l.product_id))
    )
  );

-- ─────────────────────────────────────────────────────────────
-- Progress + waitlist
-- ─────────────────────────────────────────────────────────────
create table public.lesson_progress (
  user_id      uuid not null references auth.users (id) on delete cascade,
  lesson_id    text not null references public.lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.waitlist (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.lesson_progress enable row level security;
alter table public.waitlist        enable row level security;

create policy "own progress read"   on public.lesson_progress for select using (auth.uid() = user_id);
create policy "own progress write"  on public.lesson_progress for insert with check (auth.uid() = user_id);
create policy "own progress delete" on public.lesson_progress for delete using (auth.uid() = user_id);

create policy "own waitlist read"   on public.waitlist for select using (auth.uid() = user_id);
create policy "own waitlist write"  on public.waitlist for insert with check (auth.uid() = user_id);
create policy "own waitlist delete" on public.waitlist for delete using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- Sign-up: create profile from metadata, claim anything bought under that email
-- ─────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), new.raw_user_meta_data ->> 'username')
  );

  insert into public.entitlements (user_id, product_id, source, reference)
  select new.id, p.product_id, 'claim', p.reference
  from public.pending_entitlements p
  where p.email = new.email
  on conflict do nothing;

  delete from public.pending_entitlements where email = new.email;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Checked live on the sign-up form. Returns a boolean only, never who owns it.
create or replace function public.username_available(p_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_username ~ '^[a-zA-Z0-9_.]{3,24}$'
     and not exists (select 1 from public.profiles where username = p_username::citext);
$$;

grant execute on function public.username_available(text) to anon, authenticated;

-- Only the server (/api/login) resolves a username to an email.
create or replace function public.email_for_username(p_username text)
returns text language sql stable security definer set search_path = public, auth as $$
  select u.email from auth.users u
  join public.profiles p on p.id = u.id
  where p.username = p_username::citext;
$$;

revoke execute on function public.email_for_username(text) from public, anon, authenticated;
grant  execute on function public.email_for_username(text) to service_role;

-- Only the server (Stripe webhook) matches a paying email to an existing member.
create or replace function public.user_id_for_email(p_email text)
returns uuid language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;

revoke execute on function public.user_id_for_email(text) from public, anon, authenticated;
grant  execute on function public.user_id_for_email(text) to service_role;

-- Keep updated_at honest and stop members editing anything but their own fields
create or replace function public.touch_profile()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  new.id = old.id;
  new.created_at = old.created_at;
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_profile();
