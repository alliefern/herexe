// POST /api/stripe-webhook — Stripe calls this after a successful payment.
// Grants the file (plus anything it includes) to the member. Works for:
//   • checkouts started inside the members area (client_reference_id = user id)
//   • Stripe Payment Links on the public site (matched by email; held as pending
//     until they create an account, then claimed automatically by the sign-up trigger)
// Payment Links need metadata product_id=<id> set on the link in Stripe.
import { admin, stripe, json } from './_lib/clients.js'

export async function POST(request) {
  const raw = await request.text()
  let event
  try {
    event = await stripe().webhooks.constructEventAsync(raw, request.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)
  } catch (e) {
    return json({ error: 'Bad signature' }, 400)
  }

  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded')
    return json({ received: true })

  const s = event.data.object
  if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return json({ received: true })

  const productId = s.metadata?.product_id
  if (!productId) return json({ error: 'No product_id in session metadata' }, 400)

  const db = admin()
  const { data: product } = await db.from('products').select('id, includes').eq('id', productId).single()
  if (!product) return json({ error: 'Unknown product ' + productId }, 400)
  const ids = [product.id, ...(product.includes || [])]

  const email = (s.customer_details?.email || s.customer_email || '').toLowerCase()
  let userId = s.client_reference_id || s.metadata?.user_id || null
  if (!userId && email) {
    // find an existing member with this email
    const { data } = await db.rpc('user_id_for_email', { p_email: email })
    userId = data || null
  }

  if (userId) {
    const rows = ids.map((product_id) => ({ user_id: userId, product_id, source: 'stripe', reference: s.id }))
    const { error } = await db.from('entitlements').upsert(rows, { onConflict: 'user_id,product_id', ignoreDuplicates: true })
    if (error) return json({ error: error.message }, 500) // Stripe retries
  } else if (email) {
    const rows = ids.map((product_id) => ({ email, product_id, reference: s.id }))
    const { error } = await db.from('pending_entitlements').upsert(rows, { onConflict: 'email,product_id', ignoreDuplicates: true })
    if (error) return json({ error: error.message }, 500)
  }
  return json({ received: true })
}
