// Server-only helpers for the After Hours guest lounge (/collab/lounge) and backstage (/collab/backstage).
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { db, EVENT, IMAGE_TYPES } from './collab.js'

export const LOUNGE_BUCKET = 'lounge'
export const LOUNGE_MAX_BYTES = 15 * 1024 * 1024
export const PHOTO_OPS = ['arrivals', 'step_repeat', 'photo_booth', 'midnight_table', 'morning_after']
// What guests pair up for in Find friends (and opt into on their card).
export const PAIR_KINDS = ['selfie', 'photo_booth']
// Photo ops a guest adds their own shot for (Kate's table photos come from Kate).
export const SHOT_OPS = ['arrivals', 'step_repeat', 'photo_booth', 'morning_after']
export const SIGNED_FOR = 3600
// Reference photos for the prompt generator: up to 3 face refs and 2 optional body refs per guest.
export const REF_LIMITS = { face: 3, body: 2 }
export const refsOf = (g) => ({ face: g?.lounge_refs?.face || [], body: g?.lounge_refs?.body || [] })
// Kate's likeness belongs to her.exe. Guests never generate her, so she is never a prompt subject,
// even if a test RSVP under her name is sitting in the table.
export const isHost = (g) => /kate\s*francis|katefrancis/i.test(`${g?.character_name || ''} ${g?.character_ig || ''}`)

export const hashKey = (key) => createHash('sha256').update(String(key)).digest('hex')
// 32 random bytes, URL-safe. This is the whole credential, so it only ever travels in the guest's link.
export const newKey = () => randomBytes(32).toString('base64url')

export const okImage = (f, max = LOUNGE_MAX_BYTES) =>
  f && IMAGE_TYPES[f.type] && Number(f.size) > 0 && Number(f.size) <= max

// The guest behind a lounge key, or null. Only approved guests of this event get in.
export async function guestFor(request) {
  const key = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim()
  if (key.length < 20 || key.length > 100) return null
  const { data } = await db()
    .from('collab_applications')
    .select('id, status, character_name, character_ig, applicant_name, photo_ops, guest_rsvp, lounge_bio, lounge_portrait, lounge_outfit, lounge_open_to, lounge_shots, lounge_refs, lounge_look, lounge_outfit_desc, lounge_muted, lounge_seen_at, reel_opt_in, comfort')
    .eq('event', EVENT)
    .eq('lounge_key_hash', hashKey(key))
    .maybeSingle()
  return data && data.status === 'approved' ? data : null
}

// One-time signed upload URL into the lounge bucket. The browser PUTs the file straight to Supabase.
export async function signedUpload(folder, type) {
  const path = `${folder}/${randomUUID()}.${IMAGE_TYPES[type]}`
  const { data, error } = await db().storage.from(LOUNGE_BUCKET).createSignedUploadUrl(path)
  if (error) return null
  return { path, url: data.signedUrl }
}

// 1-hour view links for a list of paths. Returns { path: url }.
export async function signedViews(paths) {
  const unique = [...new Set(paths.filter(Boolean))]
  const out = {}
  if (!unique.length) return out
  const { data } = await db().storage.from(LOUNGE_BUCKET).createSignedUrls(unique, SIGNED_FOR)
  for (const s of data || []) if (s.signedUrl) out[s.path] = s.signedUrl
  return out
}

// Does the object exist? (Stops a guest attaching a path they never uploaded.)
export async function exists(path) {
  const slash = path.lastIndexOf('/')
  const { data } = await db().storage.from(LOUNGE_BUCKET).list(path.slice(0, slash), { search: path.slice(slash + 1), limit: 1 })
  return Boolean(data && data.length)
}

export const clean = (s, max) => String(s ?? '').replace(/\u0000/g, '').trim().slice(0, max)

export async function readJson(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}
