// The guest lounge for After Hours: 2027 (herexe.com/collab/lounge).
// Every request carries the guest's private key (from their link) as a Bearer token.
// Everything returned is scoped to that one guest: their own invitation, the photos THEY are in,
// and the shared lounge. Never anyone's reference photos, emails, or other people's proofs.
//
// GET  /api/lounge                 -> the whole lounge for this guest
// POST /api/lounge { action, ... } -> rsvp | profile | upload | post | delete_post | reply | delete_reply
//                                     | report | pair | pair_answer | proof
import { json } from './_lib/clients.js'
import { db, EVENT, UUID, configured } from './_lib/collab.js'
import {
  PHOTO_OPS, LOUNGE_BUCKET, clean, exists, guestFor, okImage, readJson, signedUpload, signedViews,
} from './_lib/lounge.js'

const NOPE = () => json({ error: 'That link isn’t valid any more. Check your latest email from us, or reply to it and we’ll sort you out.' }, 401)

export async function GET(request) {
  if (!configured()) return json({ preview: true })
  const me = await guestFor(request)
  if (!me) return NOPE()
  const sb = db()

  const [guestsQ, postsQ, pairsQ, mineQ] = await Promise.all([
    sb.from('collab_applications')
      .select('id, character_name, character_ig, lounge_bio, lounge_portrait, photo_ops, guest_rsvp')
      .eq('event', EVENT).eq('status', 'approved').not('lounge_key_hash', 'is', null)
      .order('character_name'),
    sb.from('lounge_posts')
      .select('id, guest_id, body, photo_path, photo_op, looking_for, created_at, lounge_replies (id, guest_id, body, created_at, hidden_at)')
      .eq('event', EVENT).is('hidden_at', null)
      .order('created_at', { ascending: false }).limit(150),
    sb.from('lounge_pairs').select('*').or(`from_guest.eq.${me.id},to_guest.eq.${me.id}`).order('created_at', { ascending: false }),
    sb.from('lounge_proof_guests').select('proof_id, status, note, decided_at').eq('guest_id', me.id),
  ])
  if (guestsQ.error || postsQ.error || pairsQ.error || mineQ.error) return json({ error: 'The lounge is having a moment. Refresh in a sec.' }, 502)

  // Guests who are still on the list. Anyone moved off the list disappears from the room too.
  const guests = guestsQ.data
  const inRoom = new Set(guests.map((g) => g.id))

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

  const posts = postsQ.data
    .filter((p) => inRoom.has(p.guest_id))
    .map(({ lounge_replies, ...p }) => ({
      ...p,
      replies: (lounge_replies || [])
        .filter((r) => !r.hidden_at && inRoom.has(r.guest_id))
        .sort((a, b) => (a.created_at > b.created_at ? 1 : -1))
        .map(({ hidden_at, ...r }) => r),
    }))

  const urls = await signedViews([
    ...guests.map((g) => g.lounge_portrait),
    ...posts.map((p) => p.photo_path),
    ...proofs.map((p) => p.image_path),
  ])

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
      muted: me.lounge_muted,
      reel_opt_in: me.reel_opt_in,
    },
    guests: guests.map(({ lounge_portrait, ...g }) => ({ ...g, portrait: urls[lounge_portrait] || null })),
    posts: posts.map(({ photo_path, ...p }) => ({ ...p, photo: urls[photo_path] || null })),
    pairs: pairsQ.data.filter((p) => inRoom.has(p.from_guest) && inRoom.has(p.to_guest)),
    proofs: proofs.map(({ image_path, ...p }) => ({ ...p, image: urls[image_path] || null })),
  })
}

export async function POST(request) {
  if (!configured()) return json({ preview: true })
  const me = await guestFor(request)
  if (!me) return NOPE()
  const b = await readJson(request)
  if (!b || typeof b.action !== 'string') return json({ error: 'Bad request.' }, 400)

  const sb = db()
  const now = new Date().toISOString()
  const fail = (msg = 'That didn’t save. Try again.') => json({ error: msg }, 502)
  const muted = () => json({ error: 'Posting is paused on your account. Reply to your invitation email if that’s a surprise.' }, 403)
  const isGuest = async (id) => {
    if (!UUID.test(String(id || ''))) return false
    const { data } = await sb.from('collab_applications').select('id').eq('id', id).eq('event', EVENT)
      .eq('status', 'approved').not('lounge_key_hash', 'is', null).maybeSingle()
    return Boolean(data)
  }

  switch (b.action) {
    // Their answer to Kate's invitation.
    case 'rsvp': {
      if (!['attending', 'not_attending'].includes(b.answer)) return json({ error: 'Bad request.' }, 400)
      const { error } = await sb.from('collab_applications').update({ guest_rsvp: b.answer, guest_rsvp_at: now }).eq('id', me.id)
      return error ? fail() : json({ ok: true })
    }

    // Lounge bio and portrait (what other guests see in Find friends).
    case 'profile': {
      const patch = {}
      if (b.bio !== undefined) patch.lounge_bio = clean(b.bio, 200)
      if (b.portrait !== undefined) {
        if (b.portrait === null) patch.lounge_portrait = null
        else if (!String(b.portrait).startsWith(`portraits/${me.id}/`) || !(await exists(b.portrait))) return json({ error: 'Bad request.' }, 400)
        else {
          if (!b.attest) return json({ error: 'Tick the house rules box first.' }, 400)
          patch.lounge_portrait = b.portrait
        }
      }
      const { error } = await sb.from('collab_applications').update(patch).eq('id', me.id)
      return error ? fail() : json({ ok: true })
    }

    // Signed upload URL for a portrait or a lounge photo. Files land in this guest's own folder.
    case 'upload': {
      if (me.lounge_muted) return muted()
      if (!['portrait', 'post'].includes(b.kind) || !okImage(b)) return json({ error: 'Photos need to be JPG, PNG or WebP and under 15 MB.' }, 400)
      const up = await signedUpload(`${b.kind === 'portrait' ? 'portraits' : 'posts'}/${me.id}`, b.type)
      return up ? json(up) : fail('Uploads are having a moment. Try again in a minute.')
    }

    case 'post': {
      if (me.lounge_muted) return muted()
      const body = clean(b.body, 1000)
      if (!body) return json({ error: 'Say something first.' }, 400)
      const row = { guest_id: me.id, body, looking_for: Boolean(b.looking_for) }
      if (b.photo_op) {
        if (!PHOTO_OPS.includes(b.photo_op)) return json({ error: 'Bad request.' }, 400)
        row.photo_op = b.photo_op
      }
      if (b.photo) {
        if (!String(b.photo).startsWith(`posts/${me.id}/`) || !(await exists(b.photo))) return json({ error: 'That photo didn’t upload. Try again.' }, 400)
        if (!b.attest) return json({ error: 'Tick the house rules box first.' }, 400)
        row.photo_path = b.photo
        row.attested = { at: now, text: 'Photorealistic AI character, clearly 18+, mine or used with rights, no real person’s face, not Kate.' }
      }
      const { data, error } = await sb.from('lounge_posts').insert(row).select('id').single()
      return error ? fail() : json({ ok: true, id: data.id })
    }

    case 'delete_post': {
      if (!UUID.test(String(b.id || ''))) return json({ error: 'Bad request.' }, 400)
      const { data: post } = await sb.from('lounge_posts').select('photo_path').eq('id', b.id).eq('guest_id', me.id).maybeSingle()
      if (!post) return json({ error: 'Not yours to delete.' }, 403)
      const { error } = await sb.from('lounge_posts').delete().eq('id', b.id).eq('guest_id', me.id)
      if (error) return fail()
      if (post.photo_path) await sb.storage.from(LOUNGE_BUCKET).remove([post.photo_path])
      return json({ ok: true })
    }

    case 'reply': {
      if (me.lounge_muted) return muted()
      const body = clean(b.body, 600)
      if (!body || !UUID.test(String(b.post_id || ''))) return json({ error: 'Say something first.' }, 400)
      const { data: post } = await sb.from('lounge_posts').select('id').eq('id', b.post_id).is('hidden_at', null).maybeSingle()
      if (!post) return json({ error: 'That post has gone.' }, 404)
      const { error } = await sb.from('lounge_replies').insert({ post_id: b.post_id, guest_id: me.id, body })
      return error ? fail() : json({ ok: true })
    }

    case 'delete_reply': {
      if (!UUID.test(String(b.id || ''))) return json({ error: 'Bad request.' }, 400)
      const { error, count } = await sb.from('lounge_replies').delete({ count: 'exact' }).eq('id', b.id).eq('guest_id', me.id)
      return error ? fail() : count ? json({ ok: true }) : json({ error: 'Not yours to delete.' }, 403)
    }

    // Flag a post or reply for Allie. It stays up until she decides.
    case 'report': {
      const target = b.post_id ? { post_id: b.post_id } : { reply_id: b.reply_id }
      if (!UUID.test(String(b.post_id || b.reply_id || ''))) return json({ error: 'Bad request.' }, 400)
      const { error } = await sb.from('lounge_reports').upsert(
        { ...target, guest_id: me.id, reason: clean(b.reason, 300) },
        { onConflict: b.post_id ? 'post_id,guest_id' : 'reply_id,guest_id', ignoreDuplicates: true },
      )
      return error ? fail() : json({ ok: true })
    }

    // "Shoot with me?" Ask another guest to pair up for a photo op.
    case 'pair': {
      if (me.lounge_muted) return muted()
      if (!PHOTO_OPS.includes(b.photo_op)) return json({ error: 'Pick a photo op.' }, 400)
      if (b.to === me.id || !(await isGuest(b.to))) return json({ error: 'That guest isn’t in the lounge.' }, 400)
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
