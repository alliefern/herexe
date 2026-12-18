// GET /api/unposed-me — who's signed in, what they own, their saved characters. 401 when signed out.
import { db, json, ready, sessionEmail, packCount, PRODUCTS } from './_lib/unposed.js'

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const d = db()
  const [member, access, wait] = await Promise.all([
    d.from('unposed_members').select('characters, active_character, sound').eq('email', email).maybeSingle(),
    d.from('unposed_access').select('product_id').eq('email', email),
    d.from('unposed_waitlist').select('product_id').eq('email', email),
  ])
  return json({
    email,
    characters: member.data?.characters ?? [],
    active: member.data?.active_character ?? null,
    sound: member.data?.sound ?? true,
    owned: (access.data || []).map((r) => r.product_id),
    waitlist: (wait.data || []).map((r) => r.product_id),
    counts: { unposed: packCount('unposed'), boss: packCount('boss') },
    prices: { unposed: PRODUCTS.unposed.cents, boss: PRODUCTS.boss.cents },
  })
}
