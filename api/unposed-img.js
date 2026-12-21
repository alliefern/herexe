// GET /api/unposed-img?id=gwdbarbie&n=3 — one members-only photo. Same access rules as /api/unposed-pack:
// signed in, and (for the gwd* packs) the matching password door opened, or (for a purchased pack) owned.
// The photos are stored encrypted in the repo and only decrypted here. They never sit in public/.
import { json, ready, sessionEmail, owns, packImage, PRODUCTS, GWD_PACKS, gwdTiers } from './_lib/unposed.js'

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const q = new URL(request.url).searchParams
  const id = q.get('id') || ''
  const n = Number.parseInt(q.get('n') || '', 10)
  if (!Number.isInteger(n) || n < 1 || n > 999) return json({ error: 'Not found.' }, 404)
  if (GWD_PACKS[id]) {
    if (!gwdTiers(request, email)[GWD_PACKS[id].tier]) return json({ error: 'locked' }, 403)
  } else if (PRODUCTS[id]) {
    if (!(await owns(email, id))) return json({ error: 'not_owned' }, 403)
  } else return json({ error: 'Not found.' }, 404)
  let img = null
  try {
    img = packImage(id, n)
  } catch {
    img = null
  }
  if (!img) return json({ error: 'Not found.' }, 404)
  return new Response(img, {
    status: 200,
    headers: {
      'content-type': 'image/jpeg',
      'cache-control': 'private, max-age=300',
      vary: 'Cookie',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
    },
  })
}
