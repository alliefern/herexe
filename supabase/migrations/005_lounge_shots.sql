-- After Hours: guests add their best shot for each photo op on their invitation (Allie, 16 Dec).
-- Kate uses them for the New Year's Day roundup. Additive only.
alter table public.collab_applications
  add column if not exists lounge_shots jsonb not null default '{}'::jsonb;  -- { photo_op: path in the private lounge bucket }
