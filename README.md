# herexe.com

The her.exe shop (Kate Francis' prompts, skills and PrettyGens setup) plus the members area
where buyers log in, take their courses and pick up the next file.

| Path | What it is |
|---|---|
| `index.html`, `src/main.jsx`, `src/Hero.jsx`, `src/content.js`, `src/style.css` | The shop homepage. `src/content.js` holds the products and copy. |
| `src/render.jsx` | Pre-renders the homepage to static HTML at build time. |
| `members/index.html`, `src/members/` | The members app at `/members`. |
| `collab/index.html`, `src/collab/` | The After Hours: 2027 RSVP at `/collab`, plus `/collab/review` and `/collab/kit`. See [`COLLAB.md`](COLLAB.md). |
| `api/` | Vercel functions: username login, Stripe checkout, Stripe webhook, After Hours RSVPs. |
| `supabase/migrations/` | Database schema, access rules and functions for the members area. |
| `content/` | Course catalogue and lesson markdown, synced to Supabase with `npm run sync-content`. |
| `public/` | Images, video and font licences. |

## Run it

```bash
npm install
npm run dev
```

The shop is at `http://localhost:5173/`, the members area at `http://localhost:5173/members/`
(preview login: `demo` / `preview`).

## Deploy

Vercel project `herexe`. `npm run build` builds both pages and pre-renders the homepage into
`dist/`. Headers, rewrites and the `/login` shortcut live in `vercel.json`.

## Members area

How it works, the launch checklist (Supabase, Stripe, env vars) and the ethics notes are in
[`MEMBERS.md`](MEMBERS.md).
