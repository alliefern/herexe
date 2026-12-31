# herexe.com

The her.exe shop (Kate Francis' prompt packs) plus the members area
where buyers sign in with an email link and open their prompt pack.

| Path | What it is |
|---|---|
| `index.html`, `src/main.jsx`, `src/Hero.jsx`, `src/content.js`, `src/style.css` | The shop homepage. `src/content.js` holds the packs and copy; `src/reels.js` holds the featured reels (covers and clips in `public/reels/`). |
| `src/render.jsx` | Pre-renders the homepage to static HTML at build time. |
| `links/index.html`, `src/links/links.css` | The Instagram link-in-bio page at `/links`. |
| `members/index.html`, `src/members/` | The members app at `/members`. |
| `villa/index.html`, `src/villa/`, `api/villa.js` | Private cast studio. See [VILLA.md](VILLA.md) for setup and AI editing. |
| `collab/index.html`, `src/collab/` | The After Hours: 2027 RSVP at `/collab`, plus `/collab/review` and `/collab/kit`. See [`COLLAB.md`](COLLAB.md). |
| `kit/index.html`, `kit/intake/index.html`, `src/kit/` | Done-For-You AI Character Starter Kit at `/kit`, plus the post-purchase intake at `/kit/intake`. |
| `api/` | Vercel functions: members sign-in, Stripe checkout and webhook, After Hours RSVPs. |
| `supabase/migrations/` | Database tables for the members area and After Hours. |
| `public/` | Images, video and font licences. |

## Run it

```bash
npm install
npm run dev
```

The shop is at `http://localhost:5173/`, the members area at `http://localhost:5173/members/`.
Set `VITE_MEMBERS_PREVIEW=1` to click through it with fake data.

## Deploy

Vercel project `herexe`. `npm run build` builds both pages and pre-renders the homepage into
`dist/`. Headers, rewrites and the `/login` shortcut live in `vercel.json`.

## Members area

How it works, the launch checklist (Supabase, Stripe, env vars) and the ethics notes are in
[`MEMBERS.md`](MEMBERS.md).
