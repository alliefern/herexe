-- After Hours: the prompt library and group prompt generator (Allie, 16 Dec). Additive only.
--
-- Each guest keeps reference photos (face, plus optional body) and a written description of their
-- character, so the generator can spell out who's who in a group shot. Same lockdown as 003:
-- collab_applications has RLS on, no policies and no anon/authenticated grants, and files sit in the
-- private lounge bucket. api/lounge.js only hands another guest's refs and description to someone
-- they've both agreed to shoot with in Find friends, and only while that guest is still opted in.
alter table public.collab_applications
  add column if not exists lounge_refs        jsonb not null default '{"face": [], "body": []}'::jsonb, -- lounge bucket paths
  add column if not exists lounge_look        text  not null default '',  -- "describe her for the AI"
  add column if not exists lounge_outfit_desc text  not null default '';  -- the outfit, in words

alter table public.collab_applications
  drop constraint if exists collab_lounge_look_len,
  add constraint collab_lounge_look_len check (char_length(lounge_look) <= 400),
  drop constraint if exists collab_lounge_outfit_desc_len,
  add constraint collab_lounge_outfit_desc_len check (char_length(lounge_outfit_desc) <= 300),
  drop constraint if exists collab_lounge_refs_shape,
  add constraint collab_lounge_refs_shape check (
    jsonb_typeof(lounge_refs) = 'object'
    and jsonb_typeof(coalesce(lounge_refs -> 'face', '[]'::jsonb)) = 'array'
    and jsonb_typeof(coalesce(lounge_refs -> 'body', '[]'::jsonb)) = 'array'
    and jsonb_array_length(coalesce(lounge_refs -> 'face', '[]'::jsonb)) <= 3
    and jsonb_array_length(coalesce(lounge_refs -> 'body', '[]'::jsonb)) <= 2
  );

-- Belt and braces: still nothing for the browser roles.
revoke all on public.collab_applications from anon, authenticated;
