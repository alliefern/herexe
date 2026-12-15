// Server-only helpers for /api/collab/*. Never import from src/.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { EVENT, LIMITS, LABELS, EMAIL_RE, cleanHandle } from '../../src/collab/event.js'

export const BUCKET = 'collab-refs'
export const live = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)

export const newToken = () => randomBytes(24).toString('base64url')
export const hash = (s) => createHash('sha256').update(String(s)).digest('hex')
export function sameHash(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Review page auth. The key lives in Vercel as COLLAB_ADMIN_KEY and nowhere else. */
export function adminOk(request) {
  const key = process.env.COLLAB_ADMIN_KEY
  if (!key || key.length < 12) return false
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  return sameHash(hash(given), hash(key))
}

export const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

/** Validates the list of files the browser wants to upload. Returns an error string or null. */
export function checkFiles(files) {
  if (!Array.isArray(files)) return 'Add your reference photos.'
  const refs = files.filter((f) => f && f.kind === 'ref')
  const outfits = files.filter((f) => f && f.kind === 'outfit')
  if (refs.length + outfits.length !== files.length) return 'Something was off with those photos. Try adding them again.'
  if (refs.length < LIMITS.refsMin) return `Add at least ${LIMITS.refsMin} reference photos.`
  if (refs.length > LIMITS.refsMax) return `${LIMITS.refsMax} reference photos max.`
  if (outfits.length > 1) return 'Just one outfit photo.'
  for (const f of files) {
    if (!LIMITS.types.includes(f.type)) return 'Photos need to be JPG, PNG or WebP.'
    if (!(f.size > 0) || f.size > LIMITS.fileBytes) return 'Each photo needs to be under 15 MB.'
  }
  return null
}

const str = (v, max) => String(v ?? '').trim().slice(0, max)
const bool = (v) => v === true

/**
 * The server's own copy of the form rules. The page checks all of this too,
 * but nothing the browser says is trusted on its own.
 * Returns { error } or { clean }.
 */
export function cleanAnswers(a, email) {
  if (!a || typeof a !== 'object') return { error: 'Your answers didn’t come through. Try again.' }
  const g = a.gates || {}
  if (!(bool(g.adult) && bool(g.characterAdult) && bool(g.photoreal)))
    return { error: 'This party is for photorealistic AI characters who are clearly adults, run by adults.' }

  const you = a.you || {}
  const ch = a.character || {}
  const look = a.look || {}
  const rules = a.rules || {}
  const outfit = a.outfit || {}
  const story = a.story || {}
  const extras = a.extras || {}
  const c = a.consent || {}

  const clean = {
    gates: { adult: true, characterAdult: true, photoreal: true },
    you: {
      name: str(you.name, 80),
      email: str(you.email, 200).toLowerCase(),
      handle: cleanHandle(you.handle),
    },
    character: {
      name: str(ch.name, 80),
      handle: cleanHandle(ch.handle),
      isPublic: bool(ch.isPublic),
      bio: str(ch.bio, 160),
      personality: str(ch.personality, 80),
      style: str(ch.style, 80),
    },
    look: {
      hair: str(look.hair, 300),
      eyes: str(look.eyes, 200),
      skin: str(look.skin, 200),
      signature: str(look.signature, 600),
    },
    rules: { never: str(rules.never, 800), always: str(rules.always, 800) },
    outfit: {
      choice: LABELS.outfit[outfit.choice] ? outfit.choice : '',
      notes: str(outfit.notes, 400),
    },
    story: {
      relation: LABELS.relation[story.relation] ? story.relation : '',
      relationOther: str(story.relationOther, 120),
      midnight: str(story.midnight, 300),
      comfort: Array.isArray(story.comfort) ? [...new Set(story.comfort.filter((x) => LABELS.comfort[x]))] : [],
    },
    extras: {
      reel: LABELS.reel[extras.reel] ? extras.reel : '',
      futureEvents: bool(extras.futureEvents),
      sponsoredLooks: bool(extras.sponsoredLooks),
      anythingElse: str(extras.anythingElse, 800),
    },
    consent: { aiOnly: bool(c.aiOnly), rights: bool(c.rights), license: bool(c.license), approve: bool(c.approve), label: bool(c.label) },
  }
  if (clean.story.comfort.includes('none')) clean.story.comfort = ['none']

  if (!clean.you.name) return { error: 'Add your name.' }
  if (!EMAIL_RE.test(clean.you.email) || clean.you.email !== String(email).toLowerCase())
    return { error: 'That email doesn’t match the one you started with.' }
  if (!clean.you.handle) return { error: 'Add your Instagram handle.' }
  if (!clean.character.name) return { error: 'Add your character’s name.' }
  if (!clean.character.handle) return { error: 'Add your character’s Instagram handle.' }
  if (!clean.character.isPublic) return { error: 'Your character’s account needs to be public to be a collaborator.' }
  if (!clean.character.bio) return { error: 'Add a one-line bio for your character.' }
  if (!clean.look.hair) return { error: 'Tell me about their hair.' }
  if (!clean.outfit.choice) return { error: 'Pick what they’re wearing.' }
  if (!clean.story.relation) return { error: 'Tell me how they know Kate.' }
  if (clean.story.relation === 'other' && !clean.story.relationOther) return { error: 'Tell me how they know Kate.' }
  if (!clean.story.comfort.length) return { error: 'Pick what they’re comfortable with in photos.' }
  if (!clean.extras.reel) return { error: 'Let me know if you’re making an arrival reel.' }
  if (!Object.values(clean.consent).every(Boolean)) return { error: 'Tick every box in the fine print to send your RSVP.' }
  return { clean }
}

export { EVENT }
