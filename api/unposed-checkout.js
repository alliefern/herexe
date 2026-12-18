// POST /api/unposed-checkout { productId, addons? } — creates an embedded Stripe Checkout Session. Returns { clientSecret }.
// Works signed in or out: signed in, the email is prefilled; signed out, Stripe asks for it and the webhook grants the pack to that email.
// Line items are saved Stripe Prices (see stripePrice). The browser never sends an amount.
// allow_promotion_codes shows the promo box. A 100%-off code can bring the total to $0; the webhook still grants the packs.
import { json, ready, sameOrigin, sessionEmail, owns, PRODUCTS, ADDONS, stripePrice } from './_lib/unposed.js'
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

  // Main pack uses its $10 price. Each cross-sell uses that pack's $5 add-on price, so a coupon
  // scoped to the product applies to both the full purchase and the add-on.
  const line = (id, addon) => {
    const price = stripePrice(id, addon)
    if (!price) throw new Error('missing price')
    return { price, quantity: 1 }
  }
  const lines = [line(p.id, false), ...adds.map((a) => line(a.id, true))]
  const meta = { product_id: p.id, ...(adds.length ? { addons: adds.map((a) => a.id).join(',') } : {}), ...(email ? { email } : {}) }
  try {
    const session = await stripe().checkout.sessions.create({
      ui_mode: 'embedded_page',
      mode: 'payment',
      line_items: lines,
      allow_promotion_codes: true,
      ...(email ? { customer_email: email } : {}),
      metadata: meta,
      // Session metadata is what fulfillment reads. A 100%-off code completes with amount_total 0
      // and no PaymentIntent, so payment_intent_data is left off (it only applies when Stripe creates one).
      return_url: `${siteUrl()}/${p.id}?bought=1&session_id={CHECKOUT_SESSION_ID}`,
    })
    return json({ clientSecret: session.client_secret })
  } catch {
    return json({ error: 'Checkout didn’t open. Try again in a sec.' }, 502)
  }
}
