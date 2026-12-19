// /api/unposed-love-note — the members' love note wall.
//   GET  → the latest public notes (signed-in members only). Never includes anyone's email; "mine" marks your own.
//   POST { message, name? } → leave a note. It is public to other members (the form says so). Max 600 characters, 5 a day each.
//   POST { remove: id } → take down your own note from the wall.
import { db, json, ready, sameOrigin, sessionEmail } from './_lib/unposed.js'

const DAILY_LIMIT = 5
const WALL_SIZE = 60
const clean = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n)

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const { data, error } = await db()
    .from('unposed_love_notes')
    .select('id, email, message, display_name, created_at')
    .eq('public', true)
    .order('created_at', { ascending: false })
    .limit(WALL_SIZE)
  if (error) return json({ error: 'Couldn’t load the notes. Try again.' }, 500)
  const notes = (data || []).map((r) => ({
    id: r.id,
    message: r.message,
    name: r.display_name || 'A member',
    at: r.created_at,
    mine: r.email === email,
  }))
  return json({ notes })
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const b = await request.json().catch(() => ({}))

  if (b.remove !== undefined) {
    const id = Number(b.remove)
    if (!Number.isSafeInteger(id) || id < 1) return json({ error: 'Nope.' }, 400)
    const { error } = await db().from('unposed_love_notes').update({ public: false }).eq('id', id).eq('email', email)
    if (error) return json({ error: 'Couldn’t remove that. Try again.' }, 500)
    return json({ ok: true })
  }

  const message = (typeof b.message === 'string' ? b.message : '').replace(/\u0000/g, '').trim().slice(0, 600)
  if (!message) return json({ error: 'Write something first.' }, 400)
  const name = clean(b.name, 40)
  const since = new Date(Date.now() - 24 * 3600e3).toISOString()
  const recent = await db().from('unposed_love_notes').select('id', { count: 'exact', head: true }).eq('email', email).gt('created_at', since)
  if ((recent.count || 0) >= DAILY_LIMIT) return json({ error: 'That’s plenty of love for today. Try again tomorrow.' }, 429)
  const { data, error } = await db()
    .from('unposed_love_notes')
    .insert({ email, message, display_name: name || null, public: true })
    .select('id, created_at')
    .single()
  if (error) return json({ error: 'Couldn’t send that. Try again.' }, 500)
  return json({ ok: true, note: { id: data.id, message, name: name || 'A member', at: data.created_at, mine: true } })
}
