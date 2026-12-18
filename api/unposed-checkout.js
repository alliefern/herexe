// POST /api/unposed-checkout { productId } — Stripe Checkout for the signed-in email. Returns { url }.
// Price comes from the server (PRODUCTS), never the browser. Set STRIPE_PRICE_UNPOSED to use a saved Stripe Price instead.
import { json, ready, sameOrigin, sessionEmail, owns, PRODUCTS } from './_lib/unposed.js'
import { stripe, siteUrl } from './_lib/clients.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'Your session ended. Sign in again.' }, 401)
  if (!process.env.STRIPE_SECRET_KEY) return json({ error: 'Checkout isn’t switched on yet. Check back soon.' }, 503)

  const { productId } = await request.json().catch(() => ({}))
  const p = PRODUCTS[productId]
  if (!p) return json({ error: 'That one isn’t on sale.' }, 400)
  if (await owns(email, p.id)) return json({ error: 'You already own this one. Open it from your products.' }, 409)

  const price = process.env.STRIPE_PRICE_UNPOSED
  const line = price
    ? { price, quantity: 1 }
    : { price_data: { currency: p.currency, unit_amount: p.cents, product_data: { name: `${p.title} prompt pack`, description: p.blurb } }, quantity: 1 }
  try {
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      line_items: [line],
      customer_email: email,
      metadata: { product_id: p.id, email },
      payment_intent_data: { metadata: { product_id: p.id, email } },
      success_url: `${siteUrl()}/members?bought=${p.id}`,
      cancel_url: `${siteUrl()}/members`,
    })
    return json({ url: session.url })
  } catch {
    return json({ error: 'Checkout didn’t open. Try again in a sec.' }, 502)
  }
}
