import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './lounge.css'
import { EVENT, KIT, TIMELINE, PHOTO_OPS, PAIR_KINDS, OP_NAME, LOUNGE_RULES } from '../content'
import { loungeClient, takeKeyFromLink, forgetKey, forceDemo, ago, initials } from './api'

const TABS = [
  ['invite', 'Your invitation'],
  ['approve', 'For your approval'],
  ['friends', 'Find friends'],
]

export default function Lounge() {
  const [key] = useState(() => takeKeyFromLink())
  const client = useMemo(() => loungeClient(key), [key])
  const [data, setData] = useState(null)
  const [state, setState] = useState(key || client.demo ? 'loading' : 'nokey')
  const [tab, setTab] = useState(() => (TABS.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : 'invite'))
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    try {
      const d = await client.load()
      if (d.preview) return setState('preview')
      setData(d)
      setState('ok')
    } catch (e) {
      if (e.status === 401) { forgetKey(); setState('nokey') } else setState('error')
    }
  }, [client])

  useEffect(() => { if (state === 'loading') load() }, [])
  // Keep everything live while the tab is open: new requests, answers and photos show up on their own,
  // and coming back to the tab refreshes straight away.
  useEffect(() => {
    if (state !== 'ok') return
    const t = setInterval(() => { if (!document.hidden) load() }, 10000)
    const back = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', back)
    window.addEventListener('focus', back)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back) }
  }, [state, load])

  const go = (k) => { setTab(k); history.replaceState(null, '', location.pathname + location.search + '#' + k); window.scrollTo({ top: 0 }) }
  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2600) }
  const act = async (action, body, done) => {
    try {
      await client.act(action, body)
      if (done) say(done)
      await load()
      return true
    } catch (e) {
      say(e.message)
      return false
    }
  }

  if (state === 'nokey' || state === 'preview' || state === 'error') return <Door state={state} />
  if (!data) return <main className="lx-shell"><p className="lx-loading">Checking the list…</p></main>

  const byId = Object.fromEntries(data.guests.map((g) => [g.id, g]))
  byId[data.me.id] = { ...data.me, ...(byId[data.me.id] || {}) }
  const waiting = data.proofs.filter((p) => p.my_status === 'awaiting').length
  const asks = data.pairs.filter((p) => p.to_guest === data.me.id && p.status === 'pending').length
  const ctx = { data, byId, act, client, say, go }

  return (
    <div className="lx">
      {client.demo && <p className="lx-demo">Preview with sample guests. Nothing here is real or saved.</p>}
      <header className="lx-top">
        <a className="lx-brand" href="#invite" onClick={(e) => { e.preventDefault(); go('invite') }}>
          <span className="lx-seal" aria-hidden="true"><img src={EVENT.brand.seal} alt="" /></span>
          <span><b>{EVENT.name}</b><small>The guest lounge</small></span>
        </a>
        <span className="lx-me">
          <Face g={byId[data.me.id]} size={36} />
          <span>{data.me.character_name}</span>
        </span>
      </header>
      <nav className="lx-tabs" aria-label="Lounge sections">
        {TABS.map(([k, label]) => {
          const n = k === 'approve' ? waiting : k === 'friends' ? asks : 0
          return (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
              {label}{n > 0 && <i aria-label={`${n} waiting`}>{n}</i>}
            </button>
          )
        })}
      </nav>
      <div className="lx-body">
        <main className="lx-shell" key={tab}>
          {tab === 'invite' && <Invitation {...ctx} />}
          {tab === 'approve' && <Approvals {...ctx} />}
          {tab === 'friends' && <Friends {...ctx} />}
        </main>
        <ToDo data={data} byId={byId} waiting={waiting} go={go} act={act} />
      </div>
      <footer className="lx-foot">
        Kate Francis is an AI character made by her.exe. Every photo from {EVENT.name} is AI-generated and labelled as AI.
        This lounge is private to confirmed guests.
      </footer>
      <p className={'lx-toast' + (toast ? ' on' : '')} role="status" aria-live="polite">{toast}</p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// The to-do rail: always on screen, on every tab. A sticky right-hand column on wide screens,
// a bar pinned to the bottom of the screen on phones that opens into a sheet.
// The point (Allie, 16 Dec): make it obvious there is nothing pressing.
// ─────────────────────────────────────────────────────────────
function useNow(every = 60000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), every); return () => clearInterval(t) }, [every])
  return now
}

function countdown(now) {
  const left = Date.parse(EVENT.dropAt) - now
  if (left <= 0) return left > -36 * 3600000 ? 'Happy New Year. Time to post.' : 'That’s a wrap. Thank you for coming.'
  const days = Math.floor(left / 86400000)
  if (days >= 2) return `The ball drops in ${days} days`
  const hours = Math.ceil(left / 3600000)
  return hours > 1 ? `The ball drops in ${hours} hours` : `The ball drops in ${Math.max(1, Math.ceil(left / 60000))} minutes`
}

function ToDo({ data, byId, waiting, go, act }) {
  const now = useNow()
  const [open, setOpen] = useState(false)
  const me = data.me
  const atTable = me.photo_ops.includes('midnight_table')
  const other = (p) => byId[p.from_guest === me.id ? p.to_guest : p.from_guest]
  const shots = data.pairs.filter((p) => p.status === 'accepted' && (p.from_guest === me.id || p.to_guest === me.id))
  const asks = data.pairs.filter((p) => p.to_guest === me.id && p.status === 'pending')
  const proofsDone = data.proofs.length > 0 && waiting === 0
  const posted = now >= Date.parse(EVENT.dropAt) + 36 * 3600000
  const ig = EVENT.hostIg
  const jump = (k) => { setOpen(false); go(k) }

  const items = []
  // Requests waiting on this guest: answer right here.
  for (const p of asks) {
    items.push({
      key: 'ask' + p.id, hot: true, tag: 'Your call',
      title: `${other(p)?.character_name} wants a ${p.photo_op === 'selfie' ? 'selfie' : 'photo booth shot'} with you`,
      body: p.note ? `“${p.note}”` : null,
      buttons: [
        ['Yes, let’s', () => act('pair_answer', { id: p.id, answer: 'accepted' }, 'It’s a date. It’s on your list.')],
        ['Not this time', () => act('pair_answer', { id: p.id, answer: 'declined' }, 'Declined, politely.'), 'ghost'],
      ],
    })
  }
  // Every shot both of you said yes to gets its own line, ticked off when you've made it.
  for (const p of shots) {
    const done = (p.done_by || []).includes(me.id)
    items.push({
      key: 'shot' + p.id, done, tag: done ? 'Made it' : OP_NAME[p.photo_op],
      title: `Make your ${p.photo_op === 'selfie' ? 'selfie' : 'photo booth shot'} with ${other(p)?.character_name}`,
      body: done ? 'Saved and ready to post on the night.' : 'Generate it in your outfits and keep it ready to post on the night.',
      buttons: [[done ? 'Not yet, untick' : 'I made it', () => act('pair_done', { id: p.id, done: !done }, done ? 'Back on the list.' : 'Gorgeous. Ticked off.'), done ? 'link' : 'ghost']],
    })
  }
  if (!shots.length && !asks.length) {
    items.push({
      key: 'friends', tag: 'Optional',
      title: 'Find your photo friends',
      body: 'Have a look around Find friends and ask someone for a selfie or a photo booth shot. When you both say yes, it lands on this list.',
      links: [['friends', 'Find friends']],
    })
  }
  items.push({
    key: 'approve', done: proofsDone, hot: waiting > 0,
    tag: waiting > 0 ? `${waiting} waiting` : proofsDone ? 'All answered' : atTable ? 'Nothing yet' : 'If picked',
    title: 'Approve your photos with Kate',
    body: waiting > 0
      ? 'Your group photos with Kate are in. Have a look and give them your yes, or ask for changes.'
      : proofsDone
        ? 'Every photo has your answer. If a new version comes in, we’ll email you.'
        : atTable
          ? 'You’re at Kate’s table. We’ll email you when your group photos are ready on 29 to 30 December. Nothing to do until then.'
          : 'Only for Kate’s table. If your name is pulled on 22 December, we’ll email you when your photos are ready. Nothing to do until then.',
    links: waiting > 0 ? [['approve', 'Review them']] : [],
  })
  items.push({
    key: 'post', done: posted, tag: '31 Dec',
    title: 'Post your New Year’s Eve look',
    body: <>Post at midnight US Eastern if you can (5 AM UK on 1 January), or any time on New Year’s Day. Tag <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer">@{ig}</a>, add {EVENT.hashtag} and label it as AI.</>,
  })
  const left = items.filter((i) => !i.done).length
  const hot = items.filter((i) => i.hot).length

  return (
    <aside className={'lx-todo' + (open ? ' open' : '')} aria-label="Your to-do">
      <button className="lx-todo-bar" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span><b>{countdown(now)}</b><small>{hot ? `${hot} thing${hot > 1 ? 's' : ''} waiting for you` : 'Your to-do · nothing due right now'}</small></span>
        <i aria-hidden="true">{open ? '×' : left}</i>
      </button>
      <div className="lx-todo-in">
        <p className="cx-eyebrow">The countdown is on</p>
        <h2 className="lx-todo-h">{countdown(now)}</h2>
        <p className="lx-todo-when">{EVENT.dropLabel}</p>
        <p className="lx-todo-calm">{hot ? 'Something needs your answer. Everything else can wait.' : 'Nothing is due right now. Here’s the whole job, start to finish.'}</p>
        <h3 className="lx-todo-sub">Your to-do</h3>
        <ol className="lx-todo-list">
          {items.map((it, n) => (
            <li key={it.key} className={(it.done ? 'done' : '') + (it.hot ? ' hot' : '')}>
              <span className="lx-todo-num" aria-hidden="true">{it.done ? '✓' : n + 1}</span>
              <div>
                <p className="lx-todo-t">{it.title} <em>{it.tag}</em></p>
                {it.body && <p className="lx-todo-b">{it.body}</p>}
                {(it.links?.length > 0 || it.buttons?.length > 0) && (
                  <p className="lx-todo-go">
                    {it.links?.map(([k, l]) => <button key={k} className="lx-link" onClick={() => jump(k)}>{l}</button>)}
                    {it.buttons?.map(([l, fn, kind]) => <button key={l} className={kind === 'link' ? 'lx-link' : 'cx-btn xs' + (kind === 'ghost' ? ' ghost' : '')} onClick={fn}>{l}</button>)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="lx-todo-after">
          <h3 className="lx-todo-sub">After the party</h3>
          <p>Every guest gets a roundup photo on New Year’s Day. Bring your best look, because the standouts might get featured in Best Dressed and the New Year superlatives.</p>
        </div>
      </div>
      {open && <div className="lx-todo-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
    </aside>
  )
}

// No key, preview build, or a dead link.
function Door({ state }) {
  return (
    <main className="lx-shell narrow lx-door">
      <span className="lx-seal big" aria-hidden="true"><img src={EVENT.brand.seal} alt="" /></span>
      <p className="cx-eyebrow">{EVENT.name}</p>
      <h1 className="lx-h1">Members of the party only.</h1>
      {state === 'preview' ? (
        <p className="lx-lede">The lounge isn’t connected yet. <a href="?demo">Have a look around the preview</a>.</p>
      ) : state === 'error' ? (
        <p className="lx-lede">The lounge is having a moment. Refresh in a sec.</p>
      ) : (
        <p className="lx-lede">
          This room is for confirmed guests. Your private link is in your acceptance email, so open it from there.
          Link not working? Reply to that email and we’ll send a fresh one.
        </p>
      )}
      <p className="cx-fine">Still want an invitation? <a href="/collab">Request one here</a>{forceDemo() ? '' : ' while the list is open'}.</p>
    </main>
  )
}

// ─────────────────────────────────────────────────────────────
// Your invitation
// ─────────────────────────────────────────────────────────────
function Invitation({ data, act, client, say }) {
  const me = data.me
  const booked = PHOTO_OPS.filter(([k]) => me.photo_ops.includes(k))
  return (
    <>
      <section className="lx-invite">
        <p className="cx-eyebrow">Your invitation</p>
        <p className="lx-script">Kate Francis requests the pleasure of</p>
        <h1 className="lx-h1">{me.character_name}</h1>
        <p className="lx-script">at {EVENT.name}, New Year’s Eve. Black tie, {EVENT.theme}.</p>
        <dl className="lx-status">
          <div><dt>Guest list</dt><dd><span className="lx-pill ok">Confirmed</span></dd></div>
          <div>
            <dt>Your reply</dt>
            <dd>
              {me.guest_rsvp === 'attending' ? <span className="lx-pill ok">Attending</span>
                : me.guest_rsvp === 'not_attending' ? <span className="lx-pill no">Can’t make it</span>
                : <span className="lx-pill wait">Waiting on you</span>}
            </dd>
          </div>
        </dl>
        <div className="cx-actions">
          <button className="cx-btn sm" disabled={me.guest_rsvp === 'attending'} onClick={() => act('rsvp', { answer: 'attending' }, 'See you on the carpet.')}>I’ll be there</button>
          <button className="cx-btn sm ghost" disabled={me.guest_rsvp === 'not_attending'} onClick={() => act('rsvp', { answer: 'not_attending' }, 'Noted. We’ll miss you.')}>Can’t make it</button>
        </div>
        {me.guest_rsvp === 'not_attending' && (
          <p className="cx-fine">Changed your mind? Hit “I’ll be there” any time before 23 December and you’re back in.</p>
        )}
      </section>

      <section>
        <h2 className="lx-h2">Your photo ops</h2>
        {booked.length ? (
          <ul className="lx-ops">
            {booked.map(([k, name, blurb]) => (
              <li key={k}><span className="lx-op-name">{name}</span><span>{blurb}</span></li>
            ))}
          </ul>
        ) : (
          <p className="lx-lede sm">Pick your moments in Find friends, and shoot them your way.</p>
        )}
        <p className="cx-fine">Want a selfie or a photo booth shot with someone? Set up your card and ask them in <b>Find friends</b>.</p>
      </section>

      <section>
        <h2 className="lx-h2">What happens next</h2>
        <ol className="cx-timeline">
          {TIMELINE.slice(1).map(([when, what]) => <li key={when}><span>{when}</span>{what}</li>)}
        </ol>
        <div className="cx-actions">
          <a className="cx-btn sm ghost" href="/collab/kit">Open the guest kit</a>
          {KIT.cameoPackUrl && <a className="cx-btn sm ghost" href={KIT.cameoPackUrl} target="_blank" rel="noreferrer">Kate cameo pack</a>}
        </div>
        <p className="cx-fine">Dress code: {EVENT.dressCode} Make sure @{me.character_ig} is a public account so it can be added as a collaborator.</p>
      </section>
    </>
  )
}

// Their card in Find friends: character photo, outfit photo, a line, and what they're up for.
function CardEditor({ me, act, client, say }) {
  const [bio, setBio] = useState(me.lounge_bio || '')
  const [file, setFile] = useState(null) // { kind: 'portrait' | 'outfit', file }
  const [attest, setAttest] = useState(false)
  const [busy, setBusy] = useState(false)
  const pick = { portrait: useRef(), outfit: useRef() }
  const preview = useMemo(() => (file ? URL.createObjectURL(file.file) : null), [file])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  async function save() {
    setBusy(true)
    try {
      const path = await client.upload(file.kind, file.file)
      if (await act('profile', { [file.kind]: path, attest }, file.kind === 'outfit' ? 'Outfit’s on your card.' : 'Looking good.')) { setFile(null); setAttest(false) }
    } catch (e) { say(e.message) }
    setBusy(false)
  }
  const toggle = (k) => act('profile', { open_to: me.open_to.includes(k) ? me.open_to.filter((x) => x !== k) : [...me.open_to, k] }, me.open_to.includes(k) ? 'Turned off.' : 'You’re on. Guests can ask you now.')

  const slot = (kind, label, url) => (
    <div className="lx-slot">
      <button className="lx-portrait" onClick={() => pick[kind].current.click()} aria-label={`Change your ${label.toLowerCase()}`} disabled={me.muted}>
        {file?.kind === kind ? <img src={preview} alt="" /> : url ? <img src={url} alt="" /> : <span>{kind === 'portrait' ? initials(me.character_name) : 'Gown here'}</span>}
        <small>{url || file?.kind === kind ? 'Change' : 'Add'}</small>
      </button>
      <span className="lx-slot-l">{label}</span>
      <input ref={pick[kind]} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) { setFile({ kind, file: f }); setAttest(false) } }} />
    </div>
  )

  return (
    <section className="lx-mycard">
      <h2 className="lx-h2">Your card</h2>
      <p className="lx-lede sm">This is what other guests see. Nothing from your RSVP is shared: no refs, no emails.</p>
      <div className="lx-card-edit">
        {slot('portrait', 'Character photo', me.portrait)}
        {slot('outfit', 'Your outfit', me.outfit)}
        <div className="lx-grow">
          <label className="cx-label" htmlFor="bio">A line about {me.character_name}</label>
          <textarea id="bio" className="cx-input" rows={2} maxLength={200} value={bio} onChange={(e) => setBio(e.target.value)}
            placeholder="Champagne or chaos? Who’s she hoping to bump into?" />
          <div className="lx-row">
            <span className="cx-fine">{200 - bio.length} left</span>
            <button className="cx-btn sm ghost" disabled={bio === (me.lounge_bio || '')} onClick={() => act('profile', { bio }, 'Saved.')}>Save line</button>
          </div>
        </div>
      </div>
      {file && (
        <div className="lx-attest">
          <label className="cx-check">
            <input type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} />
            <span>This is my photorealistic AI character (or one I have the rights to), she’s clearly 18+, it isn’t a real person’s face, and it isn’t Kate.</span>
          </label>
          <div className="cx-actions">
            <button className="cx-btn sm" disabled={!attest || busy} onClick={save}>{busy ? 'Uploading…' : file.kind === 'outfit' ? 'Use this outfit' : 'Use this photo'}</button>
            <button className="cx-btn sm ghost" onClick={() => setFile(null)}>Cancel</button>
          </div>
        </div>
      )}
      <div className="lx-optins" role="group" aria-label="What you’re up for">
        {PAIR_KINDS.map(([k, , label]) => (
          <label key={k} className={'lx-optin' + (me.open_to.includes(k) ? ' on' : '')}>
            <input type="checkbox" checked={me.open_to.includes(k)} onChange={() => toggle(k)} disabled={me.muted} />
            <span className="lx-switch" aria-hidden="true" />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <details className="lx-rules">
        <summary>House rules for your card</summary>
        <ul className="cx-rules">{LOUNGE_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </details>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────
// For your approval
// ─────────────────────────────────────────────────────────────
const STATUS = {
  awaiting: ['Waiting on you', 'wait'],
  approved: ['You approved', 'ok'],
  edits: ['Edits requested', 'edit'],
  pulled: ['Pulled', 'no'],
}

function Approvals({ data, byId, act }) {
  const order = { awaiting: 0, edits: 1, approved: 2, pulled: 3 }
  const proofs = [...data.proofs].sort((a, b) => order[a.my_status] - order[b.my_status])
  return (
    <>
      <section>
        <p className="cx-eyebrow">For your approval</p>
        <h1 className="lx-h1">Nothing posts without your yes.</h1>
        <p className="lx-lede">
          If you’re at Kate’s table, your group photos with Kate land here. Approve them, ask for changes, or pull them. A photo with more than one
          guest only goes up when everyone in it has said yes. You can pull your approval any time, even after it’s live.
        </p>
        <p className="lx-label-note"><span>AI</span> Every photo is labelled as AI-generated when it posts. Sponsored looks also carry a paid partnership tag.</p>
      </section>
      {!proofs.length && (
        <section className="lx-empty">
          <p className="lx-lede sm">Nothing to approve. If Kate pulls your name for her table on 22 December, your group photos land here on 29 and 30 December.</p>
        </section>
      )}
      <div className="lx-proofs">
        {proofs.map((p) => <Proof key={p.id} p={p} byId={byId} act={act} />)}
      </div>
    </>
  )
}

function Proof({ p, byId, act }) {
  const [mode, setMode] = useState('')
  const [note, setNote] = useState('')
  const [label, tone] = STATUS[p.my_status]
  const others = p.with.map((id) => byId[id]?.character_name || 'A guest')
  const send = async (decision, msg) => { if (await act('proof', { id: p.id, decision, note }, msg)) { setMode(''); setNote('') } }

  return (
    <article className={'lx-proof ' + p.my_status}>
      <a className="lx-proof-img" href={p.image} target="_blank" rel="noreferrer">
        <img src={p.image} alt={`${OP_NAME[p.photo_op]}: ${p.title || 'proof'}`} loading="lazy" />
        <span className="lx-ai">AI</span>
      </a>
      <div className="lx-proof-body">
        <p className="cx-eyebrow">{OP_NAME[p.photo_op]}{p.version > 1 ? ` · Version ${p.version}` : ''}</p>
        <h2 className="lx-h3">{p.title || OP_NAME[p.photo_op]}</h2>
        <p className="lx-meta">
          <span className={'lx-pill ' + tone}>{label}</span>
          {others.length > 0 && <span>With {list(others)}. {p.approved_count} of {p.people} said yes.</span>}
        </p>
        {p.caption && <blockquote className="lx-caption">{p.caption}</blockquote>}
        {p.my_status === 'edits' && p.my_note && <p className="lx-note"><b>You asked:</b> {p.my_note} <em>Allie’s on it.</em></p>}
        {p.my_status === 'pulled' && <p className="lx-note">You pulled this one. It won’t post, and if it was live, it comes down.</p>}

        {mode === 'edits' ? (
          <div>
            <label className="cx-label" htmlFor={'n' + p.id}>What should change?</label>
            <textarea id={'n' + p.id} className="cx-input" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="Be specific: “my earrings should be silver drops”, “warmer skin tone”, “less cleavage”." autoFocus />
            <div className="cx-actions">
              <button className="cx-btn sm" disabled={!note.trim()} onClick={() => send('edits', 'Sent to Allie.')}>Send edit request</button>
              <button className="cx-btn sm ghost" onClick={() => setMode('')}>Cancel</button>
            </div>
          </div>
        ) : mode === 'pull' ? (
          <div className="lx-confirm">
            <p>Pull this photo? It won’t post, and if it’s already up, Allie takes it down. You can tell her why (optional).</p>
            <textarea className="cx-input" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
            <div className="cx-actions">
              <button className="cx-btn sm danger" onClick={() => send('pulled', 'Pulled.')}>Yes, pull it</button>
              <button className="cx-btn sm ghost" onClick={() => setMode('')}>Keep it</button>
            </div>
          </div>
        ) : (
          <div className="cx-actions">
            {p.my_status !== 'approved' && <button className="cx-btn sm" onClick={() => send('approved', 'Approved. Gorgeous.')}>Approve</button>}
            <button className="cx-btn sm ghost" onClick={() => setMode('edits')}>Request edits</button>
            {p.my_status !== 'pulled' && <button className="cx-btn sm ghost" onClick={() => setMode('pull')}>Pull it</button>}
          </div>
        )}
      </div>
    </article>
  )
}

const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1])

// ─────────────────────────────────────────────────────────────
// Find friends: your card, requests, and everyone on the list
// ─────────────────────────────────────────────────────────────
const kindWord = (k) => (k === 'selfie' ? 'a selfie' : 'a photo booth shot')

function Friends({ data, byId, act, client, say }) {
  const me = data.me
  const [openId, setOpenId] = useState(null)
  const others = data.guests.filter((g) => g.id !== me.id)
  const incoming = data.pairs.filter((p) => p.to_guest === me.id && p.status === 'pending')
  const open = openId && byId[openId]

  return (
    <>
      <section>
        <p className="cx-eyebrow">Find friends</p>
        <h1 className="lx-h1">Who’s on the list.</h1>
        <p className="lx-lede">
          Everyone here is confirmed. Tap a guest to see their look, then ask for a selfie or a photo booth shot. When you both say yes,
          it goes on your to-do list so you can make it before the night.
        </p>
      </section>

      <CardEditor me={me} act={act} client={client} say={say} />

      {incoming.length > 0 && (
        <section className="lx-asks">
          <h2 className="lx-h2">Asking for you</h2>
          {incoming.map((p) => (
            <div key={p.id} className="lx-ask">
              <button className="lx-face-btn" onClick={() => setOpenId(p.from_guest)} aria-label={`See ${byId[p.from_guest]?.character_name}’s card`}><Face g={byId[p.from_guest]} size={44} /></button>
              <div className="lx-grow">
                <p><b>{byId[p.from_guest]?.character_name}</b> wants {kindWord(p.photo_op)} with you.</p>
                {p.note && <p className="lx-quote">“{p.note}”</p>}
              </div>
              <div className="cx-actions">
                <button className="cx-btn sm" onClick={() => act('pair_answer', { id: p.id, answer: 'accepted' }, 'It’s a date. It’s on your list.')}>Yes, let’s</button>
                <button className="cx-btn sm ghost" onClick={() => act('pair_answer', { id: p.id, answer: 'declined' }, 'Declined, politely.')}>Not this time</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section>
        <h2 className="lx-h2">The guest list</h2>
        <div className="lx-guests">
          {others.map((g) => <GuestTile key={g.id} g={g} me={me} pairs={data.pairs} onOpen={() => setOpenId(g.id)} />)}
          {!others.length && <p className="lx-lede sm">You’re the first one here. Fashionably early. The others arrive as they RSVP.</p>}
        </div>
      </section>

      {open && <GuestSheet g={open} me={me} pairs={data.pairs} act={act} onClose={() => setOpenId(null)} />}
    </>
  )
}

// Where this guest and me stand for one kind of shot.
function pairState(pairs, me, g, k) {
  const p = pairs.find((x) => x.photo_op === k && ['pending', 'accepted'].includes(x.status)
    && ((x.from_guest === me.id && x.to_guest === g.id) || (x.from_guest === g.id && x.to_guest === me.id)))
  if (!p) return { p: null, state: 'none' }
  if (p.status === 'accepted') return { p, state: 'on' }
  return { p, state: p.from_guest === me.id ? 'asked' : 'asking' }
}

function GuestTile({ g, me, pairs, onOpen }) {
  const on = PAIR_KINDS.filter(([k]) => pairState(pairs, me, g, k).state === 'on')
  return (
    <button className="lx-guest" onClick={onOpen}>
      <span className="lx-guest-pics">
        {g.portrait ? <img src={g.portrait} alt="" /> : <span className="lx-guest-ph">{initials(g.character_name)}</span>}
        {g.outfit && <img className="lx-guest-fit" src={g.outfit} alt="" />}
      </span>
      <span className="lx-h3">{g.character_name}</span>
      <span className="lx-ig">@{g.character_ig}</span>
      <span className="lx-tags">
        {g.guest_rsvp === 'not_attending' ? <i>Can’t make it</i>
          : g.open_to.length ? PAIR_KINDS.filter(([k]) => g.open_to.includes(k)).map(([k, n]) => <i key={k}>{n}</i>)
          : <i className="dim">Just looking</i>}
      </span>
      {on.length > 0 && <span className="lx-together">On your list: {on.map(([, n]) => n.toLowerCase()).join(' + ')}</span>}
    </button>
  )
}

function GuestSheet({ g, me, pairs, act, onClose }) {
  const [kind, setKind] = useState(null)
  const [note, setNote] = useState('')
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    const esc = (e) => { e.preventDefault(); onClose() }
    d.addEventListener('cancel', esc)
    return () => d.removeEventListener('cancel', esc)
  }, [])
  const offers = PAIR_KINDS.filter(([k]) => g.open_to.includes(k))
  const away = g.guest_rsvp === 'not_attending'

  return (
    <dialog ref={ref} className="lx-sheet" onClick={(e) => { if (e.target === ref.current) onClose() }} aria-label={`${g.character_name}’s card`}>
      <div className="lx-sheet-in">
        <button className="lx-sheet-x" onClick={onClose} aria-label="Close">×</button>
        <div className="lx-sheet-pics">
          <figure>{g.portrait ? <img src={g.portrait} alt={`${g.character_name}, character photo`} /> : <span className="lx-guest-ph">{initials(g.character_name)}</span>}<figcaption>The character</figcaption></figure>
          <figure>{g.outfit ? <img src={g.outfit} alt={`${g.character_name}’s outfit`} /> : <span className="lx-guest-ph sm">Outfit coming soon</span>}<figcaption>The outfit</figcaption></figure>
        </div>
        <h2 className="lx-h2">{g.character_name}</h2>
        <a className="lx-ig" href={`https://instagram.com/${g.character_ig}`} target="_blank" rel="noreferrer">@{g.character_ig}</a>
        {g.lounge_bio && <p className="lx-bio">{g.lounge_bio}</p>}

        {away ? <p className="cx-fine">Can’t make it this year.</p>
          : !offers.length ? <p className="cx-fine">{g.character_name} isn’t taking shoot requests yet.</p>
          : (
            <div className="lx-shoot">
              {offers.map(([k, n]) => {
                const { p, state } = pairState(pairs, me, g, k)
                return (
                  <div key={k} className="lx-shoot-row">
                    <span className="lx-shoot-n">{n}</span>
                    {state === 'on' ? <span className="lx-pill ok">On your to-do list</span>
                      : state === 'asked' ? <span className="lx-row"><span className="lx-pill wait">Asked, waiting</span><button className="lx-link" onClick={() => act('pair_answer', { id: p.id, answer: 'cancelled' }, 'Request withdrawn.')}>Withdraw</button></span>
                      : state === 'asking' ? <span className="lx-row">
                          <button className="cx-btn xs" onClick={() => act('pair_answer', { id: p.id, answer: 'accepted' }, 'It’s a date. It’s on your list.')}>They asked you. Yes, let’s</button>
                          <button className="lx-link" onClick={() => act('pair_answer', { id: p.id, answer: 'declined' }, 'Declined, politely.')}>Not this time</button>
                        </span>
                      : me.muted ? null
                      : <button className="cx-btn xs" onClick={() => setKind(k)}>Shoot with me</button>}
                  </div>
                )
              })}
              {kind && (
                <div className="lx-pair">
                  <label className="cx-label" htmlFor="pairnote">Ask {g.character_name} for {kindWord(kind)}</label>
                  <textarea id="pairnote" className="cx-input" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Say something charming (optional)" />
                  <div className="cx-actions">
                    <button className="cx-btn sm" onClick={async () => { if (await act('pair', { to: g.id, photo_op: kind, note }, 'Asked. Fingers crossed.')) { setKind(null); setNote('') } }}>Send</button>
                    <button className="cx-btn sm ghost" onClick={() => setKind(null)}>Cancel</button>
                  </div>
                </div>
              )}
              {!me.open_to.length && <p className="cx-fine">Tip: switch on selfies or photo booth on your own card so people can ask you back.</p>}
            </div>
          )}
      </div>
    </dialog>
  )
}

export function Face({ g, size = 40 }) {
  const style = { width: size, height: size, fontSize: size * 0.36 }
  if (g?.portrait) return <img className="lx-face" src={g.portrait} alt="" style={style} />
  return <span className="lx-face" style={style} aria-hidden="true">{initials(g?.character_name || '?')}</span>
}
