// Sample data for preview mode (?demo, or before Supabase is connected). Lives in memory only.
// Guest names are made up. Proof images are existing Kate photos standing in for real proofs.
const t = (h) => new Date(Date.now() - h * 3600e3).toISOString()

// Sample outfit art: a plain gown silhouette, clearly a stand-in (no faces, no real photos).
const gown = (c1, c2) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1716"/><stop offset="1" stop-color="#0c0b0a"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#b)"/><ellipse cx="150" cy="384" rx="110" ry="10" fill="#000" opacity=".5"/>
<path d="M128 70 q22 -12 44 0 l6 70 q-4 18 0 30 q40 120 62 214 h-180 q22 -94 62 -214 q4 -12 0 -30z" fill="url(#g)"/>
<path d="M134 168 q16 8 32 0" stroke="#f6f1e8" stroke-opacity=".35" stroke-width="2" fill="none"/></svg>`)

// Sample reference art: a plain head-and-shoulders silhouette (no faces, clearly a stand-in).
const sil = (c, body) => 'data:image/svg+xml,' + encodeURIComponent(body
  ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><rect width="120" height="160" fill="#1b1716"/><circle cx="60" cy="26" r="13" fill="${c}"/><path d="M44 44 q16 -6 32 0 l6 50 q10 40 14 62 h-72 q4 -22 14 -62z" fill="${c}"/></svg>`
  : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#1b1716"/><ellipse cx="60" cy="50" rx="24" ry="30" fill="${c}"/><path d="M16 120 q8 -34 44 -36 q36 2 44 36z" fill="${c}"/></svg>`)
const refs = (c, face, body) => ({ face: Array.from({ length: face }, (_, i) => ({ path: `demo/${c}/f${i}`, url: sil(c) })), body: Array.from({ length: body }, (_, i) => ({ path: `demo/${c}/b${i}`, url: sil(c, true) })) })

const GUESTS = [
  { id: 'g1', refs: refs('#c9a96a', 2, 1), look: 'Late 20s, long honey-blonde waves, hazel eyes, golden tan, soft freckles, tall and slim', outfit_desc: 'Liquid silver satin column gown, opera gloves, diamond drop earrings',  character_name: 'Sienna Vale', character_ig: 'siennavale.ai', applicant_name: 'Sam', email: 'sam@example.com', lounge_bio: 'Champagne in one hand, my ex’s secrets in the other. Here for the booth.', photo_ops: ['arrivals', 'step_repeat', 'photo_booth', 'morning_after', 'midnight_table'], open_to: ['selfie', 'photo_booth'], outfit: gown('#c9ccd1', '#6f7278'), shots: { arrivals: gown('#c9ccd1', '#6f7278') }, guest_rsvp: 'attending', lounge_key_at: t(30), lounge_seen_at: t(0.2), lounge_muted: false, reel_opt_in: true, comfort: ['arm-around', 'cheek-kiss'] },
  { id: 'g2', refs: refs('#8d6f74', 2, 0), look: 'Early 30s, sleek black bob with a blunt fringe, dark brown eyes, pale skin, red lip, petite', outfit_desc: 'Black velvet off-the-shoulder gown, pearl choker',  character_name: 'Margaux Noir', character_ig: 'margauxnoir', applicant_name: 'Jess', email: 'jess@example.com', lounge_bio: 'Paris by way of Peckham. I only do the left side of my face.', photo_ops: ['step_repeat', 'midnight_table'], open_to: ['selfie'], outfit: gown('#2a2326', '#070606'), guest_rsvp: 'attending', lounge_key_at: t(29), lounge_seen_at: t(3), lounge_muted: false, reel_opt_in: true, comfort: ['arm-around'] },
  { id: 'g3', refs: refs('#b7bcc4', 1, 1), look: 'Mid 20s, platinum pixie cut, grey-blue eyes, deep brown skin, curvy, plus-size', outfit_desc: 'Silver liquid slip dress, faux fur stole',  character_name: 'Ivy Calder', character_ig: 'ivycalder.ai', applicant_name: 'Priya', email: 'priya@example.com', lounge_bio: 'Liquid silver slip, zero regrets. Will absolutely cry at midnight.', photo_ops: ['arrivals', 'photo_booth', 'morning_after'], open_to: ['selfie', 'photo_booth'], outfit: gown('#e7e9ee', '#8d9198'), guest_rsvp: 'attending', lounge_key_at: t(28), lounge_seen_at: t(1), lounge_muted: false, reel_opt_in: false, comfort: ['hug', 'arm-around'] },
  { id: 'g4', character_name: 'Delphine Rose', character_ig: 'delphinerose', applicant_name: 'Mo', email: 'mo@example.com', lounge_bio: 'Cherry red satin. Looking for a booth buddy who can keep a straight face.', photo_ops: ['photo_booth', 'midnight_table'], open_to: ['photo_booth'], outfit: gown('#a3162a', '#3b0a12'), guest_rsvp: null, lounge_key_at: t(20), lounge_seen_at: null, lounge_muted: false, reel_opt_in: true, comfort: ['hands-off'] },
  { id: 'g5', character_name: 'Juno Hart', character_ig: 'junohart.ai', applicant_name: 'Alex', email: 'alex@example.com', lounge_bio: 'Tailored tux, terrible jokes.', photo_ops: ['arrivals', 'step_repeat', 'midnight_table'], open_to: ['selfie', 'photo_booth'], outfit: null, guest_rsvp: 'attending', lounge_key_at: t(26), lounge_seen_at: t(6), lounge_muted: false, reel_opt_in: true, comfort: ['arm-around', 'hug'] },
  { id: 'g6', character_name: 'Remi Laurent', character_ig: 'remilaurent', applicant_name: 'Chris', email: 'chris@example.com', lounge_bio: '', photo_ops: ['morning_after'], open_to: [], outfit: null, guest_rsvp: 'not_attending', lounge_key_at: null, lounge_seen_at: null, lounge_muted: false, reel_opt_in: false, comfort: ['hands-off'] },
]

const store = {
  guests: GUESTS.map((g) => ({ ...g, portrait: null })),
  proofs: [
    { id: 'p1', photo_op: 'midnight_table', title: 'The midnight table', caption: 'Five minutes to twelve and not one of us is sober enough to count down. #AfterHoursHerExe', image: '/prompt-3rd.webp', version: 2, created_at: t(40), updated_at: t(2), archived_at: null,
      people: [{ guest_id: 'g1', status: 'awaiting', note: '' }, { guest_id: 'g2', status: 'approved', note: '', decided_at: t(1) }, { guest_id: 'g5', status: 'approved', note: '', decided_at: t(1.5) }],
      log: [{ action: 'new_version', note: 'Fixed Sienna’s earrings and warmed the light.', version: 2, created_at: t(2) }, { guest_id: 'g1', action: 'edits', note: 'Love it, but my earrings should be silver drops, not hoops.', version: 1, created_at: t(20) }, { action: 'created', version: 1, created_at: t(40) }] },
    { id: 'p2', photo_op: 'arrivals', title: 'Arrival, door one', caption: 'Fashionably late is still on time if you look like this.', image: '/kate.webp', version: 1, created_at: t(10), updated_at: t(10), archived_at: null,
      people: [{ guest_id: 'g1', status: 'approved', note: '', decided_at: t(5) }],
      log: [{ guest_id: 'g1', action: 'approved', note: '', version: 1, created_at: t(5) }, { action: 'created', version: 1, created_at: t(10) }] },
    { id: 'p3', photo_op: 'photo_booth', title: 'Booth, strip one', caption: '', image: '/prompt-1st.webp', version: 1, created_at: t(4), updated_at: t(4), archived_at: null,
      people: [{ guest_id: 'g1', status: 'awaiting', note: '' }, { guest_id: 'g3', status: 'edits', note: 'Can my dress be the silver slip from my outfit ref?', decided_at: t(3) }],
      log: [{ guest_id: 'g3', action: 'edits', note: 'Can my dress be the silver slip from my outfit ref?', version: 1, created_at: t(3) }, { action: 'created', version: 1, created_at: t(4) }] },
  ],
  pairs: [
    { id: 'pr1', from_guest: 'g4', to_guest: 'g1', photo_op: 'photo_booth', note: 'You, me, four frames of chaos?', status: 'pending', done_by: [], created_at: t(0.8), updated_at: t(0.8) },
    { id: 'pr2', from_guest: 'g1', to_guest: 'g3', photo_op: 'selfie', note: 'Silver on silver. We’ll look like a disco ball.', status: 'accepted', done_by: [], created_at: t(12), updated_at: t(8) },
    { id: 'pr4', from_guest: 'g2', to_guest: 'g1', photo_op: 'selfie', note: 'Left side of my face only, obviously.', status: 'accepted', done_by: ['g1'], created_at: t(20), updated_at: t(10) },
    { id: 'pr3', from_guest: 'g5', to_guest: 'g2', photo_op: 'selfie', note: '', status: 'pending', done_by: [], created_at: t(6), updated_at: t(6) },
  ],
}
const ME = 'g1'
let n = 100
const id = (p) => p + ++n
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 120))
const inRoom = () => new Set(store.guests.filter((g) => g.lounge_key_at).map((g) => g.id))
// Same rule as the server: an accepted pair, and they're still opted in to that kind of shot.
const crewOf = (meId) => {
  const ids = new Set(store.pairs.filter((p) => p.status === 'accepted' && (p.from_guest === meId || p.to_guest === meId)).flatMap((p) => {
    const o = store.guests.find((g) => g.id === (p.from_guest === meId ? p.to_guest : p.from_guest))
    return o && (o.open_to || []).includes(p.photo_op) ? [o.id] : []
  }))
  return store.guests.filter((g) => ids.has(g.id)).map((g) => ({ id: g.id, character_name: g.character_name, look: g.look || '', outfit_desc: g.outfit_desc || '',
    face: (g.refs?.face || []).map((r) => r.url), body: (g.refs?.body || []).map((r) => r.url) }))
}

function loungeView() {
  const me = store.guests.find((g) => g.id === ME)
  const room = inRoom()
  return {
    me: { ...me, refs: me.refs || { face: [], body: [] }, look: me.look || '', outfit_desc: me.outfit_desc || '', muted: me.lounge_muted },
    guests: store.guests.filter((g) => room.has(g.id)).map(({ email, applicant_name, lounge_key_at, lounge_seen_at, comfort, refs: _r, look: _l, outfit_desc: _o, ...g }) => g),
    crew: crewOf(ME),
    pairs: store.pairs.filter((p) => p.from_guest === ME || p.to_guest === ME),
    proofs: store.proofs.filter((p) => !p.archived_at && p.people.some((x) => x.guest_id === ME)).map((p) => {
      const mine = p.people.find((x) => x.guest_id === ME)
      return { id: p.id, photo_op: p.photo_op, title: p.title, caption: p.caption, image: p.image, version: p.version, updated_at: p.updated_at,
        my_status: mine.status, my_note: mine.note, decided_at: mine.decided_at,
        with: p.people.filter((x) => x.guest_id !== ME).map((x) => x.guest_id),
        approved_count: p.people.filter((x) => x.status === 'approved').length, people: p.people.length }
    }),
  }
}

export function demoLounge() {
  const now = () => new Date().toISOString()
  const me = () => store.guests.find((g) => g.id === ME)
  return {
    demo: true,
    load: () => wait(loungeView()),
    upload: async (_kind, file) => URL.createObjectURL(file),
    act: async (action, b) => {
      if (action === 'rsvp') me().guest_rsvp = b.answer
      if (action === 'profile') for (const k of ['portrait', 'outfit', 'open_to']) if (b[k] !== undefined) me()[k] = b[k]
      if (action === 'profile' && b.bio !== undefined) me().lounge_bio = b.bio
      if (action === 'profile' && b.look !== undefined) Object.assign(me(), { look: b.look, outfit_desc: b.outfit_desc })
      if (action === 'profile' && b.ref) {
        const r = structuredClone(me().refs || { face: [], body: [] })
        if (b.ref.remove) r[b.ref.kind] = r[b.ref.kind].filter((x) => x.path !== b.ref.remove)
        else r[b.ref.kind].push({ path: b.ref.path, url: b.ref.path })
        me().refs = r
      }
      if (action === 'profile' && b.shot) { const sh = { ...(me().shots || {}) }; if (b.shot.path) sh[b.shot.op] = b.shot.path; else delete sh[b.shot.op]; me().shots = sh }
      if (action === 'pair') {
        store.pairs = store.pairs.filter((p) => !(p.from_guest === ME && p.to_guest === b.to && p.photo_op === b.photo_op))
        store.pairs.unshift({ id: id('pr'), from_guest: ME, to_guest: b.to, photo_op: b.photo_op, note: b.note || '', status: 'pending', done_by: [], created_at: now(), updated_at: now() })
      }
      if (action === 'pair_done') { const p = store.pairs.find((x) => x.id === b.id); p.done_by = b.done ? [...new Set([...p.done_by, ME])] : p.done_by.filter((x) => x !== ME) }
      if (action === 'pair_answer') Object.assign(store.pairs.find((p) => p.id === b.id), { status: b.answer, updated_at: now() })
      if (action === 'proof') {
        const p = store.proofs.find((x) => x.id === b.id)
        Object.assign(p.people.find((x) => x.guest_id === ME), { status: b.decision, note: b.note || '', decided_at: now() })
        p.log.unshift({ guest_id: ME, action: b.decision, note: b.note || '', version: p.version, created_at: now() })
      }
      return wait({ ok: true })
    },
  }
}

export function demoBackstage() {
  const now = () => new Date().toISOString()
  const g = (gid) => store.guests.find((x) => x.id === gid)
  return {
    demo: true,
    load: () => wait({
      guests: store.guests.map((x) => ({ ...x, has_link: !!x.lounge_key_at, lounge_look: x.look || '', lounge_outfit_desc: x.outfit_desc || '',
        refs: { face: (x.refs?.face || []).map((r) => r.url), body: (x.refs?.body || []).map((r) => r.url) } })),
      proofs: store.proofs, pairs: store.pairs,
    }),
    upload: async (file) => URL.createObjectURL(file),
    act: async (action, b) => {
      if (action === 'photo_ops') g(b.id).photo_ops = b.ops
      if (action === 'mint_link') { g(b.id).lounge_key_at = now(); return wait({ ok: true, url: `${location.origin}/collab/lounge?demo#key=sample-link-for-preview-only`, issued_at: now() }) }
      if (action === 'revoke_link') g(b.id).lounge_key_at = null
      if (action === 'remove_guest') store.guests = store.guests.filter((x) => x.id !== b.id)
      if (action === 'mute') g(b.id).lounge_muted = b.muted
      if (action === 'proof_create') store.proofs.unshift({ id: id('p'), photo_op: b.photo_op, title: b.title, caption: b.caption, image: b.image_path, version: 1, created_at: now(), updated_at: now(), archived_at: null, people: b.guest_ids.map((x) => ({ guest_id: x, status: 'awaiting', note: '' })), log: [{ action: 'created', version: 1, created_at: now() }] })
      if (action === 'proof_version') {
        const p = store.proofs.find((x) => x.id === b.id)
        Object.assign(p, { image: b.image_path, version: p.version + 1, updated_at: now() })
        p.people.forEach((x) => { if (x.status !== 'pulled') Object.assign(x, { status: 'awaiting', decided_at: null }) })
        p.log.unshift({ action: 'new_version', note: b.note || '', version: p.version, created_at: now() })
      }
      if (action === 'proof_people') {
        const p = store.proofs.find((x) => x.id === b.id)
        p.people = b.guest_ids.map((x) => p.people.find((y) => y.guest_id === x) || { guest_id: x, status: 'awaiting', note: '' })
      }
      if (action === 'proof_archive') store.proofs.find((x) => x.id === b.id).archived_at = b.archived ? now() : null
      if (action === 'clear_card' && b.field === 'refs') g(b.id).refs = { face: [], body: [] }
      if (action === 'clear_card' && b.field === 'look') Object.assign(g(b.id), { look: '', outfit_desc: '' })
      if (action === 'clear_card' && !['refs', 'look'].includes(b.field)) { if (b.field === 'bio') g(b.id).lounge_bio = ''; else if (b.field.startsWith('shot:')) { const sh = { ...(g(b.id).shots || {}) }; delete sh[b.field.slice(5)]; g(b.id).shots = sh } else g(b.id)[b.field] = null }
      return wait({ ok: true })
    },
  }
}
