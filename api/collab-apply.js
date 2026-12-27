// POST /api/collab-apply  -> one RSVP for After Hours: 2027. No approval step (Allie, 16 Dec):
// once the door check and fine print pass, the guest is on the list straight away, gets a private
// lounge link, and an instant "You're going" email. Allie can still remove anyone from backstage.
// Photos must already be in apps/<uploadId>/ (see collab-upload.js). The server checks
// what's actually in storage instead of trusting paths sent by the browser.
import { json, siteUrl } from './_lib/clients.js'
import { db as admin, BUCKET, EVENT, UUID, configured, isClosed, CANCELLED } from './_lib/collab.js'
import { hashKey, newKey } from './_lib/lounge.js'
import { sendGoingEmail, sendNewAttendeeEmail } from './_lib/email.js'

// Everyone can shoot these. Kate's table (midnight_table) is only for the five Allie picks.
const OPEN_OPS = ['arrivals', 'step_repeat', 'photo_booth', 'morning_after']

const COMFORT = ['arm-around', 'hug', 'cheek-kiss', 'hands-off']
const OUTFIT = ['pick', 'own', 'stylist']
const handle = (v) => String(v || '').trim().replace(/^@/, '')
const text = (v, max) => String(v || '').trim().slice(0, max)

export async function POST(request) {
  if (!configured()) return json({ preview: true })
  if (isClosed()) return json({ error: CANCELLED ? 'After Hours: 2027 is cancelled.' : 'The guest list for After Hours: 2027 is closed.' }, 410)

  let b
  try {
    b = await request.json()
  } catch {
    return json({ error: 'Something went sideways. Try again.' }, 400)
  }
  if (b.website) return json({ ok: true }) // honeypot: bots fill every field

  const door = b.door || {}
  const fine = b.fine || {}
  if (!door.adult || !door.characterAdult || !door.photoreal)
    return json({ error: 'The door check has to be a yes on all three.' }, 400)
  if (!fine.aiGenerated || !fine.rights || !fine.refsUse || !fine.pullSlides)
    return json({ error: 'Tick all four boxes in the fine print to RSVP.' }, 400)

  const row = {
    event: EVENT,
    applicant_name: text(b.applicantName, 80),
    email: text(b.email, 200).toLowerCase(),
    applicant_ig: handle(b.applicantIg),
    character_name: text(b.characterName, 80),
    character_ig: handle(b.characterIg),
    bio: text(b.bio, 160),
    personality: text(b.personality, 80),
    style: text(b.style, 80),
    hair: text(b.hair, 120),
    eyes: text(b.eyes, 120),
    skin: text(b.skin, 120),
    signature: text(b.signature, 400),
    rules_never: text(b.rulesNever, 600),
    rules_always: text(b.rulesAlways, 600),
    outfit_choice: OUTFIT.includes(b.outfitChoice) ? b.outfitChoice : null,
    outfit_vibe: text(b.outfitVibe, 80),
    outfit_notes: text(b.outfitNotes, 400),
    knows_kate: text(b.knowsKate, 80),
    story: text(b.story, 600),
    midnight_plan: text(b.midnightPlan, 300),
    comfort: (Array.isArray(b.comfort) ? b.comfort : []).filter((c) => COMFORT.includes(c)),
    reel_opt_in: b.reel === true,
    future_events: b.futureEvents === true,
    sponsored_looks: b.sponsoredLooks === true,
    consents: { ...door, ...fine, at: new Date().toISOString(), ua: text(request.headers.get('user-agent'), 200) },
  }

  const ig = /^[a-zA-Z0-9_.]{1,30}$/
  if (!row.applicant_name || !row.character_name) return json({ error: 'We need your name and your character’s name.' }, 400)
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email)) return json({ error: 'That email doesn’t look right.' }, 400)
  if (!ig.test(row.applicant_ig) || !ig.test(row.character_ig)) return json({ error: 'Check both Instagram handles.' }, 400)
  if (!row.outfit_choice) return json({ error: 'Pick how your character is getting dressed.' }, 400)
  if (!UUID.test(String(b.uploadId || ''))) return json({ error: 'Your photos didn’t upload. Go back and try again.' }, 400)

  const sb = admin()
  const folder = `apps/${b.uploadId}`
  const { data: objects, error: listErr } = await sb.storage.from(BUCKET).list(folder, { limit: 20 })
  if (listErr) return json({ error: 'Uploads are having a moment. Try again in a minute.' }, 502)
  const names = (objects || []).map((o) => o.name)
  row.ref_paths = names.filter((n) => n.startsWith('ref-')).sort().map((n) => `${folder}/${n}`)
  row.outfit_path = names.filter((n) => n.startsWith('outfit.')).map((n) => `${folder}/${n}`)[0] || null
  if (row.ref_paths.length < 3) return json({ error: 'At least 3 reference photos need to finish uploading.' }, 400)
  if (row.outfit_choice === 'own' && !row.outfit_path) return json({ error: 'Upload your outfit reference, or pick another option.' }, 400)

  // Instant yes. The lounge key is the guest's whole credential: only its hash is stored.
  const key = newKey()
  const now = new Date().toISOString()
  Object.assign(row, {
    status: 'approved', reviewed_at: now, review_note: 'Auto-confirmed RSVP',
    photo_ops: OPEN_OPS, guest_rsvp: 'attending', guest_rsvp_at: now,
    lounge_key_hash: hashKey(key), lounge_key_at: now,
  })

  const { error } = await sb.from('collab_applications').insert(row)
  if (error) {
    if (error.code === '23505') return json({ error: `@${row.character_ig} has already RSVP'd. One RSVP per character.` }, 409)
    return json({ error: 'That didn’t save. Try again in a minute.' }, 502)
  }

  const loungeUrl = `${siteUrl()}/collab/lounge#key=${key}`
  // The guest's email and Allie's heads-up go out together. Neither can fail the RSVP: send() never throws.
  const [emailed] = await Promise.all([
    sendGoingEmail({
      to: row.email, name: row.applicant_name, character: row.character_name, characterIg: row.character_ig,
      loungeUrl, kitUrl: `${siteUrl()}/collab/kit`,
    }),
    sendNewAttendeeEmail(row).catch(() => false),
  ])
  return json({ ok: true, loungeUrl, emailed })
}
