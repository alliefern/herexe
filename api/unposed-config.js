// GET /api/unposed-config — what the sales page needs to open checkout. The publishable key is public by design.
import { json, ADDONS } from './_lib/unposed.js'

export async function GET() {
  return json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || null,
    addons: Object.values(ADDONS).map((a) => ({
      id: a.id, title: a.title, cents: a.cents, regularCents: a.regularCents || null, blurb: a.blurb, images: a.images || [], live: a.live,
    })),
  })
}
