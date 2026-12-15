# Party RSVPs: herexe.com/collab

The RSVP flow for Kate's parties (first one: **The Reboot**, New Year's Eve 2026) and the
guest list where Allie reviews them.

| URL | What |
|---|---|
| `/collab` | The RSVP. Door check, the human, the character, the look, 3 to 6 reference photos, house rules, dress code, the story, arrival reel + future-event opt-ins, the fine print, review, send. Ends with a downloadable Story card. |
| `/collab/admin` | The guest list. Counts against the cap, filters, every answer and photo, accept / shortlist / decline, headliner toggle (max 5, Instagram's collaborator limit), private notes, copy the generation brief, copy or open the invite and "not this time" emails. |

## Files

| Path | What |
|---|---|
| `src/collab/event.js` | **The event itself.** Name, real dates, capacity, outfit and story options. Next party: change this file. |
| `src/collab/Apply.jsx` | The RSVP flow |
| `src/collab/Admin.jsx` | The guest list |
| `src/collab/StoryCard.jsx` | The 1080×1920 "I RSVP'd" Story image |
| `api/collab/*` | `status`, `start` (signed upload links), `submit`, `admin` |
| `supabase/migrations/002_collab.sql` | Private table + private photo bucket |

## Preview mode

Until Supabase is connected, both pages run in **preview mode**: a "Preview mode" badge on every
screen, RSVPs saved in your own browser only, nothing sent anywhere. Good for clicking through.
**Don't share the link until it's live.**

## Go live

1. **Supabase**: run `supabase/migrations/001_members.sql` (if the members area isn't set up yet), then
   `002_collab.sql`. That creates the table and the private `collab-refs` bucket.
2. **Vercel → Settings → Environment Variables**: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and
   `COLLAB_ADMIN_KEY` (a long random key you make up, 12+ characters; it unlocks `/collab/admin`).
   You only need the members variables too if you're launching the members area.
3. Redeploy. The badge disappears and RSVPs go to Supabase.

## How the data is protected

- The browser never talks to the database. Every read and write goes through `/api/collab/*` with the
  service key, and the table has row level security on with no policies.
- Photos upload straight to a **private** bucket through one-time signed links. The guest list shows
  them through links that expire after an hour.
- The server re-checks every answer (gates, required fields, all five consent boxes, 3+ photos that
  actually landed). Nothing the page says is trusted on its own.
- One RSVP per email per event. A hidden honeypot field catches basic bots.
- `/collab/admin` is `noindex` and needs `COLLAB_ADMIN_KEY`. The key is kept in that browser tab only.

## Things on purpose

- **Real dates only.** RSVPs close when `closesAt` says. No countdown, no "only 3 spots left".
- **The fine print is up front**, on the first screen, before anyone types a thing.
- **Everyone hears back.** The guest list has a "not this time" email as well as the invite.
- Kate's cameo clips are supplied, so guests never generate Kate themselves.
- Respects reduced-motion settings.
