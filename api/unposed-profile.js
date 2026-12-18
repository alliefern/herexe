// POST /api/unposed-profile { characters, active, sound } — saves the member's characters and sound setting.
import { db, json, ready, sameOrigin, sessionEmail } from './_lib/unposed.js'

const S = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '')

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const b = await request.json().catch(() => ({}))
  const chars = (Array.isArray(b.characters) ? b.characters : []).slice(0, 10).map((c) => ({
    id: S(String(c?.id ?? ''), 40),
    name: S(c?.name, 60),
    traits: S(c?.traits, 300),
    hair: S(c?.hair, 120),
    eyes: S(c?.eyes, 80),
    unique: S(c?.unique, 300),
  })).filter((c) => c.id && c.name)
  const active = chars.some((c) => c.id === b.active) ? b.active : chars[0]?.id ?? null
  const { error } = await db().from('unposed_members').upsert(
    { email, characters: chars, active_character: active, sound: b.sound !== false },
    { onConflict: 'email' },
  )
  if (error) return json({ error: 'Couldn’t save that. Try again.' }, 500)
  return json({ ok: true })
}
