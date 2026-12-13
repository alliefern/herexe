# her.exe members area

Login, profiles, password reset, owned and locked courses, lesson player, progress,
streaks, badges and one-tap purchasing for herexe.com. Same stack and brand as the
live site: Vite, React 19, GSAP + ScrollTrigger, Instrument Serif / Silkscreen / DM Sans.

Lives at **herexe.com/members**. Runs in **preview mode** (fake data in the browser,
fake checkout) until Supabase keys are set, so you can click through it now.

```
npm install
npm run dev          # http://localhost:5173/members   (sign in: demo / preview)
```

## What's where

| Path | What |
|---|---|
| `members/index.html`, `src/members/` | The app. Separate Vite entry, so the shop homepage is untouched |
| `api/` | Vercel functions: username login, Stripe checkout, Stripe webhook |
| `supabase/migrations/001_members.sql` | Tables, access rules, sign-up trigger |
| `content/` | Products + lessons as JSON/markdown. `npm run sync-content` pushes to Supabase |
| `vercel.json` | The live site's config + `/members` routing + a members-only security policy |
| `vite.artifact.config.js` | Builds the shareable click-through preview |

## How access works (the important bit)

- Course titles, prices and lesson names are public, so locked files can be shown and sold.
- Lesson bodies, videos and downloads sit in `lesson_content`, readable **only** by members
  who own the file (or for lessons marked `preview`). Enforced in the database, not the UI,
  so nobody can pull paid content out of the page code.
- Only the Stripe webhook (server, service key) can grant ownership.
- Usernames resolve to emails on the server only. Wrong username and wrong password
  return the same message.

## Preview mode vs live mode

With no Supabase variables set, `/members` runs in **preview mode**: sample data saved in the
visitor's own browser, a "PREVIEW MODE" badge on every screen, and "Install" unlocks instantly
with no card and no charge (the sheet says so). That's what's on herexe.com until the
checklist below is done. Add `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` in Vercel and
redeploy, and the same pages switch to real accounts, real purchases and real lessons.

## Launch checklist

**Supabase**
1. Create a project. SQL editor → run `supabase/migrations/001_members.sql`.
2. Auth → Providers → Email: on. Minimum password length **8**. Confirm email: on.
3. Auth → URL configuration: Site URL `https://herexe.com`, add redirect
   `https://herexe.com/members/**`.
4. Auth → Emails: restyle the confirm and reset templates in the brand voice.
5. Auth → SMTP: plug in Resend (or similar) so emails come from herexe.com, not Supabase.

**Stripe**
1. One Product + Price per file. Put each `price_...` in `content/catalog.json`.
2. Upgrade credit (pack → course): make a $19-off coupon, put its id in `upgrade_coupon`.
   It's only applied when the buyer really owns the pack.
3. Webhook → `https://herexe.com/api/stripe-webhook`, events `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`. Copy the signing secret.
4. Using Payment Links on the public site too? Add metadata `product_id=<id>` to each link.
   Buyers without an account get the file the moment they sign up with that email.

**Vercel** → add every variable in `.env.example`, then deploy.

**Content** → write lessons in `content/lessons/<id>/` (see `content/README.md`), then
`SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run sync-content`.
Set the three launch products to `"status": "live"`, everything else `soon` with a real
`release_at`, or `draft`.

## Things on purpose

- **No fake urgency.** "Dropping soon" shows real release dates you set. No invented countdowns,
  no "only 3 left", no made-up "people also bought".
- **Auto-play next lesson** only kicks in after someone marks a lesson complete, and always has
  a "Stay here" button.
- **Upgrade credit** is only shown when it's actually true for that member.
- Every page footer says Kate is an AI character.
- Respects reduced-motion settings: all GSAP animation switches off.
