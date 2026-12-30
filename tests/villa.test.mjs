import { test, mock } from 'node:test'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

// The tests only talk to this in-memory fixture. No project credentials required.
process.env.COLLAB_ADMIN_KEY = randomUUID()
process.env.BLOB_READ_WRITE_TOKEN = 'in-memory'
const origin = 'https://studio.example'
const path = 'villa/v1/board.json'
const people = ['a', 'b'].map((id) => ({ id, name: id, age: 25, day: 1, photos: [], revision: 1 }))
const files = new Map([[path, JSON.stringify({ schema: 1, people })]])
class BlobPreconditionFailedError extends Error {}
let version = 1
let race = false
const storage = {
  BlobPreconditionFailedError,
  get: async (key) =>
    files.has(key)
      ? { statusCode: 200, blob: { etag: 'W/' + version }, stream: new Response(files.get(key)).body }
      : null,
  head: async () => ({ etag: String(version) }),
  put: async (key, value, opts) => {
    assert.equal(opts.access, 'private')
    if (key === path) {
      if (race) version++
      if (opts.ifMatch !== String(version)) throw new BlobPreconditionFailedError()
      version++
    }
    files.set(key, value)
  },
  del: async (key) => files.delete(key),
}
mock.module('@vercel/blob', { exports: storage })
const { villa } = await import('../api/_lib/villa.js')
const bearer = (pass) => ({ authorization: 'Bearer ' + pass })
function send(headers = {}, query = '', body) {
  const write = body !== undefined
  return villa(
    new Request(origin + '/api/villa' + query, {
      method: write ? 'POST' : 'GET',
      headers: { ...(write ? { origin } : {}), ...headers },
      body: write ? (Buffer.isBuffer(body) ? body : JSON.stringify(body)) : undefined,
    }),
  )
}
async function signIn() {
  const login = await send(bearer(process.env.COLLAB_ADMIN_KEY), '?op=login', {})
  assert.equal(login.status, 200)
  const cookie = login.headers.get('set-cookie')
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/api/villa'])
    assert(cookie.includes('; ' + flag))
  return { cookie: cookie.split(';')[0] }
}
test('Private endpoints reject anonymous requests, wrong keys and other origins', async () => {
  assert.equal((await send()).status, 401)
  assert.equal((await send({}, '?image=some-image.png')).status, 401)
  assert.equal((await send(bearer('wrong'), '?op=login', {})).status, 401)
  assert.equal(
    (
      await send(
        { ...bearer(process.env.COLLAB_ADMIN_KEY), origin: 'https://other.example' },
        '?op=login',
        {},
      )
    ).status,
    403,
  )
  const admin = await signIn()
  assert.equal((await send({ ...admin, origin: 'https://other.example' }, '', {})).status, 403)
  const r = await send(admin)
  assert.match(r.headers.get('cache-control'), /no-store/)
  assert.equal((await r.json()).people.length, 2)
})
test('A pass reads one profile, cannot access photos, and stops on the first save', async () => {
  const owner = await signIn()
  const who = { id: 'a', revision: 1 }
  const { pass } = await (await send(owner, '?op=pass', who)).json()
  const ai = bearer(pass)
  const r = await (await send(ai)).json()
  assert.equal(r.id, 'a')
  assert(!('photos' in r.changes) && !('people' in r))
  assert.equal((await send(ai, '?image=test.png')).status, 403)
  assert.equal((await send(ai, '?op=pass', who)).status, 403)
  assert.equal((await send(ai, '', { id: 'b', revision: 1, changes: { name: 'Other' } })).status, 403)
  for (const changes of [{ photos: [] }, { revision: 9 }, { age: 16 }, { name: ' ' }]) {
    assert.equal((await send(ai, '', { ...who, changes })).status, 400)
  }
  const edit = { ...who, changes: { context: 'New notes' } }
  assert.equal((await send(ai, '', edit)).status, 200)
  assert.equal((await send(ai)).status, 409)
  assert.equal((await send(owner, '', edit)).status, 409)
  assert.equal((await send(ai, '', { ...edit, revision: 2 })).status, 409)
})
test('Concurrent updates cannot overwrite the board, including when reads have a weak ETag', async () => {
  const owner = await signIn()
  race = true
  try {
    const edit = { id: 'b', revision: 1, changes: { name: 'Edited' } }
    assert.equal((await send(owner, '', edit)).status, 409)
    assert.equal((await (await send(owner)).json()).people[1].name, 'b')
  } finally {
    race = false
  }
})
test('A photo can be uploaded, viewed and removed by the owner', async () => {
  const owner = await signIn()
  const headers = { ...owner, 'content-type': 'image/png' }
  const query = '?op=upload&id=b&revision=1'
  assert.equal((await send(headers, query, Buffer.alloc(30))).status, 415)
  const bytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+sLWsAAAAASUVORK5CYII=',
    'base64',
  )
  const person = await (await send(headers, query, bytes)).json()
  const photo = person.photos[0].id
  assert.deepEqual(Buffer.from(await (await send(owner, '?image=' + photo)).arrayBuffer()), bytes)
  assert.equal((await send(owner, '?op=remove', { id: 'b', revision: person.revision, photo })).status, 200)
  assert.equal((await send(owner, '?image=' + photo)).status, 404)
})
