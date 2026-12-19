// POST /api/unposed-verify { token } — turns a magic-link token into a signed-in session cookie.
import { db, json, ready, sameOrigin, redeem, sessionCookie } from './_lib/unposed.js'
import { confirmFreeSignups } from './_lib/kit.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Something went sideways. Refresh and try again.' }, 403)
  if (!ready()) return json({ error: 'Sign-in isn’t switched on yet.' }, 503)
  const { token } = await request.json().catch(() => ({}))
  const email = await redeem(token)
  if (!email) return json({ error: 'That link has expired or was already used. Get a fresh one.' }, 400)

  const now = new Date().toISOString()
  await db().from('unposed_members').upsert({ email, last_login_at: now }, { onConflict: 'email' })
  await confirmFreeSignups(email) // free-pack signups: link opened = email confirmed, then added to Kit
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(email) })
}
