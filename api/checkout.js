// POST /api/checkout { productId } with Authorization: Bearer <supabase access token>
// Creates a Stripe Checkout Session tied to the signed-in member and returns its URL.
import { admin, stripe, json, siteUrl } from './_lib/clients.js'

export async function POST(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const db = admin()
  const { data: auth } = await db.auth.getUser(token)
  const user = auth?.user
  if (!user) return json({ error: 'Your session expired. Sign in again.' }, 401)

  const { productId } = await request.json().catch(() => ({}))
  const { data: product } = await db.from('products').select('*').eq('id', productId).single()
  if (!product || product.status !== 'live' || !product.stripe_price_id)
    return json({ error: 'That file isn’t on sale right now.' }, 400)

  const { data: owned } = await db.from('entitlements').select('product_id').eq('user_id', user.id)
  const ownedIds = new Set((owned || []).map((o) => o.product_id))
  if (ownedIds.has(product.id)) return json({ error: 'You already own this one. Check My files.' }, 409)

  // Honest upgrade pricing: only discount when they really own the qualifying file
  const discounts =
    product.upgrade_coupon && product.upgrade_from && ownedIds.has(product.upgrade_from)
      ? [{ coupon: product.upgrade_coupon }]
      : undefined

  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price: product.stripe_price_id, quantity: 1 }],
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { product_id: product.id, user_id: user.id },
    payment_intent_data: { metadata: { product_id: product.id, user_id: user.id } },
    discounts,
    allow_promotion_codes: discounts ? undefined : true,
    success_url: `${siteUrl()}/members?installed=${product.id}`,
    cancel_url: `${siteUrl()}/members/file/${product.id}`,
  })
  return json({ url: session.url })
}
