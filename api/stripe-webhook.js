// POST /api/stripe-webhook — Stripe calls this after a payment. Grants the pack to the email that paid
// and emails them a sign-in link (the safety net if they miss the thank-you redirect).
// Works for checkouts started in the members area and for Stripe Payment Links on the public site:
// a Payment Link needs metadata product_id=unposed set on the link in Stripe.
import { stripe, json } from './_lib/clients.js'
import { db, PRODUCTS, normEmail, makeLoginLink, sendWelcomeEmail } from './_lib/unposed.js'

export async function POST(request) {
  const raw = await request.text()
  let event
  try {
    event = await stripe().webhooks.constructEventAsync(raw, request.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)
  } catch {
    return json({ error: 'Bad signature' }, 400)
  }

  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded')
    return json({ received: true })

  const s = event.data.object
  if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return json({ received: true })

  const product = PRODUCTS[s.metadata?.product_id]
  if (!product) return json({ received: true, ignored: 'unknown product' }) // not ours (or no metadata): nothing to grant
  const email = normEmail(s.customer_details?.email || s.customer_email || s.metadata?.email)
  if (!email) return json({ error: 'No email on the session' }, 400)

  // The main pack, plus any add-on packs bought in the same checkout (metadata.addons = "boss,..."). Only packs we
  // actually deliver are granted. An add-on was paid for in this session, so it unlocks whether or not the offer is still live.
  const addonIds = String(s.metadata?.addons || '').split(',').map((x) => x.trim()).filter((x) => PRODUCTS[x] && x !== product.id)
  const grants = [product, ...addonIds.map((x) => PRODUCTS[x])]
  const { data, error } = await db()
    .from('unposed_access')
    .upsert(grants.map((g) => ({ email, product_id: g.id, source: 'stripe', reference: s.id })), { onConflict: 'email,product_id', ignoreDuplicates: true })
    .select('product_id')
  if (error) return json({ error: error.message }, 500) // Stripe retries

  // Only email when something is newly granted, so retries and duplicate events never double-send.
  if (data?.length) {
    const titles = grants.filter((g) => data.some((r) => r.product_id === g.id)).map((g) => g.title)
    try {
      await sendWelcomeEmail(email, await makeLoginLink(email), titles.join(' + '))
    } catch {
      /* access is granted; they can always request a link from /members */
    }
  }
  return json({ received: true })
}
