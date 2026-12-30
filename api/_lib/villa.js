// Only the app code belongs in Git. All creative material lives in private storage.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { get, put, del, head, BlobPreconditionFailedError } from '@vercel/blob'
import { isAdmin } from './collab.js'

const root = 'villa/v1/'
const dbPath = root + 'board.json'
const cookie = '__Secure-villa'
const imageId = /^[a-f0-9-]{36}\.(?:jpg|png|webp)$/
const userFields = {
  name: 100,
  city: 120,
  job: 160,
  wave: 100,
  connection: 600,
  status: 40,
  appearance: 6000,
  outfit: 3000,
  story: 12000,
  context: 24000,
  portrait: 12000,
  still: 12000,
  swim: 12000,
  video: 12000,
  age: 120,
  day: 999,
}
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex',
  'Cross-Origin-Resource-Policy': 'same-origin',
}
const json = (body, status = 200, extra = {}) =>
  Response.json(body, { status, headers: { ...headers, ...extra } })
const fail = (error, code = 400) => json({ error }, code)
const conflict = () =>
  fail('This record changed in another tab or AI. Copy your draft before reloading the latest version.', 409)
const sign = (text) =>
  createHmac('sha256', process.env.COLLAB_ADMIN_KEY)
    .update('herexe-villa-v1.' + text)
    .digest('base64url')
function issue(scope, ttl, person) {
  const text = Buffer.from(
    JSON.stringify({ scope, exp: Date.now() + ttl * 1000, id: person?.id, revision: person?.revision }),
  ).toString('base64url')
  return text + '.' + sign(text)
}
function verify(token, scope) {
  if (!token || token.length > 1024) return null
  const [text, sig, more] = token.split('.')
  if (!text || !sig || more !== undefined) return null
  const bytes = Buffer.from(sig)
  const expected = Buffer.from(sign(text))
  if (bytes.length !== expected.length || !timingSafeEqual(bytes, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(text, 'base64url').toString())
    return data.scope === scope && data.exp > Date.now() ? data : null
  } catch {
    return null
  }
}
function authenticate(req) {
  const bearer = req.headers.get('authorization')
  if (bearer) return verify(bearer.replace(/^Bearer /i, ''), 'person')
  const pair = (req.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(cookie + '='))
  return verify(pair?.slice(cookie.length + 1), 'owner')
}
function setCookie(value, seconds) {
  return {
    'Set-Cookie':
      cookie + '=' + value + '; Path=/api/villa; HttpOnly; Secure; SameSite=Strict; Max-Age=' + seconds,
  }
}
const tickets = new Set(['Draft', 'In progress', 'Approved'])
function checked(changes) {
  if (!changes || Array.isArray(changes) || typeof changes !== 'object') return false
  return (
    Object.keys(changes).length > 0 &&
    Object.entries(changes).every(([key, value]) => {
      if (!Object.hasOwn(userFields, key)) return false
      if (key === 'age' || key === 'day')
        return Number.isInteger(value) && value >= (key === 'age' ? 18 : 1) && value <= userFields[key]
      if (key === 'status') return tickets.has(value)
      return (
        typeof value === 'string' && value.length <= userFields[key] && (key !== 'name' || !!value.trim())
      )
    })
  )
}
function forAgent(row) {
  return {
    id: row.id,
    revision: row.revision,
    changes: Object.fromEntries(Object.keys(userFields).map((k) => [k, row[k]])),
  }
}
function fileType(b) {
  if (b.length < 16) return
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return 'jpg'
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png'
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp'
}
const mime = (ext) => (ext === 'jpg' ? 'image/jpeg' : 'image/' + ext)
const imagePath = (id) => root + 'images/' + id

async function load() {
  const data = await get(dbPath, { access: 'private', useCache: false })
  if (!data?.blob?.etag || data.statusCode !== 200) throw new Error('Store not ready')
  const board = await new Response(data.stream).json()
  if (board.schema !== 1 || !Array.isArray(board.people)) throw new Error('Unsupported board')
  return { board, etag: data.blob.etag }
}
async function write(board, etag) {
  // Compressed reads can expose a weak ETag. Only use the strong storage
  // validator if it is still the same revision as the body we just read.
  if (etag.startsWith('W/')) {
    const meta = await head(dbPath)
    if (!meta.etag || 'W/' + meta.etag !== etag) return conflict()
    etag = meta.etag
  }
  const payload = JSON.stringify(board)
  if (Buffer.byteLength(payload) > 3600000)
    return fail('This season is full. Export a backup and start a new season.', 413)
  await put(dbPath, payload, {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    ifMatch: etag,
    contentType: 'application/json',
  })
}
const available = () =>
  (process.env.COLLAB_ADMIN_KEY || '').length >= 12 &&
  (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
async function handle(req) {
  const url = new URL(req.url),
    q = url.searchParams
  const getRequest = req.method === 'GET'
  if (!getRequest && req.method !== 'POST') return fail('Method not allowed.', 405)
  if (!available()) return fail('Studio access is not configured on this deployment.', 503)
  const origin = req.headers.get('origin')
  const op = q.get('op') || 'edit'
  if (
    !getRequest &&
    (origin
      ? ![url.origin, 'https://' + req.headers.get('host')].includes(origin)
      : !req.headers.get('authorization') || op === 'login')
  )
    return fail('Open the studio in the original tab.', 403)
  if (!getRequest && op === 'login') {
    if (!isAdmin(req)) return fail('Check your HER.EXE admin key and try again.', 401)
    const ttl = 7 * 86400
    return json({ ok: true }, 200, setCookie(issue('owner', ttl), ttl))
  }
  if (!getRequest && op === 'logout') return json({ ok: true }, 200, setCookie('', 0))
  const user = authenticate(req)
  if (!user) return fail('Please sign in again.', 401)
  const agent = user.scope === 'person'
  if (agent && (op !== 'edit' || q.has('image') || (q.has('id') && q.get('id') !== user.id))) {
    return fail('This pass covers one profile only.', 403)
  }
  if (getRequest && q.has('image')) {
    const id = q.get('image')
    if (!imageId.test(id)) return fail('Invalid file name.')
    const photo = await get(imagePath(id), { access: 'private' })
    if (!photo || photo.statusCode !== 200) return fail('Photo unavailable.', 404)
    return new Response(photo.stream, { headers: { ...headers, 'Content-Type': mime(id.split('.')[1]) } })
  }
  const { board, etag } = await load()
  if (getRequest) {
    if (!agent) return json(board)
    const row = board.people.find((p) => p.id === user.id)
    if (!row || row.revision !== user.revision)
      return fail('This pass has been used or the profile has changed.', 409)
    return json(forAgent(row))
  }
  const upload = op === 'upload'
  const b = upload
    ? { id: q.get('id'), revision: Number(q.get('revision')) }
    : await req.json().catch(() => null)
  if (!b || typeof b !== 'object') return fail('Expected JSON.')
  if (agent && b.id !== user.id) return fail('Wrong profile for this pass.', 403)
  if (op === 'add') {
    if (!checked(b.changes) || !b.changes.name?.trim() || !b.changes.age || !b.changes.day)
      return fail('Enter a name, age and arrival day.')
    const blank = Object.fromEntries(Object.keys(userFields).map((k) => [k, '']))
    const person = {
      ...blank,
      status: 'Draft',
      wave: 'New arrival',
      ...b.changes,
      id: randomUUID(),
      photos: [],
      revision: 1,
      updatedAt: new Date().toISOString(),
    }
    board.people.push(person)
    const error = await write(board, etag)
    return error || json(person, 201)
  }
  const row = board.people.find((p) => p.id === b.id)
  if (!row) return fail('No such character.', 404)
  if (row.revision !== b.revision || (agent && row.revision !== user.revision)) return conflict()
  let removed, added
  if (op === 'pass') return json({ pass: issue('person', 900, row), expiresIn: 900 })
  if (op === 'edit') {
    if (!checked(b.changes))
      return fail('Check the profile fields. Use an age of 18 or over and a positive arrival day.')
    Object.assign(row, b.changes)
  } else if (upload) {
    const bytes = Buffer.from(await req.arrayBuffer())
    if (bytes.length > 4000000) return fail('Photo exceeds 4 MB.', 413)
    const type = fileType(bytes)
    if (!type || req.headers.get('content-type') !== mime(type))
      return fail('Choose a JPEG, PNG or WebP photo.', 415)
    const photo = {
      id: randomUUID() + '.' + type,
      label: (q.get('label') || 'Reference').trim().slice(0, 140),
    }
    added = imagePath(photo.id)
    await put(added, bytes, {
      access: 'private',
      contentType: mime(type),
      addRandomSuffix: false,
      allowOverwrite: false,
    })
    row.photos.push(photo)
  } else if (['cover', 'caption', 'remove'].includes(op)) {
    const index = row.photos.findIndex((p) => p.id === b.photo && imageId.test(p.id))
    if (index < 0) return fail('Photo not found.', 404)
    if (op === 'cover') row.photos.unshift(...row.photos.splice(index, 1))
    if (op === 'caption')
      row.photos[index].label = String(b.label || 'Reference')
        .trim()
        .slice(0, 140)
    if (op === 'remove') removed = imagePath(row.photos.splice(index, 1)[0].id)
  } else return fail('Unsupported operation.')
  row.revision++
  row.updatedAt = new Date().toISOString()
  try {
    const problem = await write(board, etag)
    if (problem) {
      if (added) await del(added)
      return problem
    }
  } catch (err) {
    if (added && err instanceof BlobPreconditionFailedError) await del(added).catch(() => {})
    throw err
  }
  if (removed) {
    try {
      await del(removed)
    } catch {
      return json({ ...row, warning: 'Removed from this profile. Private file cleanup is still pending.' })
    }
  }
  return json(agent ? forAgent(row) : row)
}
export async function villa(req) {
  try {
    return await handle(req)
  } catch (err) {
    if (err instanceof BlobPreconditionFailedError) return conflict()
    console.error('Villa storage request failed', err?.name)
    return fail(
      'Storage is unavailable. Keep your draft open and check the latest version before trying again.',
      502,
    )
  }
}
