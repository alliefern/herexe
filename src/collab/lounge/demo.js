// Sample data for preview mode (?demo, or before Supabase is connected). Lives in memory only.
// Guest names are made up. Proof images are existing Kate photos standing in for real proofs.
const t = (h) => new Date(Date.now() - h * 3600e3).toISOString()

const GUESTS = [
  { id: 'g1', character_name: 'Sienna Vale', character_ig: 'siennavale.ai', applicant_name: 'Sam', email: 'sam@example.com', lounge_bio: 'Champagne in one hand, my ex’s secrets in the other. Here for the booth.', photo_ops: ['arrivals', 'photo_booth', 'midnight_table'], guest_rsvp: 'attending', lounge_key_at: t(30), lounge_seen_at: t(0.2), lounge_muted: false, reel_opt_in: true, comfort: ['arm-around', 'cheek-kiss'] },
  { id: 'g2', character_name: 'Margaux Noir', character_ig: 'margauxnoir', applicant_name: 'Jess', email: 'jess@example.com', lounge_bio: 'Paris by way of Peckham. I only do the left side of my face.', photo_ops: ['step_repeat', 'midnight_table'], guest_rsvp: 'attending', lounge_key_at: t(29), lounge_seen_at: t(3), lounge_muted: false, reel_opt_in: true, comfort: ['arm-around'] },
  { id: 'g3', character_name: 'Ivy Calder', character_ig: 'ivycalder.ai', applicant_name: 'Priya', email: 'priya@example.com', lounge_bio: 'Liquid silver slip, zero regrets. Will absolutely cry at midnight.', photo_ops: ['arrivals', 'photo_booth', 'morning_after'], guest_rsvp: 'attending', lounge_key_at: t(28), lounge_seen_at: t(1), lounge_muted: false, reel_opt_in: false, comfort: ['hug', 'arm-around'] },
  { id: 'g4', character_name: 'Delphine Rose', character_ig: 'delphinerose', applicant_name: 'Mo', email: 'mo@example.com', lounge_bio: 'Cherry red satin. Looking for a booth buddy who can keep a straight face.', photo_ops: ['photo_booth', 'midnight_table'], guest_rsvp: null, lounge_key_at: t(20), lounge_seen_at: null, lounge_muted: false, reel_opt_in: true, comfort: ['hands-off'] },
  { id: 'g5', character_name: 'Juno Hart', character_ig: 'junohart.ai', applicant_name: 'Alex', email: 'alex@example.com', lounge_bio: 'Tailored tux, terrible jokes.', photo_ops: ['arrivals', 'step_repeat', 'midnight_table'], guest_rsvp: 'attending', lounge_key_at: t(26), lounge_seen_at: t(6), lounge_muted: false, reel_opt_in: true, comfort: ['arm-around', 'hug'] },
  { id: 'g6', character_name: 'Remi Laurent', character_ig: 'remilaurent', applicant_name: 'Chris', email: 'chris@example.com', lounge_bio: '', photo_ops: ['morning_after'], guest_rsvp: 'not_attending', lounge_key_at: null, lounge_seen_at: null, lounge_muted: false, reel_opt_in: false, comfort: ['hands-off'] },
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
  posts: [
    { id: 'm1', guest_id: 'g4', body: 'Who’s doing the photo booth and can keep a straight face for four frames? Because I can’t, and I need a partner in crime. Cherry red satin, if you need to colour coordinate.', photo: null, photo_op: 'photo_booth', looking_for: true, created_at: t(1.2), hidden_at: null,
      replies: [{ id: 'r1', guest_id: 'g3', body: 'Me. I will ruin every single frame. Silver slip, we’ll look like a candy cane in the best way.', created_at: t(1) }] },
    { id: 'm2', guest_id: 'g2', body: 'Outfit check for the step and repeat. Black velvet, too much jewellery, exactly enough attitude.', photo: null, photo_op: 'step_repeat', looking_for: false, created_at: t(5), hidden_at: null,
      replies: [{ id: 'r2', guest_id: 'g5', body: 'The attitude is doing a lot of heavy lifting and I respect it.', created_at: t(4) }, { id: 'r3', guest_id: 'g1', body: 'Obsessed. Stand next to me at midnight so I look expensive.', created_at: t(3.5) }] },
    { id: 'm3', guest_id: 'g5', body: 'Hi, I’m Juno. I own one joke and it’s about canapés. Arrivals buddy, anyone? I’ll hold the car door.', photo: null, photo_op: 'arrivals', looking_for: true, created_at: t(9), hidden_at: null, replies: [] },
  ],
  reports: [{ id: 'x1', post_id: 'm3', reply_id: null, guest_id: 'g3', reason: 'Testing the report button, sorry Juno', created_at: t(2) }],
  pairs: [
    { id: 'pr1', from_guest: 'g4', to_guest: 'g1', photo_op: 'photo_booth', note: 'You, me, four frames of chaos?', status: 'pending', created_at: t(0.8), updated_at: t(0.8) },
    { id: 'pr2', from_guest: 'g1', to_guest: 'g3', photo_op: 'arrivals', note: 'Arrive together, leave separately, tell nobody.', status: 'accepted', created_at: t(12), updated_at: t(8) },
    { id: 'pr3', from_guest: 'g5', to_guest: 'g2', photo_op: 'step_repeat', note: '', status: 'pending', created_at: t(6), updated_at: t(6) },
  ],
}
const ME = 'g1'
let n = 100
const id = (p) => p + ++n
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 120))
const inRoom = () => new Set(store.guests.filter((g) => g.lounge_key_at).map((g) => g.id))

function loungeView() {
  const me = store.guests.find((g) => g.id === ME)
  const room = inRoom()
  return {
    me: { ...me },
    guests: store.guests.filter((g) => room.has(g.id)).map(({ email, applicant_name, lounge_key_at, lounge_seen_at, comfort, ...g }) => g),
    posts: store.posts.filter((p) => !p.hidden_at).map((p) => ({ ...p, replies: p.replies.filter((r) => !r.hidden_at) })),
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
      if (action === 'profile') { if (b.bio !== undefined) me().lounge_bio = b.bio; if (b.portrait !== undefined) me().portrait = b.portrait }
      if (action === 'post') store.posts.unshift({ id: id('m'), guest_id: ME, body: b.body, photo: b.photo || null, photo_op: b.photo_op || null, looking_for: !!b.looking_for, created_at: now(), replies: [] })
      if (action === 'delete_post') store.posts = store.posts.filter((p) => p.id !== b.id)
      if (action === 'reply') store.posts.find((p) => p.id === b.post_id).replies.push({ id: id('r'), guest_id: ME, body: b.body, created_at: now() })
      if (action === 'delete_reply') for (const p of store.posts) p.replies = p.replies.filter((r) => r.id !== b.id)
      if (action === 'report') store.reports.unshift({ id: id('x'), post_id: b.post_id || null, reply_id: b.reply_id || null, guest_id: ME, reason: b.reason || '', created_at: now() })
      if (action === 'pair') store.pairs.unshift({ id: id('pr'), from_guest: ME, to_guest: b.to, photo_op: b.photo_op, note: b.note || '', status: 'pending', created_at: now(), updated_at: now() })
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
      guests: store.guests.map((x) => ({ ...x, has_link: !!x.lounge_key_at })),
      proofs: store.proofs, posts: store.posts, reports: store.reports, pairs: store.pairs,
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
      if (action === 'hide_post') { Object.assign(store.posts.find((x) => x.id === b.id), { hidden_at: b.hidden ? now() : null, hidden_reason: b.reason || '' }); if (b.hidden) store.reports = store.reports.filter((r) => r.post_id !== b.id) }
      if (action === 'hide_reply') for (const p of store.posts) for (const r of p.replies) if (r.id === b.id) r.hidden_at = b.hidden ? now() : null
      if (action === 'delete_post') store.posts = store.posts.filter((x) => x.id !== b.id)
      if (action === 'resolve_report') store.reports = store.reports.filter((x) => x.id !== b.id)
      return wait({ ok: true })
    },
  }
}
