// GET /api/unposed-pack?id=unposed|boss — the prompt text. Only for a signed-in email that owns the pack.
import { json, ready, sessionEmail, owns, pack, PRODUCTS } from './_lib/unposed.js'

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const id = new URL(request.url).searchParams.get('id') || 'unposed'
  if (!PRODUCTS[id]) return json({ error: 'Unknown pack.' }, 404)
  if (!(await owns(email, id))) return json({ error: 'not_owned' }, 403)
  return json({ prompts: pack(id) })
}
