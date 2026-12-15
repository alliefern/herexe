// POST /api/collab/submit { id, token, answers } -> { ok: true }
// Runs after the photos have uploaded. Checks they actually landed, then saves the RSVP as 'pending'.
import { admin, json } from '../_lib/clients.js'
import { BUCKET, EVENT, cleanAnswers, hash, live, sameHash } from '../_lib/collab.js'
import { LIMITS } from '../../src/collab/event.js'

export async function POST(request) {
  if (!live()) return json({ error: 'RSVPs aren’t switched on yet.', preview: true }, 503)

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'That didn’t send properly. Try again.' }, 400)
  }
  const id = String(body.id || '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'That didn’t send properly. Try again.' }, 400)

  const db = admin()
  const { data: row } = await db.from('collab_applications').select('*').eq('id', id).maybeSingle()
  if (!row || row.status !== 'uploading' || !sameHash(hash(body.token || ''), row.token_hash)) {
    return json({ error: 'That RSVP link expired. Start again and it’ll go through.' }, 403)
  }

  const { clean, error } = cleanAnswers(body.answers, row.email)
  if (error) return json({ error }, 400)

  // Only keep photos that really made it into the bucket.
  const { data: files } = await db.storage.from(BUCKET).list(`${EVENT.id}/${id}`, { limit: 20 })
  const present = new Set((files || []).map((f) => `${EVENT.id}/${id}/${f.name}`))
  const photos = (row.photos || []).filter((p) => present.has(p.path))
  if (photos.filter((p) => p.kind === 'ref').length < LIMITS.refsMin) {
    return json({ error: 'Some photos didn’t finish uploading. Check your connection and send again.' }, 400)
  }

  const { error: saveError } = await db
    .from('collab_applications')
    .update({
      status: 'pending',
      submitted_at: new Date().toISOString(),
      creator_name: clean.you.name,
      creator_handle: clean.you.handle,
      character_name: clean.character.name,
      character_handle: clean.character.handle,
      answers: clean,
      photos,
      token_hash: hash('used:' + Math.random()), // one-time: the browser can't touch it again
    })
    .eq('id', id)
    .eq('status', 'uploading')

  if (saveError) {
    if (saveError.code === '23505') {
      return json({ error: 'There’s already an RSVP on that email. Email hello@herexe.com if you need to change it.' }, 409)
    }
    return json({ error: 'Something glitched on my end. Try again in a minute.' }, 500)
  }
  return json({ ok: true })
}
