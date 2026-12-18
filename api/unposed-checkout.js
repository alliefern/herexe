// POST /api/unposed-checkout { productId, addons? } — creates an embedded Stripe Checkout Session. Returns { clientSecret }.
// Works signed in or out: signed in, the email is prefilled; signed out, Stripe asks for it and the webhook grants the pack to that email.
// Prices come from the server (PRODUCTS / ADDONS), never the browser. Set STRIPE_PRICE_UNPOSED to use a saved Stripe Price instead.
import { json, ready, sameOrigin, sessionEmail, owns, PRODUCTS, ADDONS } from './_lib/unposed.js'
import { stripe, siteUrl } from './_lib/clients.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request) // null when signed out
  if (!process.env.STRIPE_SECRET_KEY) return json({ error: 'Checkout isn’t switched on yet. Check back soon.' }, 503)

  const body = await request.json().catch(() => ({}))
  const p = PRODUCTS[body.productId]
  if (!p || !p.sellable) return json({ error: 'That one isn’t on sale.' }, 400)
  if (email && (await owns(email, p.id))) return json({ error: 'You already own this one. Open it from your products.' }, 409)

  let adds = [...new Set(Array.isArray(body.addons) ? body.addons : [])].map((id) => ADDONS[id]).filter((a) => a && a.live && a.id !== p.id)
  // Never sell someone a pack they already own (signed in): drop it from the cart.
  if (email) adds = (await Promise.all(adds.map(async (a) => ((await owns(email, a.id)) ? null : a)))).filter(Boolean)

  const price = p.id === 'unposed' ? process.env.STRIPE_PRICE_UNPOSED : undefined
  const money = (x, name) => ({
    price_data: { currency: x.currency, unit_amount: x.cents, product_data: { name, description: x.blurb } },
    quantity: 1,
  })
  const lines = [price ? { price, quantity: 1 } : money(p, `${p.title} prompt pack`), ...adds.map((a) => money(a, a.title))]
  const meta = { product_id: p.id, ...(adds.length ? { addons: adds.map((a) => a.id).join(',') } : {}), ...(email ? { email } : {}) }
  try {
    const session = await stripe().checkout.sessions.create({
      ui_mode: 'embedded_page',
      mode: 'payment',
      line_items: lines,
      ...(email ? { customer_email: email } : {}),
      metadata: meta,
      payment_intent_data: { metadata: meta },
      return_url: `${siteUrl()}/${p.id}?bought=1&session_id={CHECKOUT_SESSION_ID}`,
    })
    return json({ clientSecret: session.client_secret })
  } catch {
    return json({ error: 'Checkout didn’t open. Try again in a sec.' }, 502)
  }
}
