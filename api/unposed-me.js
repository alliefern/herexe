// GET /api/unposed-me — who's signed in, what they own, their saved characters. 401 when signed out.
import { db, json, ready, sessionEmail, packCount, PRODUCTS } from './_lib/unposed.js'

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const d = db()
  const [member, access, wait, nU, nB, nF] = await Promise.all([
    d.from('unposed_members').select('characters, active_character, sound').eq('email', email).maybeSingle(),
    d.from('unposed_access').select('product_id').eq('email', email),
    d.from('unposed_waitlist').select('product_id').eq('email', email),
    // Totals only, never who: how many members own each collection.
    d.from('unposed_access').select('email', { count: 'exact', head: true }).eq('product_id', 'unposed'),
    d.from('unposed_access').select('email', { count: 'exact', head: true }).eq('product_id', 'boss'),
    d.from('unposed_access').select('email', { count: 'exact', head: true }).eq('product_id', 'frostbite'),
  ])
  return json({
    email,
    characters: member.data?.characters ?? [],
    active: member.data?.active_character ?? null,
    sound: member.data?.sound ?? true,
    owned: (access.data || []).map((r) => r.product_id),
    waitlist: (wait.data || []).map((r) => r.product_id),
    members: { unposed: nU.count ?? 0, boss: nB.count ?? 0, frostbite: nF.count ?? 0 },
    // gwd* are counts only (so the headline total and the join pitch can use them); the prompts themselves stay behind the password doors.
    counts: { unposed: packCount('unposed'), boss: packCount('boss'), frostbite: packCount('frostbite'), gwdfree: packCount('gwdfree'), gwdpremium: packCount('gwdpremium') },
    prices: { unposed: PRODUCTS.unposed.cents, boss: PRODUCTS.boss.cents },
  })
}
