// POST /api/unposed-login { email } — emails a one-time sign-in link.
// Anyone can ask (they land on a library with a Buy button if they own nothing). The answer is always the
// same "sent" so it can't be used to find out who has bought. Throttled: 1 a minute and 5 an hour per email.
import { db, json, ready, sameOrigin, normEmail, makeLoginLink, sendLoginEmail, sendReady } from './_lib/unposed.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Something went sideways. Refresh and try again.' }, 403)
  if (!ready() || !sendReady()) return json({ error: 'Sign-in isn’t switched on yet. Check back soon.' }, 503)
  const body = await request.json().catch(() => ({}))
  const email = normEmail(body.email)
  if (!email) return json({ error: 'That email doesn’t look right.' }, 400)

  const since = (ms) => new Date(Date.now() - ms).toISOString()
  const recent = await db().from('unposed_login_tokens').select('created_at').eq('email', email).gt('created_at', since(3600e3))
  const rows = recent.data || []
  const justNow = rows.some((r) => new Date(r.created_at).getTime() > Date.now() - 60e3)
  if (justNow || rows.length >= 5) return json({ ok: true })

  try {
    const link = await makeLoginLink(email)
    const sent = await sendLoginEmail(email, link)
    if (!sent) return json({ error: 'We couldn’t send that just now. Try again in a minute.' }, 502)
  } catch {
    return json({ error: 'We couldn’t send that just now. Try again in a minute.' }, 502)
  }
  return json({ ok: true })
}
