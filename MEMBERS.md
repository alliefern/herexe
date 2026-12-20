# her.exe members area

Lives at **herexe.com/members**. A home for every prompt pack. Today there is one pack, **UNPOSED** (59 photo prompts, $10; every pack is $10, or $5 as an add-on at checkout), with more to come.
There is no password. Buyers sign in with an email link.

## How it works

1. **Buy.** Stripe Checkout (from `/unposed` or `/boss`) or a Stripe Payment Link. Checkout uses
   the live Stripe Price IDs in `api/_lib/unposed.js` ($10 for the pack on the page, $5 for the other
   pack as an add-on) and shows a promotion-code box. The Stripe webhook (`api/stripe-webhook.js`)
   records the purchase against the buyer's email in `unposed_access` and emails them a sign-in link.
   Subject line starts with `PROMPT PACK ACCESS`. A 100%-off code completes with `amount_total: 0`
   and `payment_status: no_payment_required`; that still grants the main pack and any add-on.
2. **Sign in.** `/members` asks for an email. `api/unposed-login.js` emails a one-time link
   (30 minutes, single use, throttled). The token rides in the URL fragment so mail scanners
   can't burn it. `/members/verify` swaps it for a signed, HttpOnly, 30-day cookie.
3. **Read.** `api/unposed-pack.js` returns the prompt text only to a signed-in email that owns the pack.

Anyone can sign in; owning nothing lands them on a library with a Buy button. Sign-in never
reveals whether an email has bought.

## Where things live

| Path | What |
|---|---|
| `src/members/` | The app (React). Separate Vite entry at `members/index.html`. |
| `api/unposed-*.js`, `api/_lib/unposed.js` | Sign-in, session, pack, profile, waitlist, checkout. |
| `api/stripe-webhook.js` | Grants access after checkout (including a $0 promotion code) and sends the welcome email. |
| `api/_data/unposed.enc.js` | The prompt text, AES-256-GCM encrypted. This repo is public, so the readable prompts are never committed. |
| `public/unposed/NNN.webp` | The photos. Public files (they're marketing). File number = prompt number. |
| `supabase/migrations/007_unposed.sql` | Tables in the shared **myiprefinery** project, all prefixed `unposed_`, RLS on, no public policies. |
| `scripts/encrypt-unposed.mjs` | Re-encrypts the prompts after any edit. |

## Changing the prompts

Keep the readable `prompts.json` on your computer (items: `n`, `title`, `vibe`, `tags`, `image`, `prompt`), then:

```bash
UNPOSED_DATA_KEY="<the same key that's in Vercel>" node scripts/encrypt-unposed.mjs prompts.json
```

Commit the new `api/_data/unposed.enc.js`. Photos go in `public/unposed/` named by prompt number (`021.webp`).
Filter keywords come from each item's `tags`; the filter shows tags used 3 or more times.

## Launch checklist

Vercel env vars (Production): `UNPOSED_DATA_KEY`, `UNPOSED_SESSION_SECRET`, `UNPOSED_EMAIL_FROM`,
`RESEND_API_KEY`, `COLLAB_SUPABASE_URL`, `COLLAB_SUPABASE_SERVICE_KEY`, `STRIPE_SECRET_KEY`,
`STRIPE_WEBHOOK_SECRET`, `SITE_URL`. See `.env.example`.

Stripe: add a webhook endpoint `https://herexe.com/api/stripe-webhook` for `checkout.session.completed`
and `checkout.session.async_payment_succeeded`. Checkout does not need `STRIPE_PRICE_*` env vars; the
live Price IDs are the defaults in `api/_lib/unposed.js`. If you sell through a Payment Link, set metadata
`product_id` to `unposed` or `boss` on the link, or the webhook will ignore the payment.
The Character Starter Kit Payment Link is matched by payment link, price, or product ID in
`api/_lib/character-kit.js` and unlocks both UNPOSED and SHE'S THE BOSS.

## Ethics notes

- Price and what's included are stated before checkout. The email says what it is in the first words of the subject.
- Sign-in emails are only sent when asked for, throttled, and say plainly to ignore them if unrequested.
- We store the email, purchase record and the characters a member saves. Nothing else.
- Legal pages (terms, refunds, privacy) still to be added.
