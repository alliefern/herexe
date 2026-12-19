// POST /api/unposed-love-note { message } — a signed-in member leaves Allie a short note.
// Stored in unposed_love_notes with their account email (the form tells them so). Max 600 characters, 5 a day each.
import { db, json, ready, sameOrigin, sessionEmail } from './_lib/unposed.js'

const DAILY_LIMIT = 5

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const b = await request.json().catch(() => ({}))
  const message = (typeof b.message === 'string' ? b.message : '').replace(/\u0000/g, '').trim().slice(0, 600)
  if (!message) return json({ error: 'Write something first.' }, 400)
  const since = new Date(Date.now() - 24 * 3600e3).toISOString()
  const recent = await db().from('unposed_love_notes').select('id', { count: 'exact', head: true }).eq('email', email).gt('created_at', since)
  if ((recent.count || 0) >= DAILY_LIMIT) return json({ error: 'That’s plenty of love for today. Try again tomorrow.' }, 429)
  const { error } = await db().from('unposed_love_notes').insert({ email, message })
  if (error) return json({ error: 'Couldn’t send that. Try again.' }, 500)
  return json({ ok: true })
}
