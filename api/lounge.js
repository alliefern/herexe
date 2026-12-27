// The guest lounge for After Hours: 2027 (herexe.com/collab/lounge).
// Every request carries the guest's private key (from their link) as a Bearer token.
// Everything returned is scoped to that one guest: their own invitation, the photos THEY are in,
// and the other guests' cards. Never anyone's emails or other people's proofs.
// Another guest's prompt refs (face/body photos + description) only come back as `crew`: guests this one
// has an accepted "Shoot with me" with, who are still opted in to that kind of shot. Never Kate.
//
// GET  /api/lounge                 -> the whole lounge for this guest
// POST /api/lounge { action, ... } -> rsvp | profile | upload | pair | pair_answer | pair_done | proof
import { json } from './_lib/clients.js'
import { db, EVENT, UUID, configured, CANCELLED } from './_lib/collab.js'
import {
  PAIR_KINDS, SHOT_OPS, LOUNGE_BUCKET, REF_LIMITS, clean, exists, guestFor, isHost, okImage, readJson, refsOf, signedUpload, signedViews,
} from './_lib/lounge.js'

const NOPE = () => json({ error: 'That link isn’t valid any more. Check your latest email from us, or reply to it and we’ll sort you out.' }, 401)

export async function GET(request) {
  if (!configured()) return json({ preview: true })
  if (CANCELLED) return json({ error: 'After Hours: 2027 is cancelled.' }, 410)
  const me = await guestFor(request)
  if (!me) return NOPE()
  const sb = db()

  const [guestsQ, pairsQ, mineQ] = await Promise.all([
    sb.from('collab_applications')
      .select('id, character_name, character_ig, lounge_bio, lounge_portrait, lounge_outfit, lounge_open_to, photo_ops, guest_rsvp')
      .eq('event', EVENT).eq('status', 'approved').not('lounge_key_hash', 'is', null)
      .order('character_name'),
    sb.from('lounge_pairs').select('*').or(`from_guest.eq.${me.id},to_guest.eq.${me.id}`).order('created_at', { ascending: false }),
    sb.from('lounge_proof_guests').select('proof_id, status, note, decided_at').eq('guest_id', me.id),
  ])
  if (guestsQ.error || pairsQ.error || mineQ.error) return json({ error: 'The lounge is having a moment. Refresh in a sec.' }, 502)

  // Guests who are still on the list. Anyone moved off the list disappears from the room too.
  const guests = guestsQ.data
  const inRoom = new Set(guests.map((g) => g.id))
  const pairs = pairsQ.data.filter((p) => inRoom.has(p.from_guest) && inRoom.has(p.to_guest))

  // Crew = who this guest can put in a group prompt. Both said yes in Find friends, and the other guest
  // is still opted in to that kind of shot. Switch the opt-in off and your refs leave their generator.
  const byGuest = Object.fromEntries(guests.map((g) => [g.id, g]))
  const crewIds = [...new Set(pairs
    .filter((p) => p.status === 'accepted')
    .map((p) => ({ other: byGuest[p.from_guest === me.id ? p.to_guest : p.from_guest], kind: p.photo_op }))
    .filter(({ other, kind }) => other && other.id !== me.id && !isHost(other) && (other.lounge_open_to || []).includes(kind))
    .map(({ other }) => other.id))]
  let crewRows = []
  if (crewIds.length) {
    const { data, error } = await sb.from('collab_applications')
      .select('id, character_name, lounge_refs, lounge_look, lounge_outfit_desc').in('id', crewIds)
    if (error) return json({ error: 'The lounge is having a moment. Refresh in a sec.' }, 502)
    crewRows = data
  }

  // The proofs this guest is in, plus who else is in each one (names only) and how many have said yes.
  let proofs = []
  const proofIds = mineQ.data.map((r) => r.proof_id)
  if (proofIds.length) {
    const [pQ, othersQ] = await Promise.all([
      sb.from('lounge_proofs').select('id, photo_op, title, caption, image_path, version, updated_at').in('id', proofIds).is('archived_at', null),
      sb.from('lounge_proof_guests').select('proof_id, guest_id, status').in('proof_id', proofIds),
    ])
    if (pQ.error || othersQ.error) return json({ error: 'The lounge is having a moment. Refresh in a sec.' }, 502)
    const mine = Object.fromEntries(mineQ.data.map((r) => [r.proof_id, r]))
    proofs = pQ.data.map((p) => {
      const everyone = othersQ.data.filter((o) => o.proof_id === p.id)
      return {
        ...p,
        my_status: mine[p.id].status,
        my_note: mine[p.id].note,
        decided_at: mine[p.id].decided_at,
        with: everyone.filter((o) => o.guest_id !== me.id).map((o) => o.guest_id),
        approved_count: everyone.filter((o) => o.status === 'approved').length,
        people: everyone.length,
      }
    }).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
  }

  const myShots = me.lounge_shots || {}
  const urls = await signedViews([
    ...Object.values(myShots),
    ...guests.map((g) => g.lounge_portrait),
    ...guests.map((g) => g.lounge_outfit),
    ...proofs.map((p) => p.image_path),
    ...refsOf(me).face, ...refsOf(me).body,
    ...crewRows.flatMap((c) => [...refsOf(c).face, ...refsOf(c).body]),
  ])
  const refUrls = (g) => {
    const r = refsOf(g)
    return { face: r.face.map((p) => ({ path: p, url: urls[p] || null })), body: r.body.map((p) => ({ path: p, url: urls[p] || null })) }
  }

  await sb.from('collab_applications').update({ lounge_seen_at: new Date().toISOString() }).eq('id', me.id)

  return json({
    me: {
      id: me.id,
      character_name: me.character_name,
      character_ig: me.character_ig,
      applicant_name: me.applicant_name,
      photo_ops: me.photo_ops,
      guest_rsvp: me.guest_rsvp,
      lounge_bio: me.lounge_bio,
      portrait: urls[me.lounge_portrait] || null,
      outfit: urls[me.lounge_outfit] || null,
      open_to: me.lounge_open_to || [],
      shots: Object.fromEntries(Object.entries(myShots).map(([k, v]) => [k, urls[v] || null])),
      refs: refUrls(me),
      look: me.lounge_look || '',
      outfit_desc: me.lounge_outfit_desc || '',
      muted: me.lounge_muted,
      reel_opt_in: me.reel_opt_in,
    },
    guests: guests.map(({ lounge_portrait, lounge_outfit, lounge_open_to, ...g }) => ({
      ...g, portrait: urls[lounge_portrait] || null, outfit: urls[lounge_outfit] || null, open_to: lounge_open_to || [],
    })),
    pairs,
    crew: crewRows.map((c) => {
      const r = refUrls(c)
      // Partners see the images, never the storage paths.
      return { id: c.id, character_name: c.character_name, look: c.lounge_look || '', outfit_desc: c.lounge_outfit_desc || '',
        face: r.face.map((x) => x.url).filter(Boolean), body: r.body.map((x) => x.url).filter(Boolean) }
    }),
    proofs: proofs.map(({ image_path, ...p }) => ({ ...p, image: urls[image_path] || null })),
  })
}

export async function POST(request) {
  if (!configured()) return json({ preview: true })
  if (CANCELLED) return json({ error: 'After Hours: 2027 is cancelled.' }, 410)
  const me = await guestFor(request)
  if (!me) return NOPE()
  const b = await readJson(request)
  if (!b || typeof b.action !== 'string') return json({ error: 'Bad request.' }, 400)

  const sb = db()
  const now = new Date().toISOString()
  const fail = (msg = 'That didn’t save. Try again.') => json({ error: msg }, 502)
  const muted = () => json({ error: 'Posting is paused on your account. Reply to your invitation email if that’s a surprise.' }, 403)
  // Another guest in the lounge (with what they're up for), or null.
  const guest = async (id) => {
    if (!UUID.test(String(id || ''))) return null
    const { data } = await sb.from('collab_applications').select('id, lounge_open_to').eq('id', id).eq('event', EVENT)
      .eq('status', 'approved').not('lounge_key_hash', 'is', null).maybeSingle()
    return data
  }
  const RULES = 'Photorealistic AI character, clearly 18+, mine or used with rights, no real person’s face, not Kate.'

  switch (b.action) {
    // Their answer to Kate's invitation.
    case 'rsvp': {
      if (!['attending', 'not_attending'].includes(b.answer)) return json({ error: 'Bad request.' }, 400)
      const { error } = await sb.from('collab_applications').update({ guest_rsvp: b.answer, guest_rsvp_at: now }).eq('id', me.id)
      return error ? fail() : json({ ok: true })
    }

    // Their card in Find friends: line, character photo, outfit photo, and what they're up for.
    case 'profile': {
      if (me.lounge_muted && (b.portrait || b.outfit)) return muted()
      if (isHost(me) && b.ref && !b.ref.remove) return json({ error: 'Kate’s refs live in the official cameo pack.' }, 403)
      const patch = {}
      const old = []
      if (b.bio !== undefined) patch.lounge_bio = clean(b.bio, 200)
      if (b.look !== undefined) patch.lounge_look = clean(b.look, 400)
      if (b.outfit_desc !== undefined) patch.lounge_outfit_desc = clean(b.outfit_desc, 300)
      // Prompt refs. ref: { kind: 'face' | 'body', path } adds one; ref: { kind, remove: path } deletes one.
      if (b.ref !== undefined) {
        const kind = b.ref?.kind
        if (!REF_LIMITS[kind]) return json({ error: 'Bad request.' }, 400)
        const refs = refsOf(me)
        const list = [...refs[kind]]
        if (b.ref.remove !== undefined) {
          if (!list.includes(b.ref.remove)) return json({ ok: true })
          old.push(b.ref.remove)
          refs[kind] = list.filter((x) => x !== b.ref.remove)
        } else {
          if (me.lounge_muted) return muted()
          if (list.length >= REF_LIMITS[kind]) return json({ error: `That’s the max (${REF_LIMITS[kind]}). Remove one first.` }, 400)
          if (!String(b.ref.path).startsWith(`refs/${me.id}/${kind}/`) || !(await exists(b.ref.path))) return json({ error: 'Bad request.' }, 400)
          if (!b.attest) return json({ error: 'Tick the house rules box first.' }, 400)
          refs[kind] = [...list, b.ref.path]
        }
        patch.lounge_refs = refs
      }
      if (b.open_to !== undefined) {
        if (!Array.isArray(b.open_to) || !b.open_to.every((k) => PAIR_KINDS.includes(k))) return json({ error: 'Bad request.' }, 400)
        patch.lounge_open_to = [...new Set(b.open_to)]
      }
      for (const [field, col, folder] of [['portrait', 'lounge_portrait', 'portraits'], ['outfit', 'lounge_outfit', 'outfits']]) {
        if (b[field] === undefined) continue
        if (b[field] === null) { patch[col] = null; if (me[col]) old.push(me[col]); continue }
        if (!String(b[field]).startsWith(`${folder}/${me.id}/`) || !(await exists(b[field]))) return json({ error: 'Bad request.' }, 400)
        if (!b.attest) return json({ error: 'Tick the house rules box first.' }, 400)
        patch[col] = b[field]
        if (me[col]) old.push(me[col])
      }
      // Their shot for one photo op (for the roundup). shot: { op, path } to set, { op, path: null } to remove.
      if (b.shot !== undefined) {
        const op = b.shot?.op
        if (!SHOT_OPS.includes(op)) return json({ error: 'Bad request.' }, 400)
        const shots = { ...(me.lounge_shots || {}) }
        if (shots[op]) old.push(shots[op])
        if (b.shot.path === null) delete shots[op]
        else {
          if (me.lounge_muted) return muted()
          if (!String(b.shot.path).startsWith(`shots/${me.id}/`) || !(await exists(b.shot.path))) return json({ error: 'Bad request.' }, 400)
          if (!b.attest) return json({ error: 'Tick the house rules box first.' }, 400)
          shots[op] = b.shot.path
        }
        patch.lounge_shots = shots
      }
      const { error } = await sb.from('collab_applications').update(patch).eq('id', me.id)
      if (error) return fail()
      if (old.length) await sb.storage.from(LOUNGE_BUCKET).remove(old)
      return json({ ok: true })
    }

    // Signed upload URL for a portrait or a lounge photo. Files land in this guest's own folder.
    case 'upload': {
      if (me.lounge_muted) return muted()
      const folder = { portrait: 'portraits', outfit: 'outfits', shot: 'shots', face: 'refs', body: 'refs' }[b.kind]
      if (!folder || !okImage(b)) return json({ error: 'Photos need to be JPG, PNG or WebP and under 15 MB.' }, 400)
      const up = await signedUpload(folder === 'refs' ? `refs/${me.id}/${b.kind}` : `${folder}/${me.id}`, b.type)
      return up ? json(up) : fail('Uploads are having a moment. Try again in a minute.')
    }

    // "Shoot with me?" Ask another guest for a selfie or a photo booth shot (only ones they're up for).
    case 'pair': {
      if (me.lounge_muted) return muted()
      if (!PAIR_KINDS.includes(b.photo_op)) return json({ error: 'Pick selfie or photo booth.' }, 400)
      const them = b.to === me.id ? null : await guest(b.to)
      if (!them) return json({ error: 'That guest isn’t in the lounge.' }, 400)
      if (!(them.lounge_open_to || []).includes(b.photo_op)) return json({ error: 'They’re not taking requests for that one.' }, 400)
      const { error } = await sb.from('lounge_pairs').upsert(
        { from_guest: me.id, to_guest: b.to, photo_op: b.photo_op, note: clean(b.note, 300), status: 'pending', updated_at: now },
        { onConflict: 'from_guest,to_guest,photo_op' },
      )
      return error ? fail() : json({ ok: true })
    }

    // Accept or decline a request sent to you, or cancel one you sent.
    case 'pair_answer': {
      if (!UUID.test(String(b.id || ''))) return json({ error: 'Bad request.' }, 400)
      const { data: pair } = await sb.from('lounge_pairs').select('*').eq('id', b.id).maybeSingle()
      if (!pair) return json({ error: 'That request has gone.' }, 404)
      const mineToAnswer = pair.to_guest === me.id && ['accepted', 'declined'].includes(b.answer)
      const mineToCancel = pair.from_guest === me.id && b.answer === 'cancelled'
      if (!mineToAnswer && !mineToCancel) return json({ error: 'Not yours to answer.' }, 403)
      const { error } = await sb.from('lounge_pairs').update({ status: b.answer, updated_at: now }).eq('id', b.id)
      return error ? fail() : json({ ok: true })
    }

    // Tick off your side of a shot you agreed to ("Made it").
    case 'pair_done': {
      if (!UUID.test(String(b.id || ''))) return json({ error: 'Bad request.' }, 400)
      const { data: pair } = await sb.from('lounge_pairs').select('from_guest, to_guest, status, done_by').eq('id', b.id).maybeSingle()
      if (!pair || pair.status !== 'accepted' || ![pair.from_guest, pair.to_guest].includes(me.id)) return json({ error: 'That shot isn’t yours.' }, 403)
      const done = new Set(pair.done_by || [])
      if (b.done) done.add(me.id); else done.delete(me.id)
      const { error } = await sb.from('lounge_pairs').update({ done_by: [...done], updated_at: now }).eq('id', b.id)
      return error ? fail() : json({ ok: true })
    }

    // For your approval: approve, ask for edits, or pull a photo they're in.
    case 'proof': {
      if (!UUID.test(String(b.id || '')) || !['approved', 'edits', 'pulled'].includes(b.decision)) return json({ error: 'Bad request.' }, 400)
      const note = clean(b.note, 1000)
      if (b.decision === 'edits' && !note) return json({ error: 'Tell us what to change.' }, 400)
      const { data: mine } = await sb.from('lounge_proof_guests').select('proof_id, lounge_proofs!inner (version, archived_at)')
        .eq('proof_id', b.id).eq('guest_id', me.id).maybeSingle()
      if (!mine || mine.lounge_proofs.archived_at) return json({ error: 'That photo isn’t waiting on you.' }, 404)
      const { error } = await sb.from('lounge_proof_guests')
        .update({ status: b.decision, note, decided_at: now })
        .eq('proof_id', b.id).eq('guest_id', me.id)
      if (error) return fail()
      await sb.from('lounge_proof_log').insert({ proof_id: b.id, guest_id: me.id, action: b.decision, note, version: mine.lounge_proofs.version })
      return json({ ok: true })
    }

    default:
      return json({ error: 'Bad request.' }, 400)
  }
}
