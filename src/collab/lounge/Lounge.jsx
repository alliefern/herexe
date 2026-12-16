import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './lounge.css'
import { useGlassMotion, useReactiveButtons } from './motion'
import { HERO, EVENT, KIT, KIT_CONTENTS, TIMELINE, PHOTO_OPS, PAIR_KINDS, OP_NAME, LOUNGE_RULES } from '../content'
import { loungeClient, takeKeyFromLink, forgetKey, forceDemo, ago, initials } from './api'
import PromptLibrary from './Prompts'
import StoryInvite, { storyState } from '../StoryInvite'

const TABS = [
  ['invite', 'Your invitation'],
  ['approve', 'For your approval'],
  ['friends', 'Find friends'],
  ['prompts', 'Prompt library'],
]

export default function Lounge() {
  const [key] = useState(() => takeKeyFromLink())
  const client = useMemo(() => loungeClient(key), [key])
  const [data, setData] = useState(null)
  const [state, setState] = useState(key || client.demo ? 'loading' : 'nokey')
  const [tab, setTab] = useState(() => (TABS.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : 'invite'))
  const [toast, setToast] = useState('')
  // Allie's "I'm attending" Story image: pops up on the first visit, then lives on the to-do list.
  const [story, setStory] = useState(() => storyState())
  const [storyOpen, setStoryOpen] = useState(false)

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
  useEffect(() => { if (state === 'ok' && !story) setStoryOpen(true) }, [state])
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

  const root = useRef(null)
  useReactiveButtons(root)
  useGlassMotion(root, tab, !!data)

  if (state === 'nokey' || state === 'preview' || state === 'error') return <Door state={state} />
  if (!data) return <div className="lx glass"><main className="lx-shell"><p className="lx-loading">Checking the list…</p></main></div>

  const byId = Object.fromEntries(data.guests.map((g) => [g.id, g]))
  byId[data.me.id] = { ...data.me, ...(byId[data.me.id] || {}) }
  const waiting = data.proofs.filter((p) => p.my_status === 'awaiting').length
  const asks = data.pairs.filter((p) => p.to_guest === data.me.id && p.status === 'pending').length
  const ctx = { data, byId, act, client, say, go }

  return (
    <div className="lx glass" ref={root}>
      {client.demo && <p className="lx-demo">Preview with sample guests. Nothing here is real or saved.</p>}
      <header className="gx-bar">
        <a className="gx-brand" href="#invite" onClick={(e) => { e.preventDefault(); go('invite') }} aria-label={`${EVENT.name}, a her.exe event`}>
          <b>AFTER HOURS: 2027</b>
          <small>A HER.EXE EVENT</small>
        </a>
        <nav className="gx-tabs" aria-label="Lounge sections">
          {TABS.map(([k, label]) => {
            const n = k === 'approve' ? waiting : k === 'friends' ? asks : 0
            return (
              <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
                {label}{n > 0 && <i aria-label={`${n} waiting`}>{n}</i>}
              </button>
            )
          })}
        </nav>
        <span className="gx-me">
          <span>{data.me.character_name}</span>
          <Face g={byId[data.me.id]} size={36} />
        </span>
      </header>
      <section className="gx-hero" aria-labelledby="gx-title" data-photo={tab}>
        <div className="gx-hero-img" aria-hidden="true">
          <img src={HERO[tab] || HERO.invite} alt="" fetchpriority="high" />
        </div>
        <div className="gx-hero-copy">
          <p className="gx-eyebrow"><i aria-hidden="true" /> The guest lounge · New Year’s Eve</p>
          <h1 className="gx-h1" id="gx-title">
            <span className="gx-line"><span>The AI Influencer</span></span>
            <span className="gx-line"><span>Event of the Season</span></span>
          </h1>
        </div>
      </section>
      <div className="lx-body">
        <main className="lx-shell" key={tab}>
          {tab === 'invite' && <Invitation {...ctx} />}
          {tab === 'approve' && <Approvals {...ctx} />}
          {tab === 'friends' && <Friends {...ctx} />}
          {tab === 'prompts' && <PromptLibrary {...ctx} />}
        </main>
        <ToDo data={data} byId={byId} waiting={waiting} go={go} act={act} story={story} openStory={() => setStoryOpen(true)} />
      </div>
      <footer className="lx-foot">
        Kate Francis is an AI character made by her.exe. Every photo from {EVENT.name} is AI-generated and labelled as AI.
        This lounge is private to confirmed guests.
      </footer>
      {storyOpen && <StoryInvite onClose={(v) => { setStory(storyState() || v); setStoryOpen(false); if (v === 'posted') say('Ticked off. See you on the carpet.') }} />}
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

function ToDo({ data, byId, waiting, go, act, story, openStory }) {
  const now = useNow()
  const [open, setOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const me = data.me
  const atTable = me.photo_ops.includes('midnight_table')
  const other = (p) => byId[p.from_guest === me.id ? p.to_guest : p.from_guest]
  const shots = data.pairs.filter((p) => p.status === 'accepted' && (p.from_guest === me.id || p.to_guest === me.id))
  const asks = data.pairs.filter((p) => p.to_guest === me.id && p.status === 'pending')
  const posted = now >= Date.parse(EVENT.dropAt) + 36 * 3600000
  const ig = EVENT.hostIg
  const jump = (k) => { setDetail(null); setOpen(false); go(k) }
  const myOps = PHOTO_OPS.filter(([k]) => k !== 'midnight_table' && me.photo_ops.includes(k))
  const added = myOps.filter(([k]) => me.shots?.[k]).length

  // One line each. Tap a line for the details and buttons.
  const items = []
  items.push({
    key: 'story', done: story === 'posted', open: () => { setOpen(false); openStory() },
    title: 'Post your invite to your Story',
  })
  for (const p of asks) {
    const name = other(p)?.character_name
    items.push({
      key: 'ask' + p.id, title: `Reply to ${name}`,
      body: <><p>{name} wants {kindWord(p.photo_op)} with you.</p>{p.note && <p className="lx-quote">“{p.note}”</p>}</>,
      actions: [
        ['Yes, let’s', () => act('pair_answer', { id: p.id, answer: 'accepted' }, 'It’s on your list.')],
        ['Not this time', () => act('pair_answer', { id: p.id, answer: 'declined' }, 'Declined, politely.'), 'ghost'],
      ],
    })
  }
  for (const p of shots) {
    const done = (p.done_by || []).includes(me.id)
    const flip = () => act('pair_done', { id: p.id, done: !done }, done ? 'Back on the list.' : 'Ticked off.')
    items.push({
      key: 'shot' + p.id, done, tick: flip,
      title: `${p.photo_op === 'selfie' ? 'Selfie' : 'Photo booth'} with ${other(p)?.character_name}`,
      body: <p>Make it in your outfits and save it for the night.</p>,
      actions: [[done ? 'Not made yet' : 'I made it', flip, done ? 'ghost' : '']],
    })
  }
  if (!shots.length && !asks.length) {
    items.push({
      key: 'friends', title: 'Find your photo friends',
      body: <p>Optional. Ask another guest for a selfie or a photo booth shot. When you both say yes, it lands on this list.</p>,
      actions: [['Go to Find friends', () => jump('friends')]],
    })
  }
  if (myOps.length) {
    items.push({
      key: 'ops', done: added === myOps.length, title: 'Add your photo op shots',
      body: <p>Optional. One shot per moment ({added} of {myOps.length} added). Kate uses them in the New Year’s Day roundup.</p>,
      actions: [['Go to my photo ops', () => jump('invite')]],
    })
  }
  if (atTable || data.proofs.length) {
    items.push({
      key: 'approve', done: data.proofs.length > 0 && waiting === 0,
      title: waiting > 0 ? `Approve ${waiting} photo${waiting > 1 ? 's' : ''} with Kate` : 'Approve your photos with Kate',
      body: <p>{waiting > 0 ? 'Your group photos with Kate are ready. Say yes or ask for changes.'
        : data.proofs.length ? 'All answered. We’ll email you if a new version comes in.'
        : 'You’re at Kate’s table. We’ll email you when your photos are ready (29 to 30 December).'}</p>,
      actions: waiting > 0 ? [['Review them', () => jump('approve')]] : [],
    })
  }
  items.push({
    key: 'post', done: posted, title: `Post your look and tag @${ig}`,
    body: <>
      <p>At midnight US Eastern if you can (5 AM UK on 1 January), or any time on New Year’s Day.</p>
      <p>Tag <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer">@{ig}</a>, add {EVENT.hashtag} and label it as AI.</p>
    </>,
  })
  const left = items.filter((i) => !i.done).length
  const shown = detail && items.find((i) => i.key === detail)

  return (
    <aside className={'lx-todo' + (open ? ' open' : '')} aria-label="Your to-do">
      <button className="lx-todo-bar" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span><b>{countdown(now)}</b><small>Your to-do · {left} left</small></span>
        <i aria-hidden="true">{open ? '×' : '›'}</i>
      </button>
      <div className="lx-todo-in">
        <div className="lx-todo-head">
          <p className="lx-gold">The countdown is on</p>
          <h2 className="lx-todo-h">{countdown(now)}</h2>
          <p className="lx-todo-when">{EVENT.dropLabel}</p>
        </div>
        <h3 className="lx-todo-sub">Your to-do <span>{left} left</span></h3>
        <ul className="lx-check">
          {items.map((it) => (
            <li key={it.key} className={it.done ? 'done' : ''}>
              {it.tick
                ? <button className="lx-box" onClick={it.tick} aria-label={it.done ? `Untick ${it.title}` : `Tick ${it.title}`} aria-pressed={!!it.done}>{it.done ? '✓' : ''}</button>
                : <span className="lx-box" aria-hidden="true">{it.done ? '✓' : ''}</span>}
              <button className="lx-check-t" onClick={() => (it.open ? it.open() : setDetail(it.key))}>{it.title}<span aria-hidden="true">›</span></button>
            </li>
          ))}
        </ul>
      </div>
      {open && <div className="lx-todo-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
      {shown && (
        <Modal onClose={() => setDetail(null)} label={shown.title} small>
          <p className="lx-gold">Your to-do</p>
          <h2 className="lx-h2">{shown.title}</h2>
          <div className="lx-detail">{shown.body}</div>
          {shown.actions?.length > 0 && (
            <div className="cx-actions">
              {shown.actions.map(([l, fn, kind]) => (
                <button key={l} className={'cx-btn sm' + (kind === 'ghost' ? ' ghost' : '')} onClick={async () => { await fn(); setDetail(null) }}>{l}</button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </aside>
  )
}

// A centred popup (native <dialog>): Esc, the × and a click outside all close it.
export function Modal({ onClose, label, small, children }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    const esc = (e) => { e.preventDefault(); onClose() }
    d.addEventListener('cancel', esc)
    return () => d.removeEventListener('cancel', esc)
  }, [])
  return (
    <dialog ref={ref} className={'lx-sheet' + (small ? ' small' : '')} onClick={(e) => { if (e.target === ref.current) onClose() }} aria-label={label}>
      <div className="lx-sheet-in">
        <button className="lx-sheet-x" onClick={onClose} aria-label="Close">×</button>
        {children}
      </div>
    </dialog>
  )
}

// No key, preview build, or a dead link.
function Door({ state }) {
  return (
    <div className="lx glass"><main className="lx-shell narrow lx-door">
      <p className="gx-brand big"><b>AFTER HOURS: 2027</b><small>A HER.EXE EVENT</small></p>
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
    </main></div>
  )
}

// ─────────────────────────────────────────────────────────────
// Your invitation
// ─────────────────────────────────────────────────────────────
function Invitation({ data, act, client, say }) {
  const me = data.me
  const ops = PHOTO_OPS.filter(([k]) => k !== 'midnight_table' && me.photo_ops.includes(k))
  const atTable = me.photo_ops.includes('midnight_table')
  return (
    <>
      <section className="lx-invbar">
        <p>
          <span className="lx-invbar-k">Kate Francis requests the pleasure of</span>
          <b>{me.character_name}</b>
          <span className="lx-invbar-s">New Year’s Eve · Black tie, {EVENT.theme}</span>
        </p>
        <div className="lx-seg" role="group" aria-label="Your reply">
          <button className={me.guest_rsvp === 'attending' ? 'on' : ''} aria-pressed={me.guest_rsvp === 'attending'} onClick={() => act('rsvp', { answer: 'attending' }, 'See you on the carpet.')}>
            {me.guest_rsvp === 'attending' ? '✓ Confirmed' : 'Confirm'}
          </button>
          <button className={me.guest_rsvp === 'not_attending' ? 'on no' : ''} aria-pressed={me.guest_rsvp === 'not_attending'} onClick={() => act('rsvp', { answer: 'not_attending' }, 'Noted. We’ll miss you.')}>Can’t make it</button>
        </div>
      </section>

      <section className="lx-block">
        <div className="lx-block-h">
          <p className="lx-gold">Your photo ops</p>
          <h1 className="lx-h1 md">Add your best shot from each moment.</h1>
          <p className="lx-sub">Optional. Kate uses them in the New Year’s Day roundup.</p>
        </div>
        <div className="lx-opgrid">
          {ops.map(([k, name, blurb]) => <OpTile key={k} op={k} name={name} blurb={blurb} url={me.shots?.[k]} me={me} act={act} client={client} say={say} />)}
          <article className={'lx-op table' + (atTable ? ' in' : '')}>
            <div className="lx-op-pic"><span className="lx-op-seat">{atTable ? '✓' : '5'}</span></div>
            <h3>Kate’s table</h3>
            <p>{atTable ? 'You’re at the table. Kate sends your group photos to approve.' : 'Five names, picked at random on 22 December.'}</p>
          </article>
        </div>
      </section>

      <section className="lx-block">
        <p className="lx-gold">What happens next</p>
        <ol className="lx-steps">
          {TIMELINE.slice(1).map(([when, what]) => (
            <li key={when}><span>{when}</span><p>{when === 'Until 31 Dec' ? <>Find your collaborations in <b>Find friends</b> and check your to-do list <span className="lx-desk">on the right</span><span className="lx-phone">in the bar at the bottom</span>.</> : what}</p></li>
          ))}
        </ol>
      </section>

      <section className="lx-block">
        <div className="lx-block-h">
          <p className="lx-gold">Guest kit</p>
          <h2 className="lx-h2">Everything you need to make your photos match the party.</h2>
        </div>
        <ul className="lx-kit">
          {KIT_CONTENTS.map(([name, what, linkKey]) => (
            <li key={name}>
              <b>{name}</b>
              <span>{what}</span>
              {linkKey && (KIT[linkKey] ? <a className="lx-link" href={KIT[linkKey]}>Open</a> : <em>Coming soon</em>)}
            </li>
          ))}
        </ul>
        <div className="cx-actions"><a className="cx-btn sm" href="/collab/kit">Open the guest kit</a></div>
        <p className="lx-sub">Dress code: black tie, {EVENT.theme}. Keep @{me.character_ig} public so Kate can tag you.</p>
      </section>
    </>
  )
}

// One photo op: their shot (or an empty slot), with the house-rules tick before it uploads.
function OpTile({ op, name, blurb, url, me, act, client, say }) {
  const [file, setFile] = useState(null)
  const [attest, setAttest] = useState(false)
  const [busy, setBusy] = useState(false)
  const pick = useRef()
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])
  async function save() {
    setBusy(true)
    try {
      const path = await client.upload('shot', file)
      if (await act('profile', { shot: { op, path }, attest }, `${name}: added.`)) { setFile(null); setAttest(false) }
    } catch (e) { say(e.message) }
    setBusy(false)
  }
  return (
    <article className={'lx-op' + (url ? ' in' : '')}>
      <button className="lx-op-pic" onClick={() => pick.current.click()} disabled={me.muted} aria-label={`${url ? 'Change' : 'Add'} your ${name} shot`}>
        {preview ? <img src={preview} alt="" /> : url ? <img src={url} alt="" /> : <span className="lx-op-add">+ Add your shot</span>}
      </button>
      <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) { setFile(f); setAttest(false) } }} />
      <h3>{name}</h3>
      {file ? (
        <div className="lx-op-ok">
          <label className="cx-check sm">
            <input type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} />
            <span>My photorealistic AI character, clearly 18+, no real person’s face, not Kate.</span>
          </label>
          <div className="lx-row">
            <button className="cx-btn xs" disabled={!attest || busy} onClick={save}>{busy ? 'Uploading…' : 'Use it'}</button>
            <button className="lx-link" onClick={() => setFile(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <p>{url ? <button className="lx-link" onClick={() => act('profile', { shot: { op, path: null } }, 'Removed.')}>Remove</button> : blurb}</p>
      )}
    </article>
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
      <p className="lx-gold">Your card</p>
      <p className="lx-sub">What other guests see. Nothing from your RSVP is shared.</p>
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
        <p className="lx-gold">For your approval</p>
        <h1 className="lx-h1 md">Nothing posts without your yes.</h1>
        <p className="lx-sub">Kate’s table photos land here. Everyone in a photo has to approve it, and you can pull yours any time. Every photo is labelled as AI.</p>
      </section>
      {!proofs.length && (
        <section className="lx-empty">
          <p className="lx-sub">Nothing to approve yet.</p>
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
        <p className="lx-gold">Find friends</p>
        <h1 className="lx-h1 md">Who’s on the list.</h1>
        <p className="lx-sub">Tap a guest to see their look and ask to shoot. Yes from both of you puts it on your to-do list.</p>
      </section>

      <CardEditor me={me} act={act} client={client} say={say} />

      {incoming.length > 0 && (
        <section className="lx-asks">
          <p className="lx-gold">Asking for you</p>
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
        <p className="lx-gold">The guest list</p>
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
  const offers = PAIR_KINDS.filter(([k]) => g.open_to.includes(k))
  const away = g.guest_rsvp === 'not_attending'

  return (
    <Modal onClose={onClose} label={`${g.character_name}’s card`}>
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
    </Modal>
  )
}

export function Face({ g, size = 40 }) {
  const style = { width: size, height: size, fontSize: size * 0.36 }
  if (g?.portrait) return <img className="lx-face" src={g.portrait} alt="" style={style} />
  return <span className="lx-face" style={style} aria-hidden="true">{initials(g?.character_name || '?')}</span>
}
