// The review page's API. Every call needs `Authorization: Bearer <COLLAB_ADMIN_KEY>`.
//   GET   /api/collab/admin            -> { event, rows: [...] } with 1-hour photo links
//   PATCH /api/collab/admin { id, status?, headliner?, admin_notes? } -> { row }
import { admin, json } from '../_lib/clients.js'
import { BUCKET, EVENT, adminOk, live } from '../_lib/collab.js'

const STATUSES = ['pending', 'shortlist', 'accepted', 'declined', 'withdrawn']
const FIELDS =
  'id, event, status, headliner, email, creator_name, creator_handle, character_name, character_handle, answers, photos, admin_notes, created_at, submitted_at, updated_at'

function gate(request) {
  if (!live()) return json({ error: 'Supabase isn’t connected yet.', preview: true }, 503)
  if (!process.env.COLLAB_ADMIN_KEY) return json({ error: 'Add COLLAB_ADMIN_KEY in Vercel first.' }, 503)
  if (!adminOk(request)) return json({ error: 'That key doesn’t match.' }, 401)
  return null
}

async function withLinks(db, rows) {
  const paths = rows.flatMap((r) => (r.photos || []).map((p) => p.path))
  if (!paths.length) return rows
  const { data } = await db.storage.from(BUCKET).createSignedUrls(paths, 3600)
  const url = new Map((data || []).map((d) => [d.path, d.signedUrl]))
  return rows.map((r) => ({ ...r, photos: (r.photos || []).map((p) => ({ ...p, url: url.get(p.path) || null })) }))
}

export async function GET(request) {
  const blocked = gate(request)
  if (blocked) return blocked
  const db = admin()
  const { data, error } = await db
    .from('collab_applications')
    .select(FIELDS)
    .eq('event', EVENT.id)
    .neq('status', 'uploading')
    .order('submitted_at', { ascending: false })
  if (error) return json({ error: 'Couldn’t load the list.' }, 500)
  return json({ event: EVENT, rows: await withLinks(db, data) })
}

export async function PATCH(request) {
  const blocked = gate(request)
  if (blocked) return blocked
  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Bad request.' }, 400)
  }
  const id = String(body.id || '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Bad request.' }, 400)

  const patch = {}
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return json({ error: 'Unknown status.' }, 400)
    patch.status = body.status
    if (body.status !== 'accepted') patch.headliner = false
  }
  if (body.admin_notes !== undefined) patch.admin_notes = String(body.admin_notes).slice(0, 4000)
  if (body.headliner !== undefined) patch.headliner = body.headliner === true

  const db = admin()
  if (patch.headliner) {
    const { data: row } = await db.from('collab_applications').select('status').eq('id', id).single()
    if ((patch.status || row?.status) !== 'accepted') return json({ error: 'Accept them first, then make them a headliner.' }, 409)
    const { count } = await db
      .from('collab_applications')
      .select('id', { count: 'exact', head: true })
      .eq('event', EVENT.id)
      .eq('headliner', true)
      .neq('id', id)
    if ((count || 0) >= EVENT.headliners) {
      return json({ error: `You already have ${EVENT.headliners} headliners. Instagram caps collaborators at 5.` }, 409)
    }
  }
  if (!Object.keys(patch).length) return json({ error: 'Nothing to change.' }, 400)

  const { data, error } = await db
    .from('collab_applications')
    .update(patch)
    .eq('id', id)
    .neq('status', 'uploading')
    .select(FIELDS)
    .single()
  if (error) return json({ error: 'Couldn’t save that.' }, 500)
  const [row] = await withLinks(db, [data])
  return json({ row })
}
