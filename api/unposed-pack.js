// GET /api/unposed-pack?id=unposed|boss|frostbite|gwdfree|gwdpremium — the prompt text. Only for a signed-in email that owns the pack
// (or, for the gwd* packs, one that has opened that password door).
import { json, ready, sessionEmail, owns, pack, PRODUCTS, GWD_PACKS, gwdTiers } from './_lib/unposed.js'

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const id = new URL(request.url).searchParams.get('id') || 'unposed'
  if (GWD_PACKS[id]) {
    // Girls Who Design areas are opened with a password, not a purchase.
    if (!gwdTiers(request, email)[GWD_PACKS[id]]) return json({ error: 'locked' }, 403)
    return json({ prompts: pack(id) })
  }
  if (!PRODUCTS[id]) return json({ error: 'Unknown pack.' }, 404)
  if (!(await owns(email, id))) return json({ error: 'not_owned' }, 403)
  return json({ prompts: pack(id) })
}
