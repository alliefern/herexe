// POST /api/unposed-waitlist { productId, on } — "tell me when pack 02 drops".
import { db, json, ready, sameOrigin, sessionEmail } from './_lib/unposed.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const b = await request.json().catch(() => ({}))
  const product_id = String(b.productId || '').slice(0, 40)
  if (!/^[a-z0-9-]+$/.test(product_id)) return json({ error: 'Nope.' }, 400)
  const q = b.on === false
    ? db().from('unposed_waitlist').delete().eq('email', email).eq('product_id', product_id)
    : db().from('unposed_waitlist').upsert({ email, product_id }, { onConflict: 'email,product_id' })
  const { error } = await q
  return error ? json({ error: 'Couldn’t save that. Try again.' }, 500) : json({ ok: true })
}
