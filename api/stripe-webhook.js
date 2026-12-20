// POST /api/stripe-webhook — Stripe calls this when a Checkout Session completes. Grants the pack(s)
// to the buyer's email and emails them a sign-in link (the safety net if they miss the thank-you redirect).
// A charge is payment_status "paid". A 100%-off promotion code is amount_total 0 and
// payment_status "no_payment_required", with no PaymentIntent. Both grant every pack in the session.
// Works for checkouts started on the sales pages and for Stripe Payment Links:
// a Payment Link needs metadata product_id set on the link in Stripe (unposed or boss).
// The Character Starter Kit Payment Link is matched by payment link, price, or product ID and
// unlocks both UNPOSED and SHE'S THE BOSS as the included bonus packs.
import { stripe, json } from './_lib/clients.js'
import { db, PRODUCTS, normEmail, makeLoginLink, sendWelcomeEmail, checkoutGrantsAccess } from './_lib/unposed.js'
import { isCharacterKitSession } from './_lib/character-kit.js'

async function grantAndWelcome(email, grants, sessionId) {
  const { data, error } = await db()
    .from('unposed_access')
    .upsert(grants.map((g) => ({ email, product_id: g.id, source: 'stripe', reference: sessionId })), { onConflict: 'email,product_id', ignoreDuplicates: true })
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
  // Do not require payment_status "paid" or amount_total > 0. A free checkout (ALLIE100 and any other
  // 100%-off code) is amount_total 0 and payment_status "no_payment_required", and still unlocks the packs.
  if (!checkoutGrantsAccess(s)) return json({ received: true })

  const email = normEmail(s.customer_details?.email || s.customer_email || s.metadata?.email)
  if (await isCharacterKitSession(stripe(), s)) {
    if (!email) return json({ error: 'No email on the session' }, 400)
    return grantAndWelcome(email, [PRODUCTS.unposed, PRODUCTS.boss], s.id)
  }

  const product = PRODUCTS[s.metadata?.product_id]
  if (!product) return json({ received: true, ignored: 'unknown product' }) // not ours (or no metadata): nothing to grant
  if (!email) return json({ error: 'No email on the session' }, 400)

  // The main pack, plus any add-on packs in the same checkout (metadata.addons = "boss,..."). Only packs we
  // actually deliver are granted. An add-on in this session unlocks whether or not the offer is still live,
  // including when a promotion code brought the total to $0.
  const addonIds = String(s.metadata?.addons || '').split(',').map((x) => x.trim()).filter((x) => PRODUCTS[x] && x !== product.id)
  const grants = [product, ...addonIds.map((x) => PRODUCTS[x])]
  return grantAndWelcome(email, grants, s.id)
}
