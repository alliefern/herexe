// Server-only helpers for the UNPOSED members area (herexe.com/members).
// Login is our own email magic link. No passwords, and nothing here touches Supabase Auth, so the other
// apps sharing the myiprefinery project are unaffected. State lives in the unposed_* tables.
import { createHmac, createHash, randomBytes, timingSafeEqual, createDecipheriv } from 'node:crypto'
import { db, configured } from './collab.js'
import { siteUrl } from './clients.js'
import ENC from '../_data/unposed.enc.js'
import BOSS_ENC from '../_data/boss.enc.js'
import FROSTBITE_ENC from '../_data/frostbite.enc.js'
import GWDBARBIE_ENC from '../_data/gwdbarbie.enc.js'
import GWDBARBIE_IMG from '../_data/gwdbarbie.img.js'
import COURSES_ENC, { FILES as COURSE_FILES } from '../_data/gwdcourses.enc.js'

export { db }
export const PRODUCTS = {
  unposed: { id: 'unposed', title: 'UNPOSED', cents: 1000, currency: 'usd', blurb: '59 photo prompts, each with its photo.', sellable: true },
  boss: { id: 'boss', title: 'SHE’S THE BOSS', cents: 1000, currency: 'usd', blurb: '60 corporate-fashion photo prompts, each with its photo.', sellable: true },
  // Free pack: no checkout. People claim it with their email (api/unposed-free.js) and open it from their sign-in link.
  frostbite: { id: 'frostbite', title: 'FROSTBITE', cents: 0, currency: 'usd', blurb: 'A free photo prompt pack.', sellable: false, free: true },
}
const ENCS = { unposed: ENC, boss: BOSS_ENC, frostbite: FROSTBITE_ENC, gwdbarbie: GWDBARBIE_ENC }
// Optional "add to this sale" items offered on /unposed after the main button.
// An add-on is only sellable when live is true. Buying one unlocks it through the webhook (metadata.addons).
// Each pack is the other's $5 upsell: UPSELL[productOnSalePage] = the add-on id offered after the main button.
export const UPSELL = { unposed: 'boss', boss: 'unposed' }
// Live Stripe Prices. Main is the $10 purchase; addon is the $5 cross-sell on the other pack's page.
// Env vars override these. The defaults are the live prices, so checkout works with no extra Vercel config.
const STRIPE_PRICES = {
  unposed: { main: 'price_1UoALPRWDq01h8MDQjekWbjn', addon: 'price_1UoALRRWDq01h8MDhNNNqUnt' },
  boss: { main: 'price_1UoALVRWDq01h8MDeOKgBqn1', addon: 'price_1UoALXRWDq01h8MDxGnxIF2g' },
}
const STRIPE_PRICE_ENV = {
  unposed: { main: 'STRIPE_PRICE_UNPOSED', addon: 'STRIPE_PRICE_UNPOSED_ADDON' },
  boss: { main: 'STRIPE_PRICE_BOSS', addon: 'STRIPE_PRICE_BOSS_ADDON' },
}
export function stripePrice(id, addon = false) {
  const role = addon ? 'addon' : 'main'
  const key = STRIPE_PRICE_ENV[id]?.[role]
  const fromEnv = key ? String(process.env[key] || '').trim() : ''
  return fromEnv || STRIPE_PRICES[id]?.[role] || null
}

// A normal charge is payment_status "paid". A 100%-off promotion code finishes with amount_total 0 and
// payment_status "no_payment_required" (no PaymentIntent). Both unlock the packs in the session.
export function checkoutGrantsAccess(s) {
  if (!s) return false
  if (s.payment_status === 'paid' || s.payment_status === 'no_payment_required') return true
  return s.status === 'complete' && s.amount_total === 0
}

export const ADDONS = {
  boss: {
    id: 'boss',
    title: 'SHE’S THE BOSS',
    cents: 500,
    regularCents: 1000,
    currency: 'usd',
    blurb: 'A girlboss aesthetic prompt pack.',
    images: ['/unposed/boss-cover.webp', ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `/unposed/boss-${n}.webp`)], // the cover graphic first, then the photos
    live: true,
  },
  unposed: {
    id: 'unposed',
    title: 'UNPOSED',
    cents: 500,
    regularCents: 1000,
    currency: 'usd',
    blurb: 'The candid prompt collection. 59 prompts, each with its photo.',
    images: ['/unposed/unposed-cover.webp', ...[1, 3, 13, 20, 28, 36, 44, 52].map((n) => `/unposed/${String(n).padStart(3, '0')}.webp`)], // the cover graphic first, then the photos
    live: true,
  },
}
export const COOKIE = 'unposed_session'
const SESSION_DAYS = 30
const LINK_MINUTES = 30

export const ready = () => Boolean(configured() && process.env.UNPOSED_SESSION_SECRET && process.env.UNPOSED_DATA_KEY)
export const sendReady = () => Boolean(process.env.RESEND_API_KEY)

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })

export const normEmail = (v) => {
  const e = String(v || '').trim().toLowerCase()
  return e.length <= 254 && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e) ? e : null
}

// POSTs must come from our own pages (the Origin host has to match the Host).
export function sameOrigin(request) {
  const o = request.headers.get('origin')
  if (!o) return false
  try {
    return new URL(o).host === request.headers.get('host')
  } catch {
    return false
  }
}

// ── session cookie: base64url(payload).hmac ─────────────────────────────────────────
const b64 = (s) => Buffer.from(s).toString('base64url')
const mac = (s) => createHmac('sha256', process.env.UNPOSED_SESSION_SECRET).update(s).digest('base64url')
const safeEq = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function sessionCookie(email) {
  const body = b64(JSON.stringify({ e: email, x: Date.now() + SESSION_DAYS * 864e5 }))
  const val = `${body}.${mac(body)}`
  return `${COOKIE}=${val}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`

export function sessionEmail(request) {
  if (!process.env.UNPOSED_SESSION_SECRET) return null
  const raw = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))
  if (!raw) return null
  const val = raw.slice(COOKIE.length + 1)
  const [body, sig] = val.split('.')
  if (!body || !sig || !safeEq(sig, mac(body))) return null
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    return p.x > Date.now() ? normEmail(p.e) : null
  } catch {
    return null
  }
}

// ── magic links ──────────────────────────────────────────────────────────────────────
const sha = (s) => createHash('sha256').update(s).digest('hex')

export async function makeLoginLink(email) {
  const token = randomBytes(32).toString('base64url')
  const { error } = await db().from('unposed_login_tokens').insert({
    token_hash: sha(token),
    email,
    expires_at: new Date(Date.now() + LINK_MINUTES * 60e3).toISOString(),
  })
  if (error) throw new Error(error.message)
  // Token in the URL fragment: it is never sent to a server by a mail scanner's prefetch or put in a Referer.
  return `${siteUrl()}/members/verify#t=${token}`
}

// Returns the email if the token was valid, and burns it. Single use.
export async function redeem(token) {
  if (!/^[\w-]{40,64}$/.test(String(token || ''))) return null
  const { data } = await db()
    .from('unposed_login_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('token_hash', sha(token))
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .select('email')
  return data?.[0]?.email || null
}

export async function owns(email, productId) {
  const { data } = await db().from('unposed_access').select('product_id').eq('email', email).eq('product_id', productId).maybeSingle()
  return Boolean(data)
}

// ── the paid prompt text (AES-256-GCM, decrypted only on the server) ─────────────────
const cache = {}
export function pack(id = 'unposed') {
  if (cache[id]) return cache[id]
  if (!ENCS[id]) return [] // a pack with no prompts yet
  const buf = Buffer.from(ENCS[id], 'base64')
  const d = createDecipheriv('aes-256-gcm', Buffer.from(process.env.UNPOSED_DATA_KEY, 'base64'), buf.subarray(0, 12))
  d.setAuthTag(buf.subarray(12, 28))
  cache[id] = JSON.parse(Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8'))
  return cache[id]
}
// Members-only photos for a pack, encrypted the same way (see scripts/encrypt-unposed-images.mjs). n is 1-based.
// Served only by api/unposed-img.js, after the same access check as the prompts. Returns a Buffer, or null.
const IMGS = { gwdbarbie: GWDBARBIE_IMG }
export function packImage(id, n) {
  const blob = IMGS[id]?.[n - 1]
  if (!blob) return null
  const buf = Buffer.from(blob, 'base64')
  const d = createDecipheriv('aes-256-gcm', Buffer.from(process.env.UNPOSED_DATA_KEY, 'base64'), buf.subarray(0, 12))
  d.setAuthTag(buf.subarray(12, 28))
  return Buffer.concat([d.update(buf.subarray(28)), d.final()])
}
// Girls Who Design courses: each one is sealed on its own (title, modules, every lesson) with its cover and downloads, see scripts/encrypt-courses.mjs.
// tier and id stay readable so we know which door a course sits behind without decrypting it.
const openBlob = (b64) => {
  const buf = Buffer.from(b64, 'base64')
  const d = createDecipheriv('aes-256-gcm', Buffer.from(process.env.UNPOSED_DATA_KEY, 'base64'), buf.subarray(0, 12))
  d.setAuthTag(buf.subarray(12, 28))
  return Buffer.concat([d.update(buf.subarray(28)), d.final()])
}
const courseCache = {}
export const courseTier = (id) => COURSES_ENC.find((c) => c.id === id)?.tier || null
export function course(id) {
  const c = COURSES_ENC.find((x) => x.id === id)
  if (!c) return null
  if (!courseCache[id]) courseCache[id] = { tier: c.tier, ...JSON.parse(openBlob(c.blob).toString('utf8')) }
  return courseCache[id]
}
export const courseIds = () => COURSES_ENC.map((c) => c.id)
export const lessonCount = (c) => c.modules.reduce((n, m) => n + m.lessons.length, 0)
// One file of a course ('cover', or a lesson download key). Returns { buf, name } or null.
export function courseFile(id, key) {
  const f = COURSE_FILES[id]?.[key]
  return f ? { buf: openBlob(f.data), name: f.name } : null
}
export const packCount = (id = 'unposed') => {
  try {
    return pack(id).length
  } catch {
    return 0
  }
}

// ── Girls Who Design access: two password doors (free, then premium) ─────────────────
// Passwords live ONLY in Vercel env vars (GWD_FREE_PASSWORD, GWD_PREMIUM_PASSWORD), never in code.
// Getting one right sets a signed cookie tied to the signed-in email. The cookie also carries a fingerprint of the
// password it was issued for, so changing a password in Vercel locks out everyone who used the old one.
// Premium implies free: someone with the premium password never needs the free one.
// Girls Who Design prompt packs. Each is a tile on the dashboard. Add one: encrypt its prompts (scripts/encrypt-unposed.mjs, pack name
// letters only, starting with gwd), import it into ENCS/IMGS above, then list it here. tier: 'free' (free door) or 'premium' (premium door).
// tile: the two photo numbers that fan out on the tile. The pack id must start with "gwd".
export const GWD_PACKS = {
  gwdbarbie: { tier: 'premium', title: 'BARBIE: IRL', blurb: 'Ten photo prompts where she’s the only real thing in a life-size toy world.', tile: [1, 2] },
}
export const GWD_COOKIE = 'gwd_pass'
const GWD_DAYS = 7
const gwdPw = (tier) => process.env[tier === 'premium' ? 'GWD_PREMIUM_PASSWORD' : 'GWD_FREE_PASSWORD'] || ''
const gwdTag = (tier) => createHash('sha256').update(`gwd:${tier}:${gwdPw(tier)}`).digest('base64url').slice(0, 16)
export const gwdConfigured = () => ({ free: Boolean(gwdPw('free')), premium: Boolean(gwdPw('premium')) })

export function gwdTiers(request, email) {
  const out = { free: false, premium: false }
  if (!email || !process.env.UNPOSED_SESSION_SECRET) return out
  const raw = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(GWD_COOKIE + '='))
  if (!raw) return out
  const [body, sig] = raw.slice(GWD_COOKIE.length + 1).split('.')
  if (!body || !sig || !safeEq(sig, mac(body))) return out
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (!(p.x > Date.now()) || p.e !== email) return out
    if (gwdPw('free') && p.t?.free === gwdTag('free')) out.free = true
    if (gwdPw('premium') && p.t?.premium === gwdTag('premium')) out.premium = true
  } catch {
    /* bad cookie: nothing unlocked */
  }
  if (out.premium) out.free = true
  return out
}

export function gwdCookie(email, unlocked) {
  const t = {}
  if (unlocked.free && gwdPw('free')) t.free = gwdTag('free')
  if (unlocked.premium && gwdPw('premium')) t.premium = gwdTag('premium')
  const body = b64(JSON.stringify({ e: email, t, x: Date.now() + GWD_DAYS * 864e5 }))
  return `${GWD_COOKIE}=${body}.${mac(body)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GWD_DAYS * 86400}`
}

// Constant-time compare (both sides hashed first so lengths match).
export function gwdMatches(tier, input) {
  const pw = gwdPw(tier)
  if (!pw || !input) return false
  const h = (v) => createHash('sha256').update(String(v)).digest()
  return timingSafeEqual(h(pw), h(input))
}

// ── email (Resend) ───────────────────────────────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const FROM = () => process.env.UNPOSED_EMAIL_FROM || 'her.exe <allie@alliefern.com>'

async function send({ to, subject, text, html }) {
  if (!sendReady()) return false
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: [to], reply_to: 'allie@alliefern.com', subject, text, html }),
    })
    return res.ok
  } catch {
    return false
  }
}

const sans = "'Helvetica Neue',Helvetica,Arial,sans-serif"
const shell = (inner) => `<!doctype html><html><body style="margin:0;background:#000;color:#fff;font-family:${sans}">
<div style="max-width:520px;margin:0 auto;padding:44px 26px">
<p style="margin:0 0 34px;font:italic 400 30px Georgia,'Times New Roman',serif;color:#fff">her.exe</p>
${inner}
<p style="margin:40px 0 0;font:12px/1.5 ${sans};color:#8a8a8a">Questions? Just reply to this email and it comes to Allie.</p>
</div></body></html>`
const button = (href, label) =>
  `<p style="margin:28px 0"><a href="${esc(href)}" style="display:inline-block;background:#fff;color:#000;text-decoration:none;font:700 13px ${sans};letter-spacing:.2em;padding:17px 28px">${label}</a></p>`

export function sendLoginEmail(to, link) {
  const subject = 'PROMPT PACK ACCESS: your her.exe login link'
  const text = `PROMPT PACK ACCESS

Here's your link into the her.exe members area:
${link}

It works once and lasts 30 minutes. No password, ever.

Didn't ask for this? Ignore it. Nothing happens unless you tap the link.

Questions? Reply to this email and it comes to Allie.`
  const html = shell(`<p style="margin:0 0 10px;font:700 11px ${sans};letter-spacing:.22em;color:#a3a3a3">PROMPT PACK ACCESS</p>
<h1 style="margin:0 0 14px;font:400 44px/1 Impact,'Arial Narrow',sans-serif;letter-spacing:.01em;text-transform:uppercase">Let yourself in.</h1>
<p style="margin:0;font:16px/1.55 ${sans};color:#d4d4d4">Tap the button and you're straight into your prompts. The link works once and lasts 30 minutes. No password, ever.</p>
${button(link, 'OPEN MY PROMPTS →')}
<p style="margin:0;font:13px/1.55 ${sans};color:#a3a3a3">Didn't ask for this? Ignore it. Nothing happens unless you tap the link.</p>`)
  return send({ to, subject, text, html })
}

export function sendWelcomeEmail(to, link, title) {
  const subject = `PROMPT PACK ACCESS: ${title} is yours`
  const text = `PROMPT PACK ACCESS

You're in. ${title} is unlocked.

Open your prompts:
${link}

That link works once and lasts 30 minutes. After today, go to herexe.com/members, enter this email and we'll send you a fresh link. No password, ever.

Questions? Reply to this email and it comes to Allie.`
  const html = shell(`<p style="margin:0 0 10px;font:700 11px ${sans};letter-spacing:.22em;color:#a3a3a3">PROMPT PACK ACCESS</p>
<h1 style="margin:0 0 14px;font:400 44px/1 Impact,'Arial Narrow',sans-serif;letter-spacing:.01em;text-transform:uppercase">${esc(title)} is yours.</h1>
<p style="margin:0;font:16px/1.55 ${sans};color:#d4d4d4">You're in. Your prompts are unlocked. Tap below to open them.</p>
${button(link, 'OPEN MY PROMPTS →')}
<p style="margin:0 0 10px;font:14px/1.55 ${sans};color:#d4d4d4"><b>Next time:</b> go to <a href="${esc(siteUrl())}/members" style="color:#8a95ff">herexe.com/members</a>, enter this email, and we'll send a fresh link. No password, ever.</p>
<p style="margin:0;font:13px/1.55 ${sans};color:#a3a3a3">That button works once and lasts 30 minutes.</p>`)
  return send({ to, subject, text, html })
}

// FROSTBITE (free pack) access email. Subject is deliberately plain so people can find it: FROSTBITE PROMPTS ACCESS.
export function sendFreePackEmail(to, link, title = 'FROSTBITE') {
  const subject = `${title} PROMPTS ACCESS`
  const text = `${title} PROMPTS ACCESS

Here's your link to open ${title}:
${link}

It works once and lasts 30 minutes. No password, ever. After today, go to herexe.com/members, enter this email and we'll send a fresh link.

What happens when you open it: you'll also join the her.exe prompts email list, so you hear about new prompt drops. You can unsubscribe in one click from any email we send.

Didn't ask for this? Ignore it. Nothing happens unless you tap the link, and you won't be added to anything.

Questions? Reply to this email and it comes to Allie.`
  const iceC = '#9edcff'
  const html = shell(`<p style="margin:0 0 10px;font:700 11px ${sans};letter-spacing:.22em;color:${iceC}">${esc(title)} PROMPTS ACCESS</p>
<h1 style="margin:0 0 14px;font:400 52px/1 Impact,'Arial Narrow',sans-serif;letter-spacing:.01em;text-transform:uppercase;color:#fff">${esc(title)} is <span style="color:${iceC}">yours.</span></h1>
<p style="margin:0;font:16px/1.55 ${sans};color:#d4d4d4">Tap the button to open your free prompts. The link works once and lasts 30 minutes. No password, ever.</p>
<p style="margin:28px 0"><a href="${esc(link)}" style="display:inline-block;background:${iceC};color:#000;text-decoration:none;font:700 13px ${sans};letter-spacing:.2em;padding:17px 28px">OPEN ${esc(title)} →</a></p>
<p style="margin:0 0 12px;font:14px/1.55 ${sans};color:#d4d4d4"><b>Good to know:</b> when you open the link you'll also join the her.exe prompts email list, so you hear when new prompts drop. Unsubscribe in one click from any email, any time.</p>
<p style="margin:0 0 10px;font:14px/1.55 ${sans};color:#d4d4d4"><b>Next time:</b> go to <a href="${esc(siteUrl())}/members" style="color:${iceC}">herexe.com/members</a>, enter this email, and we'll send a fresh link.</p>
<p style="margin:0;font:13px/1.55 ${sans};color:#a3a3a3">Didn't ask for this? Ignore it. Nothing happens unless you tap the button, and you won't be added to anything.</p>`)
  return send({ to, subject, text, html })
}
