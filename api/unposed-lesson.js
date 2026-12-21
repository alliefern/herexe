// GET /api/unposed-lesson            — the Girls Who Design lessons (text + links to their files). Premium door only.
// GET /api/unposed-lesson?id=&file=  — one file of a lesson (the cover image, or the downloadable skill zip). Premium door only.
// Everything is stored encrypted in the repo and only decrypted here, so nothing about a lesson is readable without the premium password.
import { json, ready, sessionEmail, gwdTiers, lessons, lessonFile } from './_lib/unposed.js'

const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', zip: 'application/zip', pdf: 'application/pdf' }

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  if (!gwdTiers(request, email).premium) return json({ error: 'locked' }, 403)
  const q = new URL(request.url).searchParams
  const id = q.get('id')
  if (!id) {
    const base = '/api/unposed-lesson?id='
    return json({
      lessons: lessons().map((l) => ({
        ...l,
        cover: `${base}${l.id}&file=cover`,
        download: `${base}${l.id}&file=skill`,
      })),
    })
  }
  let f = null
  try {
    f = /^[a-z0-9-]+$/.test(id) && /^[a-z]+$/.test(q.get('file') || '') ? lessonFile(id, q.get('file')) : null
  } catch {
    f = null
  }
  if (!f) return json({ error: 'Not found.' }, 404)
  const ext = f.name.split('.').pop().toLowerCase()
  const isImage = (TYPES[ext] || '').startsWith('image/')
  return new Response(f.buf, {
    status: 200,
    headers: {
      'content-type': TYPES[ext] || 'application/octet-stream',
      'content-disposition': isImage ? 'inline' : `attachment; filename="${f.name.replace(/[^A-Za-z0-9._-]/g, '_')}"`,
      'cache-control': 'private, max-age=300',
      vary: 'Cookie',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
    },
  })
}
