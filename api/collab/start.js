// POST /api/collab/start { email, files: [{ kind: 'ref' | 'outfit', type, size }], website }
// -> { id, token, uploads: [{ path, url }] }
// Creates the RSVP row (status 'uploading') and one signed upload link per photo, so photos go
// straight from the browser into the private bucket without passing through this function.
import { admin, json } from '../_lib/clients.js'
import { BUCKET, EVENT, EXT, checkFiles, hash, live, newToken } from '../_lib/collab.js'
import { EMAIL_RE, isClosed } from '../../src/collab/event.js'

export async function POST(request) {
  if (!live()) return json({ error: 'RSVPs aren’t switched on yet.', preview: true }, 503)
  if (isClosed()) return json({ error: `RSVPs for ${EVENT.name} are closed.` }, 410)

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'That didn’t send properly. Try again.' }, 400)
  }
  // Honeypot: a hidden field people never see. Bots fill it in.
  if (body.website) return json({ error: 'That didn’t send properly. Try again.' }, 400)

  const email = String(body.email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 200) return json({ error: 'That email doesn’t look right.' }, 400)
  const fileError = checkFiles(body.files)
  if (fileError) return json({ error: fileError }, 400)

  const db = admin()
  const { data: existing } = await db
    .from('collab_applications')
    .select('id')
    .eq('event', EVENT.id)
    .eq('email', email)
    .not('status', 'in', '(uploading,withdrawn)')
    .limit(1)
  if (existing?.length) {
    return json({ error: 'There’s already an RSVP on that email. Email hello@herexe.com if you need to change it.' }, 409)
  }

  const token = newToken()
  const { data: row, error } = await db
    .from('collab_applications')
    .insert({ event: EVENT.id, email, token_hash: hash(token) })
    .select('id')
    .single()
  if (error) return json({ error: 'Something glitched on my end. Try again in a minute.' }, 500)

  const counts = { ref: 0, outfit: 0 }
  const photos = body.files.map((f) => {
    counts[f.kind] += 1
    return { kind: f.kind, path: `${EVENT.id}/${row.id}/${f.kind}-${counts[f.kind]}.${EXT[f.type]}` }
  })

  const uploads = []
  for (const p of photos) {
    const { data, error: signError } = await db.storage.from(BUCKET).createSignedUploadUrl(p.path)
    if (signError) return json({ error: 'Something glitched on my end. Try again in a minute.' }, 500)
    uploads.push({ path: p.path, url: data.signedUrl })
  }

  await db.from('collab_applications').update({ photos }).eq('id', row.id)
  return json({ id: row.id, token, uploads })
}
