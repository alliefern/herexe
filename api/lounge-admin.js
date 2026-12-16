// Backstage for After Hours: 2027 (herexe.com/collab/backstage and the door list).
// Needs `Authorization: Bearer <COLLAB_ADMIN_KEY>`, same as /api/collab-review.
//
// GET  /api/lounge-admin                 -> guests (with their cards), proofs (with every guest's answer + history), pairs
// POST /api/lounge-admin { action, ... } -> photo_ops | mint_link | revoke_link | remove_guest | mute | clear_card
//                                           | upload | proof_create | proof_version | proof_people | proof_archive
import { json, siteUrl } from './_lib/clients.js'
import { sendProofEmail } from './_lib/email.js'
import { db, EVENT, UUID, configured, isAdmin } from './_lib/collab.js'
import {
  PHOTO_OPS, LOUNGE_BUCKET, refsOf, clean, exists, hashKey, newKey, okImage, readJson, signedUpload, signedViews,
} from './_lib/lounge.js'

export async function GET(request) {
  if (!configured()) return json({ preview: true })
  if (!isAdmin(request)) return json({ error: 'Wrong key.' }, 401)
  const sb = db()

  const [guestsQ, proofsQ, peopleQ, logQ, pairsQ] = await Promise.all([
    sb.from('collab_applications')
      .select('id, character_name, character_ig, applicant_name, email, photo_ops, guest_rsvp, guest_rsvp_at, lounge_key_at, lounge_seen_at, lounge_bio, lounge_portrait, lounge_outfit, lounge_open_to, lounge_shots, lounge_refs, lounge_look, lounge_outfit_desc, lounge_muted, comfort, reel_opt_in')
      .eq('event', EVENT).eq('status', 'approved').order('character_name'),
    sb.from('lounge_proofs').select('*').eq('event', EVENT).order('updated_at', { ascending: false }),
    sb.from('lounge_proof_guests').select('*'),
    sb.from('lounge_proof_log').select('*').order('created_at', { ascending: false }).limit(500),
    sb.from('lounge_pairs').select('*').order('updated_at', { ascending: false }),
  ])
  const bad = [guestsQ, proofsQ, peopleQ, logQ, pairsQ].find((q) => q.error)
  if (bad) return json({ error: 'Couldn’t load backstage. Has 003_lounge.sql been run?' }, 502)

  const urls = await signedViews([
    ...guestsQ.data.map((g) => g.lounge_portrait),
    ...guestsQ.data.map((g) => g.lounge_outfit),
    ...guestsQ.data.flatMap((g) => Object.values(g.lounge_shots || {})),
    ...guestsQ.data.flatMap((g) => [...refsOf(g).face, ...refsOf(g).body]),
    ...proofsQ.data.map((p) => p.image_path),
  ])

  return json({
    guests: guestsQ.data.map(({ lounge_portrait, lounge_outfit, lounge_open_to, lounge_shots, lounge_refs, ...g }) => ({
      ...g, portrait: urls[lounge_portrait] || null, outfit: urls[lounge_outfit] || null, open_to: lounge_open_to || [], has_link: Boolean(g.lounge_key_at),
      shots: Object.fromEntries(Object.entries(lounge_shots || {}).map(([k, v]) => [k, urls[v] || null])),
      refs: { face: refsOf({ lounge_refs }).face.map((p) => urls[p]).filter(Boolean), body: refsOf({ lounge_refs }).body.map((p) => urls[p]).filter(Boolean) },
    })),
    proofs: proofsQ.data.map(({ image_path, ...p }) => ({
      ...p,
      image: urls[image_path] || null,
      people: peopleQ.data.filter((x) => x.proof_id === p.id),
      log: logQ.data.filter((x) => x.proof_id === p.id),
    })),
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
      return json({ ok: true, id: proof.id, emailed: await notify(proof.id, guestIds) })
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
      const { data: again } = await sb.from('lounge_proof_guests').select('guest_id').eq('proof_id', id).eq('status', 'awaiting')
      return json({ ok: true, emailed: await notify(id, (again || []).map((x) => x.guest_id), true) })
    }

    // Change who's tagged in a photo. New people start at "awaiting"; existing answers stay.
    case 'proof_people': {
      if (!UUID.test(id) || !(await approvedGuests(guestIds))) return bad()
      const { data: before } = await sb.from('lounge_proof_guests').select('guest_id').eq('proof_id', id)
      const had = new Set((before || []).map((x) => x.guest_id))
      const { error: e1 } = await sb.from('lounge_proof_guests').delete().eq('proof_id', id).not('guest_id', 'in', `(${guestIds.join(',')})`)
      const { error: e2 } = await sb.from('lounge_proof_guests').upsert(guestIds.map((g) => ({ proof_id: id, guest_id: g })), { onConflict: 'proof_id,guest_id', ignoreDuplicates: true })
      if (e1 || e2) return fail()
      return json({ ok: true, emailed: await notify(id, guestIds.filter((g) => !had.has(g))) })
    }

    case 'proof_archive': {
      if (!UUID.test(id)) return bad()
      const { error } = await sb.from('lounge_proofs').update({ archived_at: b.archived ? now : null }).eq('id', id)
      return error ? fail() : json({ ok: true })
    }

    // Take something off a guest's card: their character photo, outfit photo, or line. field 'shot:<op>' = a photo-op shot.
    // field 'refs' = all their prompt reference photos, 'look' = their prompt description and outfit words.
    case 'clear_card': {
      if (b.field === 'refs' || b.field === 'look') {
        if (!UUID.test(id)) return bad()
        const { data: g } = await sb.from('collab_applications').select('lounge_refs').eq('id', id).maybeSingle()
        if (!g) return json({ error: 'That guest has gone.' }, 404)
        const patch = b.field === 'refs' ? { lounge_refs: { face: [], body: [] } } : { lounge_look: '', lounge_outfit_desc: '' }
        const { error } = await sb.from('collab_applications').update(patch).eq('id', id)
        if (error) return fail()
        if (b.field === 'refs') {
          const paths = [...refsOf(g).face, ...refsOf(g).body]
          if (paths.length) await sb.storage.from(LOUNGE_BUCKET).remove(paths)
        }
        return json({ ok: true })
      }
      if (String(b.field || '').startsWith('shot:')) {
        const op = b.field.slice(5)
        if (!UUID.test(id)) return bad()
        const { data: g } = await sb.from('collab_applications').select('lounge_shots').eq('id', id).maybeSingle()
        const shots = { ...(g?.lounge_shots || {}) }
        if (!shots[op]) return json({ ok: true })
        const path = shots[op]
        delete shots[op]
        const { error } = await sb.from('collab_applications').update({ lounge_shots: shots }).eq('id', id)
        if (error) return fail()
        await sb.storage.from(LOUNGE_BUCKET).remove([path])
        return json({ ok: true })
      }
      const col = { portrait: 'lounge_portrait', outfit: 'lounge_outfit', bio: 'lounge_bio' }[b.field]
      if (!UUID.test(id) || !col) return bad()
      const { data: g } = await sb.from('collab_applications').select(col).eq('id', id).maybeSingle()
      if (!g) return json({ error: 'That guest has gone.' }, 404)
      const { error } = await sb.from('collab_applications').update({ [col]: b.field === 'bio' ? '' : null }).eq('id', id)
      if (error) return fail()
      if (b.field !== 'bio' && g[col]) await sb.storage.from(LOUNGE_BUCKET).remove([g[col]])
      return json({ ok: true })
    }

    default:
      return bad()
  }
}
