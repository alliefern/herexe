// POST /api/unposed-free { product, email } — claim a free pack (FROSTBITE).
// Records the signup, unlocks the pack for that email, and sends the access email (Resend, subject "FROSTBITE PROMPTS ACCESS").
// The address is only added to the Kit "Prompts list" after they open that email's link (see api/_lib/kit.js), so no one can be
// added by someone else typing their address. Closed (503) until the pack actually has prompts. The answer never reveals whether
// an email was already known. Throttled: 1 a minute and 5 an hour per email, like sign-in.
import { db, json, ready, sameOrigin, normEmail, makeLoginLink, sendFreePackEmail, sendReady, PRODUCTS, packCount } from './_lib/unposed.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Something went sideways. Refresh and try again.' }, 403)
  if (!ready() || !sendReady()) return json({ error: 'This isn’t switched on yet. Check back soon.' }, 503)
  const body = await request.json().catch(() => ({}))
  const p = PRODUCTS[body.product]
  if (!p || !p.free) return json({ error: 'Unknown pack.' }, 404)
  if (packCount(p.id) === 0) return json({ error: `${p.title} isn’t open yet. Check back soon.` }, 503)
  const email = normEmail(body.email)
  if (!email) return json({ error: 'That email doesn’t look right.' }, 400)

  const since = (ms) => new Date(Date.now() - ms).toISOString()
  const recent = await db().from('unposed_login_tokens').select('created_at').eq('email', email).gt('created_at', since(3600e3))
  const rows = recent.data || []
  if (rows.some((r) => new Date(r.created_at).getTime() > Date.now() - 60e3) || rows.length >= 5) return json({ ok: true })

  const d = db()
  const a = await d.from('unposed_access').upsert({ email, product_id: p.id, source: 'free', reference: null }, { onConflict: 'email,product_id', ignoreDuplicates: true })
  if (a.error) return json({ error: 'We couldn’t do that just now. Try again in a minute.' }, 500)
  await d.from('unposed_free_signups').upsert({ email, product_id: p.id }, { onConflict: 'email,product_id', ignoreDuplicates: true })

  try {
    const sent = await sendFreePackEmail(email, await makeLoginLink(email), p.title)
    if (!sent) return json({ error: 'We couldn’t send that just now. Try again in a minute.' }, 502)
  } catch {
    return json({ error: 'We couldn’t send that just now. Try again in a minute.' }, 502)
  }
  return json({ ok: true })
}
