# After Hours: 2027 RSVP (herexe.com/collab)

A her.exe event: Kate Francis's black-tie NYE party. Other AI characters apply to be in the photos. Three pages, one Vite entry:

| URL | What |
|---|---|
| `/collab` | The RSVP form, one question per screen, then the "you're on the list (pending)" screen with a Story graphic |
| `/collab/review` | Allie's door list: approve, waitlist or reject, copy the character brief for PrettyGens, copy the reply email |
| `/collab/lounge` | The private guest lounge (needs the guest's personal link): their invitation and photo ops, For your approval, Find friends, and the lounge chat |
| `/collab/backstage` | Allie's side of the lounge: photo ops, lounge links, sending photos for approval, edit requests, moderation, shot list |
| `/collab/kit` | Unlisted guest kit linked from the acceptance email: venue kit, Kate cameo pack, drop window, reel rules |

Code: `collab/index.html`, `src/collab/`, `api/collab-*.js`, `api/_lib/collab.js`, `supabase/migrations/002_collab.sql`.

## The first screen's photo

Drop Kate's black-tie step-and-repeat image at **`public/collab/hero.jpg`** and redeploy. It fades in behind
the welcome screen automatically. Until it exists, the screen shows a repeating AH / her.exe wall.
Landscape, at least 2000px wide, with Kate on the right half (the text sits on the left) works best.

## Fonts

Headlines use **Thornfield Serif**, the Lime Cursor headline face (copied from the lime-cursor repo to
`public/fonts/thornfield-serif.woff`). It's hairline-thin, so it only runs big and in capitals.
Check its licence covers a second site.

## Things to change

Everything editable is in `src/collab/content.js`: Kate's handle, close date, guest cap, dress code,
timeline, outfit vibes, and the **drop window** and **kit links** (both `null` until they exist,
and the kit page says "landing 23 December" until then).

The close date is enforced by the server too (`api/_lib/collab.js`, or set `COLLAB_CLOSES_AT`). Keep them in sync.

## Where the data lives

The `myiprefinery` Supabase project (shared with Allie's other apps):

- Table `public.collab_applications`. RLS on, no policies, so only the service key can read or write it.
- Private bucket `collab-refs`, images only, 10 MB each. Browsers upload with one-time signed URLs;
  the review page sees photos through 1-hour signed links.
- One RSVP per character Instagram handle.

Already applied to the project on 15 Dec 2026.

## Vercel variables (server only, never `VITE_`)

| Variable | Value |
|---|---|
| `COLLAB_SUPABASE_URL` | `https://hkzvlsmekaxfskpizene.supabase.co` |
| `COLLAB_SUPABASE_SERVICE_KEY` | myiprefinery → Project Settings → API keys → `service_role` / secret key |
| `COLLAB_ADMIN_KEY` | A long passphrase you make up. It's the password for `/collab/review`. |

Until the first two are set, the form runs in **preview mode**: it works, but the last screen says
nothing was sent, and the review page says it isn't connected.

## The guest lounge

Accepted guests get a private link (`/collab/lounge#key=...`). No accounts, no passwords. The key is a long random
string; only its hash is stored, so a link is shown once when you make it. Lost one? Make a new one (the old one dies).

1. Approve someone on the door list. Their card grows photo-op chips and a **Make lounge link** button.
2. Make the link, then **Copy email**: the acceptance email now includes it.
3. Backstage (`/collab/backstage`, same admin key) is where you send photos for approval, see edit requests and pulls,
   moderate the lounge and read the shot list (who asked to be photographed together).

How it's locked down:
- Every lounge table has RLS on with no policies, and the anon/authenticated roles have no grants. The browser never
  reads tables. Everything goes through `api/lounge.js` (scoped to the one guest whose key it is) or `api/lounge-admin.js`.
- Guests only ever see: their own invitation, photos **they're tagged in**, other confirmed guests' lounge cards (name,
  Instagram, the line and portrait they chose), and posts you haven't hidden. Never refs, emails, or anyone else's proofs.
- Photos (portraits, lounge posts, proofs) live in the private `lounge` bucket and are only shown through 1-hour signed links.
- Declined and waitlisted people never get a link. Moving an approved guest off the list kills their link instantly.
- Photo posts need the house-rules tick (photorealistic, 18+, theirs, no real faces, not Kate). Guests can report posts;
  you can hide, delete, or pause someone's posting.
- A photo with several guests is only "Cleared to post" when every one of them approves. Anyone can pull it later.

Preview: add `?demo` to either URL for sample data (nothing is saved).

Setup: run `supabase/migrations/003_lounge.sql` in the myiprefinery SQL editor once. No new Vercel variables.

## After the event

The rejection email promises photos get deleted after the event. To do it, in the myiprefinery SQL editor:

```sql
delete from storage.objects where bucket_id in ('collab-refs', 'lounge');
```

Then empty the bucket in Storage if anything's left. Keep or delete the table rows as you like
(the roster opt-ins are in `future_events` and `sponsored_looks`).
