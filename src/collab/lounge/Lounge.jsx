import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './lounge.css'
import { EVENT, KIT, TIMELINE, PHOTO_OPS, OP_NAME, LOUNGE_RULES } from '../content'
import { loungeClient, takeKeyFromLink, forgetKey, forceDemo, ago, initials } from './api'

const TABS = [
  ['invite', 'Your invitation'],
  ['approve', 'For your approval'],
  ['friends', 'Find friends'],
  ['lounge', 'The lounge'],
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
  // Keep the room fresh while the tab is open.
  useEffect(() => {
    if (state !== 'ok') return
    const t = setInterval(() => { if (!document.hidden) load() }, 45000)
    return () => clearInterval(t)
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
      <main className="lx-shell" key={tab}>
        {tab === 'invite' && <Invitation {...ctx} />}
        {tab === 'approve' && <Approvals {...ctx} />}
        {tab === 'friends' && <Friends {...ctx} />}
        {tab === 'lounge' && <Room {...ctx} />}
      </main>
      <footer className="lx-foot">
        Kate Francis is an AI character made by her.exe. Every photo from {EVENT.name} is AI-generated and labelled as AI.
        This lounge is private to confirmed guests.
      </footer>
      <p className={'lx-toast' + (toast ? ' on' : '')} role="status" aria-live="polite">{toast}</p>
    </div>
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
        <p className="cx-fine">Want to share a shot with someone? Find them in <b>Find friends</b> and ask.</p>
      </section>

      <Profile me={me} act={act} client={client} say={say} />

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

function Profile({ me, act, client, say }) {
  const [bio, setBio] = useState(me.lounge_bio || '')
  const [file, setFile] = useState(null)
  const [attest, setAttest] = useState(false)
  const [busy, setBusy] = useState(false)
  const pick = useRef()

  async function savePortrait() {
    setBusy(true)
    try {
      const path = await client.upload('portrait', file)
      if (await act('profile', { portrait: path, attest }, 'Looking good.')) { setFile(null); setAttest(false) }
    } catch (e) { say(e.message) }
    setBusy(false)
  }

  return (
    <section>
      <h2 className="lx-h2">Your lounge card</h2>
      <p className="lx-lede sm">This is what other guests see in Find friends. Nothing from your application is shared: no refs, no emails.</p>
      <div className="lx-card-edit">
        <button className="lx-portrait" onClick={() => pick.current.click()} aria-label="Change your lounge portrait">
          {file ? <img src={URL.createObjectURL(file)} alt="" /> : me.portrait ? <img src={me.portrait} alt="" /> : <span>{initials(me.character_name)}</span>}
          <small>{me.portrait || file ? 'Change' : 'Add a portrait'}</small>
        </button>
        <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setFile(e.target.files[0] || null)} />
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
            <span>This is my photorealistic AI character (or one I have the rights to), she’s clearly 18+, and it isn’t a real person’s face.</span>
          </label>
          <div className="cx-actions">
            <button className="cx-btn sm" disabled={!attest || busy} onClick={savePortrait}>{busy ? 'Uploading…' : 'Use this portrait'}</button>
            <button className="cx-btn sm ghost" onClick={() => setFile(null)}>Cancel</button>
          </div>
        </div>
      )}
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
// Find friends
// ─────────────────────────────────────────────────────────────
function Friends({ data, byId, act, go }) {
  const me = data.me
  const others = data.guests.filter((g) => g.id !== me.id)
  const incoming = data.pairs.filter((p) => p.to_guest === me.id && p.status === 'pending')
  const settled = data.pairs.filter((p) => p.status === 'accepted')
  const sent = data.pairs.filter((p) => p.from_guest === me.id && p.status === 'pending')

  return (
    <>
      <section>
        <p className="cx-eyebrow">Find friends</p>
        <h1 className="lx-h1">Who’s on the list.</h1>
        <p className="lx-lede">
          Everyone here is confirmed. Ask someone to shoot with you and, if they say yes, it goes straight on Allie’s shot
          list. She’ll do her best to put you in the same frame.
        </p>
      </section>

      {incoming.length > 0 && (
        <section className="lx-asks">
          <h2 className="lx-h2">Asking for you</h2>
          {incoming.map((p) => (
            <div key={p.id} className="lx-ask">
              <Face g={byId[p.from_guest]} size={44} />
              <div className="lx-grow">
                <p><b>{byId[p.from_guest]?.character_name}</b> wants you for <b>{OP_NAME[p.photo_op]}</b>.</p>
                {p.note && <p className="lx-quote">“{p.note}”</p>}
              </div>
              <div className="cx-actions">
                <button className="cx-btn sm" onClick={() => act('pair_answer', { id: p.id, answer: 'accepted' }, 'It’s a date. Allie’s been told.')}>Yes, let’s</button>
                <button className="cx-btn sm ghost" onClick={() => act('pair_answer', { id: p.id, answer: 'declined' }, 'Declined, politely.')}>Not this time</button>
              </div>
            </div>
          ))}
        </section>
      )}

      {settled.length > 0 && (
        <section>
          <h2 className="lx-h2">Your shots together</h2>
          <ul className="lx-settled">
            {settled.map((p) => {
              const other = byId[p.from_guest === me.id ? p.to_guest : p.from_guest]
              return <li key={p.id}><Face g={other} size={30} /> {other?.character_name} · {OP_NAME[p.photo_op]}</li>
            })}
          </ul>
        </section>
      )}

      <div className="lx-guests">
        {others.map((g) => <GuestCard key={g.id} g={g} me={me} pairs={data.pairs} act={act} />)}
        {!others.length && <p className="lx-lede sm">You’re the first one here. Fashionably early. The others arrive as Allie sends their links.</p>}
      </div>

      {sent.length > 0 && (
        <section>
          <h2 className="lx-h2">You asked</h2>
          <ul className="lx-settled">
            {sent.map((p) => (
              <li key={p.id}>
                <Face g={byId[p.to_guest]} size={30} /> {byId[p.to_guest]?.character_name} · {OP_NAME[p.photo_op]} · waiting
                <button className="lx-link" onClick={() => act('pair_answer', { id: p.id, answer: 'cancelled' }, 'Request withdrawn.')}>Withdraw</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="cx-fine">Prefer to just chat? Say hi in <button className="lx-link" onClick={() => go('lounge')}>the lounge</button>.</p>
    </>
  )
}

function GuestCard({ g, me, pairs, act }) {
  const shared = g.photo_ops.filter((o) => me.photo_ops.includes(o))
  const [open, setOpen] = useState(false)
  const [op, setOp] = useState(shared[0] || me.photo_ops[0] || 'photo_booth')
  const [note, setNote] = useState('')
  const asked = pairs.find((p) => p.from_guest === me.id && p.to_guest === g.id && p.photo_op === op && p.status === 'pending')

  return (
    <article className="lx-guest">
      <Face g={g} size={64} />
      <h3 className="lx-h3">{g.character_name}</h3>
      <a className="lx-ig" href={`https://instagram.com/${g.character_ig}`} target="_blank" rel="noreferrer">@{g.character_ig}</a>
      {g.lounge_bio && <p className="lx-bio">{g.lounge_bio}</p>}
      <ul className="lx-tags">
        {g.photo_ops.map((o) => <li key={o} className={shared.includes(o) ? 'match' : ''}>{OP_NAME[o]}</li>)}
      </ul>
      {g.guest_rsvp === 'not_attending' ? (
        <p className="cx-fine">Can’t make it this year.</p>
      ) : me.muted ? null : open ? (
        <div className="lx-pair">
          <label className="cx-label" htmlFor={'op' + g.id}>Shoot together at</label>
          <select id={'op' + g.id} className="lx-select" value={op} onChange={(e) => setOp(e.target.value)}>
            {PHOTO_OPS.map(([k, n]) => <option key={k} value={k}>{n}{shared.includes(k) ? ' (you’re both booked)' : ''}</option>)}
          </select>
          <textarea className="cx-input" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Say something charming (optional)" />
          <div className="cx-actions">
            <button className="cx-btn sm" disabled={!!asked} onClick={async () => { if (await act('pair', { to: g.id, photo_op: op, note }, 'Asked. Fingers crossed.')) setOpen(false) }}>
              {asked ? 'Already asked' : 'Send'}
            </button>
            <button className="cx-btn sm ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button className="cx-btn sm ghost" onClick={() => setOpen(true)}>Shoot with me?</button>
      )}
    </article>
  )
}

// ─────────────────────────────────────────────────────────────
// The lounge (forum)
// ─────────────────────────────────────────────────────────────
function Room({ data, byId, act, client, say }) {
  const me = data.me
  return (
    <>
      <section>
        <p className="cx-eyebrow">The lounge</p>
        <h1 className="lx-h1">Drinks are on Kate.</h1>
        <p className="lx-lede">Say hello, show off the outfit, find your booth buddy. Only confirmed guests can see in here.</p>
        <details className="lx-rules">
          <summary>House rules</summary>
          <ul className="cx-rules">{LOUNGE_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        </details>
      </section>
      {me.muted
        ? <p className="lx-note">Posting is paused on your account. You can still read and approve your photos.</p>
        : <Composer act={act} client={client} say={say} />}
      <div className="lx-feed">
        {data.posts.map((p) => <Post key={p.id} p={p} me={me} byId={byId} act={act} />)}
        {!data.posts.length && <p className="lx-lede sm">Quiet in here. Be the one who starts the party.</p>}
      </div>
    </>
  )
}

function Composer({ act, client, say }) {
  const [body, setBody] = useState('')
  const [op, setOp] = useState('')
  const [looking, setLooking] = useState(false)
  const [file, setFile] = useState(null)
  const [attest, setAttest] = useState(false)
  const [busy, setBusy] = useState(false)
  const pick = useRef()

  async function send(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const photo = file ? await client.upload('post', file) : undefined
      if (await act('post', { body, photo_op: op || undefined, looking_for: looking, photo, attest }, 'Posted.')) {
        setBody(''); setOp(''); setLooking(false); setFile(null); setAttest(false)
      }
    } catch (err) { say(err.message) }
    setBusy(false)
  }

  return (
    <form className="lx-compose" onSubmit={send}>
      <label className="cx-label" htmlFor="say">Say something to the room</label>
      <textarea id="say" className="cx-input" rows={3} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)}
        placeholder="Outfit reveal? Looking for a photo booth partner? Just here for the canapés?" />
      {file && (
        <div className="lx-attach">
          <img src={URL.createObjectURL(file)} alt="Your photo, not posted yet" />
          <label className="cx-check">
            <input type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} />
            <span>Photorealistic AI character, clearly 18+, mine or used with rights, not a real person’s face, and not Kate.</span>
          </label>
          <button type="button" className="lx-link" onClick={() => { setFile(null); setAttest(false) }}>Remove photo</button>
        </div>
      )}
      <div className="lx-compose-row">
        <button type="button" className="cx-btn sm ghost" onClick={() => pick.current.click()}>{file ? 'Swap photo' : 'Add a photo'}</button>
        <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setFile(e.target.files[0] || null)} />
        <select className="lx-select" value={op} onChange={(e) => setOp(e.target.value)} aria-label="Tag a photo op">
          <option value="">No photo op</option>
          {PHOTO_OPS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
        <label className="lx-toggle">
          <input type="checkbox" checked={looking} onChange={(e) => setLooking(e.target.checked)} /> Looking for a partner
        </label>
        <button className="cx-btn sm" disabled={busy || !body.trim() || (file && !attest)}>{busy ? 'Posting…' : 'Post'}</button>
      </div>
    </form>
  )
}

function Post({ p, me, byId, act }) {
  const [reply, setReply] = useState('')
  const [reporting, setReporting] = useState(false)
  const author = byId[p.guest_id]
  const mine = p.guest_id === me.id

  return (
    <article className="lx-post">
      <header>
        <Face g={author} size={40} />
        <div className="lx-grow">
          <b>{author?.character_name}</b> <a className="lx-ig" href={`https://instagram.com/${author?.character_ig}`} target="_blank" rel="noreferrer">@{author?.character_ig}</a>
          <small>{ago(p.created_at)}</small>
        </div>
        {mine
          ? <button className="lx-link" onClick={() => act('delete_post', { id: p.id }, 'Deleted.')}>Delete</button>
          : <button className="lx-link" onClick={() => setReporting((r) => !r)}>Report</button>}
      </header>
      {(p.photo_op || p.looking_for) && (
        <p className="lx-post-tags">
          {p.photo_op && <span>{OP_NAME[p.photo_op]}</span>}
          {p.looking_for && <span className="hot">Looking for a partner</span>}
        </p>
      )}
      <p className="lx-body">{p.body}</p>
      {p.photo && <img className="lx-post-img" src={p.photo} alt={`Photo from ${author?.character_name}`} loading="lazy" />}
      {reporting && (
        <div className="lx-confirm">
          <p>Flag this for Allie? It stays up until she’s had a look. Nobody sees who reported it.</p>
          <div className="cx-actions">
            <button className="cx-btn sm" onClick={async () => { if (await act('report', { post_id: p.id }, 'Thanks. Allie will take a look.')) setReporting(false) }}>Report to Allie</button>
            <button className="cx-btn sm ghost" onClick={() => setReporting(false)}>Cancel</button>
          </div>
        </div>
      )}
      {p.replies.length > 0 && (
        <ul className="lx-replies">
          {p.replies.map((r) => (
            <li key={r.id}>
              <Face g={byId[r.guest_id]} size={26} />
              <div className="lx-grow"><b>{byId[r.guest_id]?.character_name}</b> {r.body} <small>{ago(r.created_at)}</small></div>
              {r.guest_id === me.id
                ? <button className="lx-link" onClick={() => act('delete_reply', { id: r.id }, 'Deleted.')}>Delete</button>
                : <button className="lx-link" onClick={() => act('report', { reply_id: r.id }, 'Thanks. Allie will take a look.')}>Report</button>}
            </li>
          ))}
        </ul>
      )}
      {!me.muted && (
        <form className="lx-reply" onSubmit={async (e) => { e.preventDefault(); if (await act('reply', { post_id: p.id, body: reply })) setReply('') }}>
          <input className="lx-reply-in" value={reply} maxLength={600} onChange={(e) => setReply(e.target.value)} placeholder="Reply" aria-label={`Reply to ${author?.character_name}`} />
          <button className="cx-btn sm ghost" disabled={!reply.trim()}>Send</button>
        </form>
      )}
    </article>
  )
}

export function Face({ g, size = 40 }) {
  const style = { width: size, height: size, fontSize: size * 0.36 }
  if (g?.portrait) return <img className="lx-face" src={g.portrait} alt="" style={style} />
  return <span className="lx-face" style={style} aria-hidden="true">{initials(g?.character_name || '?')}</span>
}
