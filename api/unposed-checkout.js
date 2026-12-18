// POST /api/unposed-checkout { productId } — Stripe Checkout. Works signed in or out: signed in, the email is prefilled;
// signed out, Stripe asks for it and the webhook grants the pack to that email. Returns { url }.
// Price comes from the server (PRODUCTS), never the browser. Set STRIPE_PRICE_UNPOSED to use a saved Stripe Price instead.
import { json, ready, sameOrigin, sessionEmail, owns, PRODUCTS } from './_lib/unposed.js'
import { stripe, siteUrl } from './_lib/clients.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request) // null when signed out
  if (!process.env.STRIPE_SECRET_KEY) return json({ error: 'Checkout isn’t switched on yet. Check back soon.' }, 503)

  const { productId } = await request.json().catch(() => ({}))
  const p = PRODUCTS[productId]
  if (!p) return json({ error: 'That one isn’t on sale.' }, 400)
  if (email && (await owns(email, p.id))) return json({ error: 'You already own this one. Open it from your products.' }, 409)

  const price = process.env.STRIPE_PRICE_UNPOSED
  const line = price
    ? { price, quantity: 1 }
    : { price_data: { currency: p.currency, unit_amount: p.cents, product_data: { name: `${p.title} prompt pack`, description: p.blurb } }, quantity: 1 }
  try {
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      line_items: [line],
      ...(email ? { customer_email: email } : {}),
      metadata: { product_id: p.id, ...(email ? { email } : {}) },
      payment_intent_data: { metadata: { product_id: p.id, ...(email ? { email } : {}) } },
      success_url: email ? `${siteUrl()}/members?bought=${p.id}` : `${siteUrl()}/${p.id}?bought=1`,
      cancel_url: `${siteUrl()}/${p.id}`,
    })
    return json({ url: session.url })
  } catch {
    return json({ error: 'Checkout didn’t open. Try again in a sec.' }, 502)
  }
}
