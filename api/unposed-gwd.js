// /api/unposed-gwd — the Girls Who Design password doors.
//   GET  → which doors are unlocked for this signed-in member, and prompt counts for the ones that are.
//   POST { password, tier? } → try a password. No tier = the front door (accepts the free OR the premium password);
//          tier 'premium' = the premium door. A right answer sets the signed gwd_pass cookie.
// Passwords are Vercel env vars (GWD_FREE_PASSWORD, GWD_PREMIUM_PASSWORD). A door with no password set stays shut.
import { json, ready, sameOrigin, sessionEmail, packCount, gwdTiers, gwdCookie, gwdMatches, gwdConfigured, GWD_PACKS, courseIds, course, lessonCount } from './_lib/unposed.js'

// Best-effort brute-force brake: 8 wrong guesses per 15 minutes per member, per server instance.
const misses = new Map()
const tooMany = (email) => (misses.get(email) || []).filter((t) => Date.now() - t < 15 * 60e3).length >= 8
const miss = (email) => misses.set(email, [...(misses.get(email) || []).filter((t) => Date.now() - t < 15 * 60e3), Date.now()])

// Everything the dashboard shows: which doors are open, plus the packs and courses behind them. Free members get the free ones;
// premium members get the free ones AND the premium ones, with no second login. Lesson text is not in here, only the outline counts.
function status(request, email) {
  const unlocked = gwdTiers(request, email)
  const packs = Object.entries(GWD_PACKS)
    .filter(([, p]) => unlocked[p.tier])
    .map(([id, p]) => ({ id, tier: p.tier, title: p.title, blurb: p.blurb, count: packCount(id), tile: (p.tile || []).map((n) => `/api/unposed-img?id=${id}&n=${n}`) }))
  const courses = courseIds()
    .map((id) => course(id))
    .filter((c) => c && unlocked[c.tier])
    .map((c) => ({ id: c.id, tier: c.tier, title: c.title, blurb: c.blurb || '', lessons: lessonCount(c), cover: c.hasCover ? `/api/unposed-lesson?course=${c.id}&file=cover` : null }))
  const order = (a, b) => (a.tier === b.tier ? 0 : a.tier === 'free' ? -1 : 1)
  return { configured: gwdConfigured(), unlocked, packs: packs.sort(order), courses: courses.sort(order) }
}

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  return json(status(request, email))
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Something went sideways. Refresh and try again.' }, 403)
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const body = await request.json().catch(() => ({}))
  const password = String(body.password || '').slice(0, 200)
  const wantsPremium = body.tier === 'premium'
  const cfg = gwdConfigured()
  if (wantsPremium ? !cfg.premium : !cfg.free && !cfg.premium) return json({ error: 'This door isn’t open yet. Check back soon.' }, 503)
  if (tooMany(email)) return json({ error: 'Too many tries. Wait a few minutes and try again.' }, 429)

  const now = gwdTiers(request, email)
  let got = null
  if (gwdMatches('premium', password)) got = 'premium'
  else if (!wantsPremium && gwdMatches('free', password)) got = 'free'
  if (!got) {
    miss(email)
    await new Promise((r) => setTimeout(r, 700))
    return json({ error: wantsPremium ? 'That’s not the premium password.' : 'That’s not the password.' }, 401)
  }
  const unlocked = { free: now.free || got === 'free' || got === 'premium', premium: now.premium || got === 'premium' }
  const req2 = new Request(request.url, { headers: { cookie: gwdCookie(email, unlocked).split(';')[0] } })
  const res = json(status(req2, email), 200, { 'set-cookie': gwdCookie(email, unlocked) })
  return res
}
