// Backstage for After Hours: 2027 (herexe.com/collab/backstage and the door list).
// Needs `Authorization: Bearer <COLLAB_ADMIN_KEY>`, same as /api/collab-review.
//
// GET  /api/lounge-admin                 -> guests, proofs (with every guest's answer + history), posts, reports, pairs
// POST /api/lounge-admin { action, ... } -> photo_ops | mint_link | revoke_link | remove_guest | mute
//                                           | upload | proof_create | proof_version | proof_people | proof_archive
//                                           | hide_post | hide_reply | resolve_report | delete_post
import { json, siteUrl } from './_lib/clients.js'
import { db, EVENT, UUID, configured, isAdmin } from './_lib/collab.js'
import {
  PHOTO_OPS, LOUNGE_BUCKET, clean, exists, hashKey, newKey, okImage, readJson, signedUpload, signedViews,
} from './_lib/lounge.js'

export async function GET(request) {
  if (!configured()) return json({ preview: true })
  if (!isAdmin(request)) return json({ error: 'Wrong key.' }, 401)
  const sb = db()

  const [guestsQ, proofsQ, peopleQ, logQ, postsQ, repliesQ, reportsQ, pairsQ] = await Promise.all([
    sb.from('collab_applications')
      .select('id, character_name, character_ig, applicant_name, email, photo_ops, guest_rsvp, guest_rsvp_at, lounge_key_at, lounge_seen_at, lounge_bio, lounge_portrait, lounge_muted, comfort, reel_opt_in')
      .eq('event', EVENT).eq('status', 'approved').order('character_name'),
    sb.from('lounge_proofs').select('*').eq('event', EVENT).order('updated_at', { ascending: false }),
    sb.from('lounge_proof_guests').select('*'),
    sb.from('lounge_proof_log').select('*').order('created_at', { ascending: false }).limit(500),
    sb.from('lounge_posts').select('*').eq('event', EVENT).order('created_at', { ascending: false }).limit(300),
    sb.from('lounge_replies').select('*').order('created_at', { ascending: true }),
    sb.from('lounge_reports').select('*').is('resolved_at', null).order('created_at', { ascending: false }),
    sb.from('lounge_pairs').select('*').order('updated_at', { ascending: false }),
  ])
  const bad = [guestsQ, proofsQ, peopleQ, logQ, postsQ, repliesQ, reportsQ, pairsQ].find((q) => q.error)
  if (bad) return json({ error: 'Couldn’t load backstage. Has 003_lounge.sql been run?' }, 502)

  const urls = await signedViews([
    ...guestsQ.data.map((g) => g.lounge_portrait),
    ...proofsQ.data.map((p) => p.image_path),
    ...postsQ.data.map((p) => p.photo_path),
  ])

  return json({
    guests: guestsQ.data.map(({ lounge_portrait, ...g }) => ({ ...g, portrait: urls[lounge_portrait] || null, has_link: Boolean(g.lounge_key_at) })),
    proofs: proofsQ.data.map(({ image_path, ...p }) => ({
      ...p,
      image: urls[image_path] || null,
      people: peopleQ.data.filter((x) => x.proof_id === p.id),
      log: logQ.data.filter((x) => x.proof_id === p.id),
    })),
    posts: postsQ.data.map(({ photo_path, ...p }) => ({
      ...p,
      photo: urls[photo_path] || null,
      replies: repliesQ.data.filter((r) => r.post_id === p.id),
    })),
    reports: reportsQ.data,
    pairs: pairsQ.data,
  })
}

export async function POST(request) {
  if (!configured()) return json({ preview: true })
  if (!isAdmin(request)) return json({ error: 'Wrong key.' }, 401)
  const b = await readJson(request)
  if (!b || typeof b.action !== 'string') return json({ error: 'Bad request.' }, 400)

  const sb = db()
  const now = new Date().toISOString()
  const bad = () => json({ error: 'Bad request.' }, 400)
  const fail = (msg = 'That didn’t save. Refresh and try again.') => json({ error: msg }, 502)
  const id = String(b.id || '')
  const guestIds = Array.isArray(b.guest_ids) ? [...new Set(b.guest_ids.map(String))] : []
  const approvedGuests = async (ids) => {
    if (!ids.length || !ids.every((x) => UUID.test(x))) return false
    const { data } = await sb.from('collab_applications').select('id').in('id', ids).eq('event', EVENT).eq('status', 'approved')
    return (data || []).length === ids.length
  }

  switch (b.action) {
    case 'photo_ops': {
      const ops = Array.isArray(b.ops) ? [...new Set(b.ops)] : null
      if (!UUID.test(id) || !ops || !ops.every((o) => PHOTO_OPS.includes(o))) return bad()
      const { error } = await sb.from('collab_applications').update({ photo_ops: ops }).eq('id', id).eq('status', 'approved')
      return error ? fail() : json({ ok: true })
    }

    // A fresh private lounge link. Replaces (and kills) any earlier link for that guest.
    // The key is shown once, here. Only its hash is stored.
    case 'mint_link': {
      if (!UUID.test(id)) return bad()
      const key = newKey()
      const { data, error } = await sb.from('collab_applications')
        .update({ lounge_key_hash: hashKey(key), lounge_key_at: now })
        .eq('id', id).eq('event', EVENT).eq('status', 'approved').select('id').maybeSingle()
      if (error) return fail()
      if (!data) return json({ error: 'Approve them first. Only approved guests get a lounge link.' }, 400)
      return json({ ok: true, url: `${siteUrl()}/collab/lounge#key=${key}`, issued_at: now })
    }

    // Take someone off the guest list. Kills their lounge link and hides them from other guests.
    case 'remove_guest': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('collab_applications')
        .update({ status: 'rejected', reviewed_at: now, review_note: clean(b.reason, 300) || 'Removed from the guest list', lounge_key_hash: null, lounge_key_at: null })
        .eq('id', id).eq('event', EVENT)
      return error ? fail() : json({ ok: true })
    }

    case 'revoke_link': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('collab_applications').update({ lounge_key_hash: null, lounge_key_at: null }).eq('id', id)
      return error ? fail() : json({ ok: true })
    }

    // Muted guests can still read and approve their photos, but can't post, reply or pair.
    case 'mute': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('collab_applications').update({ lounge_muted: Boolean(b.muted) }).eq('id', id)
      return error ? fail() : json({ ok: true })
    }

    case 'upload': {
      if (!okImage(b, 15 * 1024 * 1024)) return json({ error: 'Photos need to be JPG, PNG or WebP and under 15 MB.' }, 400)
      const up = await signedUpload('proofs', b.type)
      return up ? json(up) : fail('Uploads are having a moment. Try again in a minute.')
    }

    // Send a photo to the guests in it for approval.
    case 'proof_create': {
      if (!PHOTO_OPS.includes(b.photo_op) || !String(b.image_path || '').startsWith('proofs/')) return bad()
      if (!(await exists(b.image_path))) return json({ error: 'That photo didn’t upload. Try again.' }, 400)
      if (!(await approvedGuests(guestIds))) return json({ error: 'Tag at least one approved guest.' }, 400)
      const { data: proof, error } = await sb.from('lounge_proofs')
        .insert({ event: EVENT, photo_op: b.photo_op, title: clean(b.title, 120), caption: clean(b.caption, 2200), image_path: b.image_path })
        .select('id').single()
      if (error) return fail()
      const { error: e2 } = await sb.from('lounge_proof_guests').insert(guestIds.map((g) => ({ proof_id: proof.id, guest_id: g })))
      if (e2) return fail()
      await sb.from('lounge_proof_log').insert({ proof_id: proof.id, action: 'created', version: 1 })
      return json({ ok: true, id: proof.id })
    }

    // A new version after edit requests. Everyone in it has to approve again.
    case 'proof_version': {
      if (!UUID.test(id) || !String(b.image_path || '').startsWith('proofs/')) return bad()
      if (!(await exists(b.image_path))) return json({ error: 'That photo didn’t upload. Try again.' }, 400)
      const { data: old } = await sb.from('lounge_proofs').select('version, image_path').eq('id', id).maybeSingle()
      if (!old) return json({ error: 'That photo has gone.' }, 404)
      const patch = { image_path: b.image_path, version: old.version + 1, updated_at: now }
      if (b.caption !== undefined) patch.caption = clean(b.caption, 2200)
      const { error } = await sb.from('lounge_proofs').update(patch).eq('id', id)
      if (error) return fail()
      await sb.from('lounge_proof_guests').update({ status: 'awaiting', decided_at: null }).eq('proof_id', id).neq('status', 'pulled')
      await sb.from('lounge_proof_log').insert({ proof_id: id, action: 'new_version', note: clean(b.note, 1000), version: old.version + 1 })
      await sb.storage.from(LOUNGE_BUCKET).remove([old.image_path])
      return json({ ok: true })
    }

    // Change who's tagged in a photo. New people start at "awaiting"; existing answers stay.
    case 'proof_people': {
      if (!UUID.test(id) || !(await approvedGuests(guestIds))) return bad()
      const { error: e1 } = await sb.from('lounge_proof_guests').delete().eq('proof_id', id).not('guest_id', 'in', `(${guestIds.join(',')})`)
      const { error: e2 } = await sb.from('lounge_proof_guests').upsert(guestIds.map((g) => ({ proof_id: id, guest_id: g })), { onConflict: 'proof_id,guest_id', ignoreDuplicates: true })
      return e1 || e2 ? fail() : json({ ok: true })
    }

    case 'proof_archive': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('lounge_proofs').update({ archived_at: b.archived ? now : null }).eq('id', id)
      return error ? fail() : json({ ok: true })
    }

    case 'hide_post': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('lounge_posts')
        .update(b.hidden ? { hidden_at: now, hidden_reason: clean(b.reason, 300) } : { hidden_at: null, hidden_reason: '' }).eq('id', id)
      if (!error && b.hidden) await sb.from('lounge_reports').update({ resolved_at: now }).eq('post_id', id).is('resolved_at', null)
      return error ? fail() : json({ ok: true })
    }

    case 'hide_reply': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('lounge_replies').update({ hidden_at: b.hidden ? now : null }).eq('id', id)
      if (!error && b.hidden) await sb.from('lounge_reports').update({ resolved_at: now }).eq('reply_id', id).is('resolved_at', null)
      return error ? fail() : json({ ok: true })
    }

    // Permanently remove a post and its photo (for anything that breaks the house rules).
    case 'delete_post': {
      if (!UUID.test(id)) return bad()
      const { data: post } = await sb.from('lounge_posts').select('photo_path').eq('id', id).maybeSingle()
      const { error } = await sb.from('lounge_posts').delete().eq('id', id)
      if (error) return fail()
      if (post?.photo_path) await sb.storage.from(LOUNGE_BUCKET).remove([post.photo_path])
      return json({ ok: true })
    }

    case 'resolve_report': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('lounge_reports').update({ resolved_at: now }).eq('id', id)
      return error ? fail() : json({ ok: true })
    }

    default:
      return bad()
  }
}
