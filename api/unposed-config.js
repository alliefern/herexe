// GET /api/unposed-config?product=unposed|boss — what a sales page needs: the Stripe publishable key (public by design),
// the product, the $5 add-on it offers, and which packs the signed-in visitor already owns (so we never upsell what they have).
import { json, ready, sessionEmail, owns, PRODUCTS, ADDONS, UPSELL, packCount } from './_lib/unposed.js'

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('product') || 'unposed'
  const p = PRODUCTS[id]
  if (!p || (!p.sellable && !p.free)) return json({ error: 'Unknown product.' }, 404)
  const a = p.free ? null : ADDONS[UPSELL[id]]
  const owned = []
  try {
    const email = ready() ? sessionEmail(request) : null
    if (email) for (const k of Object.keys(PRODUCTS)) if (await owns(email, k)) owned.push(k)
  } catch {
    /* signed-out behaviour is fine */
  }
  return json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || null,
    product: { id: p.id, title: p.title, cents: p.cents, free: Boolean(p.free) },
    open: p.free ? ready() && packCount(p.id) > 0 : true, // a free pack is closed until it has prompts
    addon: a ? { id: a.id, title: a.title, cents: a.cents, regularCents: a.regularCents || null, blurb: a.blurb, images: a.images || [], live: a.live } : null,
    owned,
  })
}
