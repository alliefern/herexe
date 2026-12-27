// POST /api/collab-upload { refs: [{ type, size }], outfit?: { type, size } }
// Mints one-time signed upload URLs into a fresh folder in the private collab-refs bucket.
// The browser PUTs each photo straight to Supabase, so big images never pass through Vercel.
import { randomUUID } from 'node:crypto'
import { json } from './_lib/clients.js'
import { db as admin, BUCKET, IMAGE_TYPES, MAX_BYTES, configured, isClosed, CANCELLED } from './_lib/collab.js'

const okFile = (f) => f && IMAGE_TYPES[f.type] && Number(f.size) > 0 && Number(f.size) <= MAX_BYTES

export async function POST(request) {
  if (!configured()) return json({ preview: true })
  if (isClosed()) return json({ error: CANCELLED ? 'After Hours: 2027 is cancelled.' : 'The guest list for After Hours: 2027 is closed.' }, 410)

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Something went sideways. Try again.' }, 400)
  }
  const refs = Array.isArray(body.refs) ? body.refs : []
  if (refs.length < 3 || refs.length > 6) return json({ error: 'Upload between 3 and 6 reference photos.' }, 400)
  if (!refs.every(okFile) || (body.outfit && !okFile(body.outfit)))
    return json({ error: 'Photos need to be JPG, PNG or WebP and under 10 MB each.' }, 400)

  const uploadId = randomUUID()
  const files = refs.map((f, i) => ({ slot: 'ref', name: `ref-${i}.${IMAGE_TYPES[f.type]}` }))
  if (body.outfit) files.push({ slot: 'outfit', name: `outfit.${IMAGE_TYPES[body.outfit.type]}` })

  const store = admin().storage.from(BUCKET)
  const signed = []
  for (const f of files) {
    const path = `apps/${uploadId}/${f.name}`
    const { data, error } = await store.createSignedUploadUrl(path)
    if (error) return json({ error: 'Uploads are having a moment. Try again in a minute.' }, 502)
    signed.push({ slot: f.slot, path, url: data.signedUrl })
  }
  return json({ uploadId, files: signed })
}
