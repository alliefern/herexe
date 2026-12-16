import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EVENT, PHOTO_OPS, OP_NAME, MIDNIGHT_SEATS } from '../content'
import { backstageClient, forceDemo, ago } from './api'
import { Face } from './Lounge'

// Same admin key as the door list (/collab/review), kept for this browser tab only.
const KEY = 'collab-admin-key'
const TABS = [['guests', 'Guests'], ['proofs', 'For approval'], ['room', 'Lounge moderation'], ['shots', 'Shot list']]

export default function Backstage() {
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) || '')
  const [open, setOpen] = useState(forceDemo())
  const client = useMemo(() => backstageClient(key), [key, open])
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)
  const [tab, setTab] = useState(() => (TABS.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : 'guests'))
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const d = await client.load()
      if (d.preview) return setPreview(true)
      if (!client.demo) sessionStorage.setItem(KEY, key)
      setData(d)
      setOpen(true)
    } catch (e) {
      if (e.status === 401) { sessionStorage.removeItem(KEY); setOpen(false); setData(null) }
      setError(e.message)
    }
  }, [client, key])

  useEffect(() => { if (key || forceDemo()) load() }, [])

  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2600) }
  const act = async (action, body, done) => {
    try {
      const r = await client.act(action, body)
      if (done) say(done)
      await load()
      return r
    } catch (e) {
      say(e.message)
      return null
    }
  }
  const go = (k) => { setTab(k); history.replaceState(null, '', location.pathname + location.search + '#' + k) }

  if (preview) {
    return (
      <main className="cx-shell"><section className="cx-card"><h1 className="cx-title">Backstage</h1>
        <p className="cx-lede sm">Supabase isn’t connected yet. <a href="?demo">Open the preview</a> to click around with sample guests.</p>
      </section></main>
    )
  }
  if (!data) {
    return (
      <main className="cx-shell">
        <form className="cx-card" onSubmit={(e) => { e.preventDefault(); load() }}>
          <p className="cx-eyebrow">{EVENT.name}</p>
          <h1 className="cx-title">Backstage</h1>
          <div className="cx-field">
            <label className="cx-label" htmlFor="k">Admin key</label>
            <input id="k" className="cx-input" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="current-password" />
          </div>
          <p className="cx-error" role="alert">{error}</p>
          <div className="cx-nav"><button className="cx-btn">Go backstage</button></div>
        </form>
      </main>
    )
  }

  const byId = Object.fromEntries(data.guests.map((g) => [g.id, g]))
  const needs = data.proofs.filter((p) => !p.archived_at && p.people.some((x) => x.status === 'edits' || x.status === 'pulled')).length
  const flags = data.reports.length
  const ctx = { data, byId, act, client, say }

  return (
    <div className="lx">
      {client.demo && <p className="lx-demo">Preview with sample guests. Nothing here is real or saved.</p>}
      <header className="lx-top">
        <span className="lx-brand">
          <span className="lx-seal" aria-hidden="true"><img src={EVENT.brand.seal} alt="" /></span>
          <span><b>{EVENT.name}</b><small>Backstage</small></span>
        </span>
        <span className="lx-top-links">
          <a href="/collab/review">Door list</a>
          <a href="/collab/lounge?demo" target="_blank" rel="noreferrer">See the guest view</a>
        </span>
      </header>
      <nav className="lx-tabs">
        {TABS.map(([k, label]) => {
          const n = k === 'proofs' ? needs : k === 'room' ? flags : 0
          return <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{label}{n > 0 && <i>{n}</i>}</button>
        })}
      </nav>
      <main className="lx-shell wide" key={tab}>
        {tab === 'guests' && <Guests {...ctx} />}
        {tab === 'proofs' && <Proofs {...ctx} />}
        {tab === 'room' && <Moderation {...ctx} />}
        {tab === 'shots' && <Shots {...ctx} />}
      </main>
      <p className={'lx-toast' + (toast ? ' on' : '')} role="status" aria-live="polite">{toast}</p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Guests: RSVPs, photo ops, lounge links
// ─────────────────────────────────────────────────────────────
function Guests({ data, act, say }) {
  const g = data.guests
  const midnight = g.filter((x) => x.photo_ops.includes('midnight_table')).length
  // Kate's table: fill the empty seats at random from guests who are coming and not already seated.
  async function pickRandom() {
    const open = MIDNIGHT_SEATS - midnight
    if (open <= 0) return say(`Kate’s table is full. Take someone off first.`)
    const pool = g.filter((x) => !x.photo_ops.includes('midnight_table') && x.guest_rsvp !== 'not_attending')
    if (!pool.length) return say('Nobody left to pick.')
    const picks = [...pool].sort(() => Math.random() - 0.5).slice(0, open)
    if (!confirm(`Seat ${picks.map((x) => x.character_name).join(', ')} at Kate’s table?`)) return
    for (const x of picks) await act('photo_ops', { id: x.id, ops: [...x.photo_ops, 'midnight_table'] })
    say(`Seated ${picks.length} at Kate’s table.`)
  }
  const stat = [
    ['Confirmed', g.length],
    ['Attending', g.filter((x) => x.guest_rsvp === 'attending').length],
    ['Can’t make it', g.filter((x) => x.guest_rsvp === 'not_attending').length],
    ['No reply yet', g.filter((x) => !x.guest_rsvp).length],
    ['In the lounge', g.filter((x) => x.has_link).length],
  ]
  return (
    <>
      <div className="lx-stats">
        {stat.map(([k, v]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}
        <div className={midnight > MIDNIGHT_SEATS ? 'over' : ''}><b>{midnight}/{MIDNIGHT_SEATS}</b><span>Kate’s table</span></div>
      </div>
      <div className="cx-actions">
        <button className="cx-btn sm" onClick={pickRandom} disabled={midnight >= MIDNIGHT_SEATS}>
          {midnight >= MIDNIGHT_SEATS ? 'Kate’s table is full' : midnight ? `Fill ${MIDNIGHT_SEATS - midnight === 1 ? 'the last seat' : `the last ${MIDNIGHT_SEATS - midnight} seats`} at random` : `Pick ${MIDNIGHT_SEATS} for Kate’s table at random`}
        </button>
      </div>
      {midnight > MIDNIGHT_SEATS && (
        <p className="lx-note">More than {MIDNIGHT_SEATS} guests are at Kate’s table. Instagram caps a post at {MIDNIGHT_SEATS} collaborators, so split them across two posts or move someone.</p>
      )}
      <p className="cx-fine">Everyone who RSVPs is confirmed straight away and gets their lounge link by email. Remove anyone who breaks the house rules and their lounge link stops working at once.</p>
      <div className="lx-rows">
        {g.map((x) => <GuestRow key={x.id} g={x} act={act} />)}
        {!g.length && <p className="lx-lede sm">No RSVPs yet.</p>}
      </div>
    </>
  )
}

function GuestRow({ g, act }) {
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const toggle = (op) => act('photo_ops', { id: g.id, ops: g.photo_ops.includes(op) ? g.photo_ops.filter((o) => o !== op) : [...g.photo_ops, op] })
  async function mint() {
    if (g.has_link && !confirm(`Send ${g.character_name} a new link? Their old one stops working straight away.`)) return
    const r = await act('mint_link', { id: g.id }, 'New lounge link ready. Copy it now, it’s only shown once.')
    if (r?.url) setLink(r.url)
  }
  const copy = async () => { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  return (
    <article className="lx-row-card">
      <div className="lx-who">
        <Face g={g} size={48} />
        <div>
          <b>{g.character_name}</b> <a className="lx-ig" href={`https://instagram.com/${g.character_ig}`} target="_blank" rel="noreferrer">@{g.character_ig}</a>
          <small>{g.applicant_name} · {g.email}</small>
          <small>Photo comfort: {(g.comfort || []).join(', ').replace(/-/g, ' ') || 'not said'}</small>
        </div>
      </div>
      <div className="lx-cols">
        <div>
          <span className="lx-k">Their reply</span>
          {g.guest_rsvp === 'attending' ? <span className="lx-pill ok">Attending</span>
            : g.guest_rsvp === 'not_attending' ? <span className="lx-pill no">Can’t make it</span>
            : <span className="lx-pill wait">No reply</span>}
        </div>
        <div>
          <span className="lx-k">Lounge</span>
          <span>{g.has_link ? (g.lounge_seen_at ? `Seen ${ago(g.lounge_seen_at)}` : 'Link sent, not opened') : 'No link yet'}</span>
        </div>
      </div>
      <div>
        <span className="lx-k">Photo ops</span>
        <div className="lx-op-toggles">
          {PHOTO_OPS.map(([k, n]) => (
            <button key={k} className={g.photo_ops.includes(k) ? 'on' : ''} aria-pressed={g.photo_ops.includes(k)} onClick={() => toggle(k)}>{n}</button>
          ))}
        </div>
      </div>
      <div className="cx-actions">
        <button className="cx-btn sm" onClick={mint}>{g.has_link ? 'New lounge link' : 'Make lounge link'}</button>
        {g.has_link && <button className="cx-btn sm ghost" onClick={() => confirm(`Lock ${g.character_name} out of the lounge?`) && act('revoke_link', { id: g.id }, 'Link revoked.')}>Revoke link</button>}
        <button className="cx-btn sm ghost" onClick={() => act('mute', { id: g.id, muted: !g.lounge_muted }, g.lounge_muted ? 'Posting back on.' : 'Posting paused.')}>
          {g.lounge_muted ? 'Unpause posting' : 'Pause posting'}
        </button>
        <button className="cx-btn sm ghost lx-danger" onClick={() => confirm(`Remove ${g.character_name} from the guest list? Their lounge link stops working straight away.`) && act('remove_guest', { id: g.id }, `${g.character_name} is off the list.`)}>
          Remove from the list
        </button>
      </div>
      {link && (
        <div className="lx-link-out">
          <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Lounge link" />
          <button className="cx-btn sm" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          <p className="cx-fine">Send this to {g.character_name} if they lost their email. It’s only shown once, and the old link no longer works.</p>
        </div>
      )}
    </article>
  )
}

// ─────────────────────────────────────────────────────────────
// For approval: upload photos, see answers and edit requests
// ─────────────────────────────────────────────────────────────
const overall = (p) => {
  if (p.archived_at) return ['Archived', 'no']
  if (p.people.some((x) => x.status === 'pulled')) return ['Pulled', 'no']
  if (p.people.some((x) => x.status === 'edits')) return ['Edits requested', 'edit']
  if (p.people.every((x) => x.status === 'approved')) return ['Cleared to post', 'ok']
  return [`${p.people.filter((x) => x.status === 'approved').length} of ${p.people.length} approved`, 'wait']
}
const rank = (p) => ({ Pulled: 0, 'Edits requested': 1, 'Cleared to post': 3, Archived: 4 }[overall(p)[0]] ?? 2)

function Proofs({ data, byId, act, client, say }) {
  const [showArchived, setShowArchived] = useState(false)
  const proofs = data.proofs.filter((p) => showArchived || !p.archived_at).sort((a, b) => rank(a) - rank(b))
  return (
    <>
      <NewProof data={data} act={act} client={client} say={say} />
      <div className="lx-row">
        <h2 className="lx-h2">Sent for approval</h2>
        <label className="lx-toggle"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show archived</label>
      </div>
      <p className="cx-fine">Only post photos marked “Cleared to post”. Label every one as AI. If a guest pulls a live photo, take it down.</p>
      <div className="lx-proofs">
        {proofs.map((p) => <AdminProof key={p.id} p={p} byId={byId} guests={data.guests} act={act} client={client} say={say} />)}
        {!proofs.length && <p className="lx-lede sm">Nothing sent yet.</p>}
      </div>
    </>
  )
}

function NewProof({ data, act, client, say }) {
  const [file, setFile] = useState(null)
  const [op, setOp] = useState('midnight_table')
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [who, setWho] = useState([])
  const [busy, setBusy] = useState(false)
  const pick = useRef()
  const booked = data.guests.filter((g) => g.photo_ops.includes(op))
  const rest = data.guests.filter((g) => !g.photo_ops.includes(op))
  const flip = (id) => setWho((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]))

  async function send(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const image_path = await client.upload(file)
      if (await act('proof_create', { image_path, photo_op: op, title, caption, guest_ids: who }, `Sent to ${who.length} guest${who.length > 1 ? 's' : ''} for approval.`)) {
        setFile(null); setTitle(''); setCaption(''); setWho([])
      }
    } catch (err) { say(err.message) }
    setBusy(false)
  }

  return (
    <form className="lx-new" onSubmit={send}>
      <h2 className="lx-h2">Send a photo for approval</h2>
      <div className="lx-new-grid">
        <button type="button" className="lx-drop" onClick={() => pick.current.click()}>
          {file ? <img src={URL.createObjectURL(file)} alt="Photo to send" /> : <span>Choose the photo<small>JPG, PNG or WebP, up to 15 MB</small></span>}
        </button>
        <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setFile(e.target.files[0] || null)} />
        <div>
          <label className="cx-label" htmlFor="op">Photo op</label>
          <select id="op" className="lx-select" value={op} onChange={(e) => { setOp(e.target.value); setWho([]) }}>
            {PHOTO_OPS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <label className="cx-label" htmlFor="title">Title (guests see this)</label>
          <input id="title" className="lx-text" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Midnight, take two" />
          <label className="cx-label" htmlFor="cap">Caption (optional, guests approve this too)</label>
          <textarea id="cap" className="cx-input" rows={3} maxLength={2200} value={caption} onChange={(e) => setCaption(e.target.value)} />
          <span className="cx-label">Who’s in it</span>
          <div className="lx-op-toggles">
            {booked.map((g) => <button type="button" key={g.id} className={who.includes(g.id) ? 'on' : ''} onClick={() => flip(g.id)}>{g.character_name}</button>)}
            {rest.map((g) => <button type="button" key={g.id} className={'dim' + (who.includes(g.id) ? ' on' : '')} onClick={() => flip(g.id)}>{g.character_name}</button>)}
          </div>
          <p className="cx-fine">Faded names aren’t booked for this photo op. Everyone you tick has to approve before it’s cleared.</p>
          {op === 'midnight_table' && who.length > MIDNIGHT_SEATS && <p className="lx-note">That’s more than {MIDNIGHT_SEATS} collaborators for one Instagram post.</p>}
          <div className="cx-actions"><button className="cx-btn sm" disabled={!file || !who.length || busy}>{busy ? 'Sending…' : 'Send for approval'}</button></div>
        </div>
      </div>
    </form>
  )
}

function AdminProof({ p, byId, guests, act, client, say }) {
  const [mode, setMode] = useState('')
  const [file, setFile] = useState(null)
  const [note, setNote] = useState('')
  const [who, setWho] = useState(p.people.map((x) => x.guest_id))
  const [busy, setBusy] = useState(false)
  const pick = useRef()
  const [label, tone] = overall(p)

  async function newVersion() {
    setBusy(true)
    try {
      const image_path = await client.upload(file)
      if (await act('proof_version', { id: p.id, image_path, note }, 'New version sent. Everyone approves again.')) { setMode(''); setFile(null); setNote('') }
    } catch (e) { say(e.message) }
    setBusy(false)
  }

  return (
    <article className="lx-proof admin">
      <a className="lx-proof-img" href={p.image} target="_blank" rel="noreferrer"><img src={p.image} alt={p.title || OP_NAME[p.photo_op]} loading="lazy" /></a>
      <div className="lx-proof-body">
        <p className="cx-eyebrow">{OP_NAME[p.photo_op]} · Version {p.version} · {ago(p.updated_at)}</p>
        <h3 className="lx-h3">{p.title || OP_NAME[p.photo_op]}</h3>
        <p className="lx-meta"><span className={'lx-pill ' + tone}>{label}</span></p>
        {p.caption && <blockquote className="lx-caption">{p.caption}</blockquote>}
        <ul className="lx-answers">
          {p.people.map((x) => (
            <li key={x.guest_id}>
              <Face g={byId[x.guest_id]} size={26} />
              <b>{byId[x.guest_id]?.character_name || 'Removed guest'}</b>
              <span className={'lx-pill ' + ({ approved: 'ok', edits: 'edit', pulled: 'no', awaiting: 'wait' }[x.status])}>{x.status === 'awaiting' ? 'waiting' : x.status}</span>
              {x.note && <p className="lx-quote">“{x.note}”</p>}
            </li>
          ))}
        </ul>
        {p.log?.length > 0 && (
          <details className="lx-log">
            <summary>History</summary>
            <ul>
              {p.log.map((l, i) => (
                <li key={i}>
                  <small>v{l.version} · {ago(l.created_at)}</small> {l.guest_id ? byId[l.guest_id]?.character_name || 'A guest' : 'You'}{' '}
                  {{ created: 'sent it', new_version: 'uploaded a new version', approved: 'approved', edits: 'asked for edits', pulled: 'pulled it' }[l.action] || l.action}
                  {l.note ? `: “${l.note}”` : ''}
                </li>
              ))}
            </ul>
          </details>
        )}

        {mode === 'version' ? (
          <div>
            <button type="button" className="cx-btn sm ghost" onClick={() => pick.current.click()}>{file ? file.name : 'Choose the new version'}</button>
            <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setFile(e.target.files[0] || null)} />
            <textarea className="cx-input lx-gap" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What changed? Guests see this in the history." />
            <div className="cx-actions">
              <button className="cx-btn sm" disabled={!file || busy} onClick={newVersion}>{busy ? 'Uploading…' : 'Send new version'}</button>
              <button className="cx-btn sm ghost" onClick={() => setMode('')}>Cancel</button>
            </div>
          </div>
        ) : mode === 'people' ? (
          <div>
            <div className="lx-op-toggles">
              {guests.map((g) => (
                <button key={g.id} className={who.includes(g.id) ? 'on' : ''} onClick={() => setWho((w) => (w.includes(g.id) ? w.filter((x) => x !== g.id) : [...w, g.id]))}>{g.character_name}</button>
              ))}
            </div>
            <div className="cx-actions">
              <button className="cx-btn sm" disabled={!who.length} onClick={async () => { if (await act('proof_people', { id: p.id, guest_ids: who }, 'Updated who’s in it.')) setMode('') }}>Save</button>
              <button className="cx-btn sm ghost" onClick={() => setMode('')}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="cx-actions">
            <button className="cx-btn sm" onClick={() => setMode('version')}>Upload new version</button>
            <button className="cx-btn sm ghost" onClick={() => setMode('people')}>Change who’s in it</button>
            <button className="cx-btn sm ghost" onClick={() => act('proof_archive', { id: p.id, archived: !p.archived_at }, p.archived_at ? 'Back in the queue.' : 'Archived. Guests no longer see it.')}>
              {p.archived_at ? 'Unarchive' : 'Archive'}
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

// ─────────────────────────────────────────────────────────────
// Lounge moderation
// ─────────────────────────────────────────────────────────────
function Moderation({ data, byId, act }) {
  const reportsFor = (postId, replyId) => data.reports.filter((r) => (postId && r.post_id === postId) || (replyId && r.reply_id === replyId))
  const flagged = data.posts.filter((p) => reportsFor(p.id).length || p.replies.some((r) => reportsFor(null, r.id).length))
  const rest = data.posts.filter((p) => !flagged.includes(p))
  return (
    <>
      <p className="lx-lede sm">
        Everything guests post, hidden posts included. Hiding takes a post out of the lounge straight away (you can undo it).
        Deleting removes it and its photo for good. Pause someone’s posting from the Guests tab.
      </p>
      {flagged.length > 0 && <h2 className="lx-h2">Reported ({data.reports.length})</h2>}
      {flagged.map((p) => <ModPost key={p.id} p={p} byId={byId} act={act} reportsFor={reportsFor} />)}
      <h2 className="lx-h2">All posts</h2>
      {rest.map((p) => <ModPost key={p.id} p={p} byId={byId} act={act} reportsFor={reportsFor} />)}
      {!data.posts.length && <p className="lx-lede sm">No posts yet.</p>}
    </>
  )
}

function ModPost({ p, byId, act, reportsFor }) {
  const reports = reportsFor(p.id)
  const author = byId[p.guest_id]
  return (
    <article className={'lx-post mod' + (p.hidden_at ? ' hidden' : '') + (reports.length ? ' flagged' : '')}>
      <header>
        <Face g={author} size={36} />
        <div className="lx-grow"><b>{author?.character_name || 'Removed guest'}</b> <small>{ago(p.created_at)}{p.hidden_at ? ' · Hidden' : ''}</small></div>
      </header>
      {reports.map((r) => (
        <p key={r.id} className="lx-note">Reported by {byId[r.guest_id]?.character_name || 'a guest'}{r.reason ? `: “${r.reason}”` : ''}{' '}
          <button className="lx-link" onClick={() => act('resolve_report', { id: r.id }, 'Report dismissed.')}>Dismiss</button></p>
      ))}
      <p className="lx-body">{p.body}</p>
      {p.photo && <img className="lx-post-img" src={p.photo} alt="" loading="lazy" />}
      <div className="cx-actions">
        <button className="cx-btn sm ghost" onClick={() => act('hide_post', { id: p.id, hidden: !p.hidden_at }, p.hidden_at ? 'Back in the lounge.' : 'Hidden from guests.')}>{p.hidden_at ? 'Unhide' : 'Hide'}</button>
        <button className="cx-btn sm danger" onClick={() => confirm('Delete this post and its photo for good?') && act('delete_post', { id: p.id }, 'Deleted.')}>Delete for good</button>
      </div>
      {p.replies.length > 0 && (
        <ul className="lx-replies">
          {p.replies.map((r) => {
            const rr = reportsFor(null, r.id)
            return (
              <li key={r.id} className={(r.hidden_at ? 'hidden' : '') + (rr.length ? ' flagged' : '')}>
                <Face g={byId[r.guest_id]} size={24} />
                <div className="lx-grow">
                  <b>{byId[r.guest_id]?.character_name}</b> {r.body}
                  {rr.map((x) => <small key={x.id}> · Reported{x.reason ? `: “${x.reason}”` : ''}</small>)}
                </div>
                <button className="lx-link" onClick={() => act('hide_reply', { id: r.id, hidden: !r.hidden_at }, r.hidden_at ? 'Reply back.' : 'Reply hidden.')}>{r.hidden_at ? 'Unhide' : 'Hide'}</button>
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}

// ─────────────────────────────────────────────────────────────
// Shot list: who wants to be photographed with whom
// ─────────────────────────────────────────────────────────────
function Shots({ data, byId }) {
  const live = data.pairs.filter((p) => ['accepted', 'pending'].includes(p.status))
  return (
    <>
      <p className="lx-lede sm">Pairs guests set up in Find friends. “Both said yes” means they want to be in the same shot. Pending means one asked and the other hasn’t answered.</p>
      {PHOTO_OPS.map(([k, n]) => {
        const rows = live.filter((p) => p.photo_op === k)
        const booked = data.guests.filter((g) => g.photo_ops.includes(k))
        return (
          <section key={k} className="lx-shot">
            <h2 className="lx-h2">{n} <small>{booked.length} booked{k === 'midnight_table' ? ` of ${MIDNIGHT_SEATS} seats` : ''}</small></h2>
            <p className="cx-fine">Booked: {booked.map((g) => g.character_name).join(', ') || 'nobody yet'}</p>
            <ul className="lx-settled">
              {rows.map((p) => (
                <li key={p.id} className={p.status}>
                  <Face g={byId[p.from_guest]} size={26} /><Face g={byId[p.to_guest]} size={26} />
                  {byId[p.from_guest]?.character_name} + {byId[p.to_guest]?.character_name}
                  <span className={'lx-pill ' + (p.status === 'accepted' ? 'ok' : 'wait')}>{p.status === 'accepted' ? 'Both said yes' : 'Pending'}</span>
                  {p.note && <span className="lx-quote">“{p.note}”</span>}
                </li>
              ))}
              {!rows.length && <li className="cx-fine">No pairs yet.</li>}
            </ul>
          </section>
        )
      })}
    </>
  )
}
