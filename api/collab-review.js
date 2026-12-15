// GET  /api/collab-review           -> every application, with 1-hour links to its photos
// POST /api/collab-review { id, status, note } -> approve, waitlist or reject
// Both need `Authorization: Bearer <COLLAB_ADMIN_KEY>`.
import { json } from './_lib/clients.js'
import { db as admin, BUCKET, EVENT, UUID, configured, isAdmin } from './_lib/collab.js'

const STATUSES = ['pending', 'approved', 'waitlist', 'rejected']

export async function GET(request) {
  if (!configured()) return json({ preview: true })
  if (!isAdmin(request)) return json({ error: 'Wrong key.' }, 401)

  const sb = admin()
  const { data, error } = await sb
    .from('collab_applications')
    .select('*')
    .eq('event', EVENT)
    .order('created_at', { ascending: true })
  if (error) return json({ error: 'Couldn’t load applications.' }, 502)

  const paths = data.flatMap((a) => [...a.ref_paths, ...(a.outfit_path ? [a.outfit_path] : [])])
  const urls = {}
  if (paths.length) {
    const { data: signed } = await sb.storage.from(BUCKET).createSignedUrls(paths, 3600)
    for (const s of signed || []) if (s.signedUrl) urls[s.path] = s.signedUrl
  }
  const apps = data.map((a) => ({
    ...a,
    refs: a.ref_paths.map((p) => urls[p]).filter(Boolean),
    outfit: a.outfit_path ? urls[a.outfit_path] || null : null,
  }))
  return json({ apps })
}

export async function POST(request) {
  if (!configured()) return json({ preview: true })
  if (!isAdmin(request)) return json({ error: 'Wrong key.' }, 401)

  let b
  try {
    b = await request.json()
  } catch {
    return json({ error: 'Bad request.' }, 400)
  }
  if (!UUID.test(String(b.id || '')) || !STATUSES.includes(b.status)) return json({ error: 'Bad request.' }, 400)

  const { error } = await admin()
    .from('collab_applications')
    .update({ status: b.status, review_note: String(b.note || '').slice(0, 600), reviewed_at: new Date().toISOString() })
    .eq('id', b.id)
  if (error) return json({ error: 'That didn’t save.' }, 502)
  return json({ ok: true })
}
