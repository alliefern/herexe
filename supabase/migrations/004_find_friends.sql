-- After Hours: Find friends becomes the social hub (Allie, 16 Dec). The lounge feed is retired from the UI
-- (its tables stay, untouched). Additive only: safe to run on a live database.

-- Guest card: an outfit photo next to the character photo, and what they're up for.
alter table public.collab_applications
  add column if not exists lounge_outfit  text,                          -- path in the private lounge bucket
  add column if not exists lounge_open_to text[] not null default '{}';  -- 'selfie', 'photo_booth'
alter table public.collab_applications
  drop constraint if exists collab_lounge_open_to_valid,
  add constraint collab_lounge_open_to_valid check (lounge_open_to <@ array['selfie', 'photo_booth']::text[]);

-- "Shoot with me": pairs can now be a selfie, and each guest ticks off their own side when it's made.
alter table public.lounge_pairs
  drop constraint if exists lounge_pairs_photo_op_check,
  add constraint lounge_pairs_photo_op_check check (photo_op in ('selfie', 'arrivals', 'step_repeat', 'photo_booth', 'midnight_table', 'morning_after')),
  add column if not exists done_by uuid[] not null default '{}';
