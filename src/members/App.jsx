import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import { tick as beep } from './sound.js'
import Dial from './Dial.jsx'

const BLANK = { name: '', traits: '', hair: '', eyes: '', unique: '' }
const FIELDS = [
  { key: 'name', q: "What's your character called?", hint: 'To tell them apart.', ph: 'e.g. Maya', half: true },
  { key: 'hair', q: "What's their hair color?", hint: 'Add length or cut too.', ph: 'e.g. Long wavy silver', half: true },
  { key: 'eyes', q: "What's their eye color?", hint: 'Keep it simple.', ph: 'e.g. Hazel-green', half: true },
  { key: 'traits', q: 'What are some defining characteristics of your character?', hint: 'Face, build, vibe.', ph: 'Tall, strong brows, dry sense of humor', multi: true },
  { key: 'unique', q: 'Do they have anything unique about them that has to be maintained?', hint: 'Freckles, a scar, a tattoo. Anything that must stay the same.', ph: 'Light freckles across the nose, a small beauty mark above the lip', multi: true },
]
const PRODUCT_TITLES = { unposed: 'Unposed', boss: 'She’s the Boss', frostbite: 'Frostbite', }
// Girls Who Design access. Drop tile photos here (public paths, e.g. '/gwd/tile-1.webp') and the tile fans them out like the
// other products. With none, the tile shows a placeholder panel.
const GWD_TILE_IMAGES = []
const GWD_URL = 'https://www.skool.com/gwd/about'
// Courses live inside Girls Who Design for premium members (from the Skool classroom). Edit this list as courses come and go.
const GWD_COURSES = [
  ['Build-a-Baddie 30 Day Challenge', '30 days to build your first AI character.'],
  ['The Making of Kate Francis', 'How I’m building an AI influencer and what it looks like.'],
  ['Daily Banner Prompts', 'Every day you’ll see a new prompt drop.'],
  ['Carousel Cutie', 'Set up your own custom carousel system in Claude, ChatGPT, or Grok.'],
  ['Brand Babe Kit', 'Your brand, turned into a brand board image, built from your style.'],
  ['Halloween 2026 Prompt Drops', 'All things spooky, all things ghouly.'],
  ['Design Resources for ChatGPT', 'For those more serious about using ChatGPT as a design tool, whether for self or clients.'],
  ['Main Character Headshots', 'Your Girls Who Design headshot photographer in Claude and ChatGPT.'],
  ['BARBIE: IRL Prompt Pack', 'A prompt pack for putting yourself in life-sized Barbie sets.'],
]
const GWD_DESC = 'Free and premium access for those who are part of the school membership.'
// A line of how-to under a pack's title (shown only where listed).
const PACK_NOTES = {
  frostbite: 'Upload your identity photo as Image 1. Copy from “Create” through the aspect ratio for one photograph. Use the same identity photo for the lift series (05–07), sunny knitwear pair (13–14), getting-ready sequence (18–19), ruched dress pair (28–29) and resort pair (34–35).',
}
const PRICE = (c) => '$' + (c / 100).toFixed(c % 100 ? 2 : 0)
const newId = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID().slice(0, 12) : Date.now().toString(36))

// ── character text, written into the prompt ──────────────────────────────────────────
const clean = (s) => String(s || '').trim().replace(/[\s.,;:]+$/, '')
function charText(c) {
  const head = [clean(c.name), clean(c.traits)].filter(Boolean).join(': ')
  const look = [clean(c.hair) ? clean(c.hair) + ' hair' : '', clean(c.eyes) ? clean(c.eyes) + ' eyes' : ''].filter(Boolean).join(', ')
  const keep = clean(c.unique) ? 'Keep exactly the same in every shot: ' + clean(c.unique) : ''
  const out = [head, look, keep].filter(Boolean).join('. ')
  return out ? out + '.' : ''
}
// The real prompts say "Use Image 1 as her sole identity reference…". The character notes go in right after
// the sentence that mentions Image 1, so the reference photo still leads and the notes add to it.
function segments(prompt, note) {
  if (!note) return [{ t: prompt, cls: '' }]
  const i = prompt.indexOf('Image 1')
  let cut = i < 0 ? prompt.search(/[.!?](\s|$)/) : prompt.slice(i).search(/[.!?](\s|$)/) + i
  cut = cut < 0 ? prompt.length : cut + 1
  const mid = ' Character notes: ' + note
  return [
    { t: prompt.slice(0, cut), cls: '' },
    { t: mid, cls: 'hl' },
    { t: prompt.slice(cut), cls: '' },
  ]
}

// ── small pieces ─────────────────────────────────────────────────────────────────────
const Mark = ({ size = 30 }) => (
  <span className="mark" style={{ fontSize: size }}>her.exe</span>
)
const NavIcon = ({ d, children }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">{children || <path pathLength="1" d={d} />}</svg>
)

function Header({ me, sound, onSound, onLibrary, onCharacters, onSignOut }) {
  return (
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px 32px', padding: '14px var(--gx)', borderBottom: '1px solid #2e2e2e' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
        <Mark />
        <span className="eyebrow">MEMBERS AREA</span>
      </div>
      <nav style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 38px' }}>
        <button className="lnk nv" onClick={onLibrary}>
          <NavIcon d="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z" />
          <span className="tx">MY PRODUCTS</span>
        </button>
        {me.owned.length > 0 && (
          <button className="lnk nv" onClick={onCharacters}>
            <NavIcon d="M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8z M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
            <span className="tx">CHARACTERS</span>
          </button>
        )}
        <button className={'lnk nv snd ' + (sound ? 'on' : 'off')} onClick={onSound} aria-label="Toggle click sounds" title="Click sounds">
          <NavIcon>
            <path pathLength="1" d="M4 9v6h4l5 4V5L8 9H4z" />
            <path className="waves" pathLength="1" d="M16.5 8.5a5 5 0 0 1 0 7" />
            <path className="waves" pathLength="1" d="M19 6a8.5 8.5 0 0 1 0 12" />
            <path className="mute" pathLength="1" d="M17 9l5 6" />
            <path className="mute" pathLength="1" d="M22 9l-5 6" />
          </NavIcon>
        </button>
        <span style={{ fontSize: 13, color: '#a3a3a3' }}>{me.email}</span>
        <button className="lnk nv" onClick={onSignOut}>
          <NavIcon d="M10 4H5v16h5 M14 8l4 4-4 4 M18 12H9" />
          <span className="tx">SIGN OUT</span>
        </button>
      </nav>
    </header>
  )
}

function CharFields({ form, setForm }) {
  return (
    <div className="flds">
      {FIELDS.map((f) => (
        <div key={f.key} className="fcell" style={{ gridColumn: f.half ? 'auto' : '1 / -1' }}>
          <span className="fq">{f.q}</span>
          <span className="fh">{f.hint}</span>
          {f.multi ? (
            <textarea className="fld sbar" rows={2} aria-label={f.q} placeholder={f.ph} value={form[f.key] || ''} maxLength={300} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
          ) : (
            <input className="fld" aria-label={f.q} placeholder={f.ph} value={form[f.key] || ''} maxLength={120} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
          )}
        </div>
      ))}
    </div>
  )
}

// ── screens ──────────────────────────────────────────────────────────────────────────
function Login({ email, setEmail, busy, err, onSend, signup, onToggle }) {
  return (
    <main className="fit fit-row" style={{ display: 'flex', flex: 1 }}>
      <section className="stack" style={{ flex: '1 1 56%', minWidth: 0, minHeight: 0, padding: 'clamp(18px,3.4vh,44px) var(--gx)', justifyContent: 'space-between', gap: 'clamp(10px,2vh,24px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Mark />
          <span className="eyebrow">MEMBERS AREA</span>
        </div>
        <div className="stack" style={{ gap: 'clamp(14px,2.6vh,28px)' }}>
          {signup
            ? <h1 className="disp lg-h">Girls Who Design? <span className="ital pop">Hop</span> in.</h1>
            : <h1 className="disp lg-h">Let <span className="ital pop">yourself</span> in.</h1>}
          <p className="note" style={{ maxWidth: 440 }}>
            {signup
              ? "No purchase needed. Pop in your email and we'll send a one-time link. Tap it and you're in. No password to forget."
              : "Pop in the email you bought with. We'll send a one-time link. No password to forget."}
          </p>
          <form onSubmit={onSend} className="stack" style={{ gap: 12, maxWidth: 480 }}>
            <label htmlFor="em" className="eyebrow">YOUR EMAIL</label>
            <input id="em" type="email" autoComplete="email" required placeholder={signup ? 'your email' : 'the email you bought with'} value={email} onChange={(e) => setEmail(e.target.value)}
              style={{ background: 'transparent', border: 0, borderBottom: '2px solid #fff', color: '#fff', fontSize: 20, padding: '8px 0', width: '100%', outline: 'none' }} />
            {err && <p className="err" role="alert">{err}</p>}
            <button type="submit" disabled={busy} className="solid" style={{ alignSelf: 'flex-start', padding: '16px 28px', fontSize: 13 }}>{busy ? 'SENDING…' : signup ? 'SIGN ME UP →' : 'SEND ME THE LINK →'}</button>
          </form>
          <p className="note" style={{ margin: 0, fontSize: 15 }}>
            {signup ? 'Already have an account? ' : 'Coming from Girls Who Design? '}
            <button type="button" className="lnk lnk-inline" onClick={onToggle}>{signup ? 'Log in here.' : 'Sign up here.'}</button>
          </p>
        </div>
        <p style={{ margin: 0, fontSize: 12, color: '#a3a3a3' }}>The link lasts 30 minutes. Can't see it? Check spam. It's shy. New here? Use any email and you can buy a pack once you're in.</p>
      </section>
      <section className="lg-img">
        <img className="cover" style={{ objectPosition: '50% 30%' }} src="/unposed/hero-login.webp" alt="" />
        <span className="tagc">HEREXE.COM/MEMBERS</span>
      </section>
    </main>
  )
}

function Sent({ email, onBack }) {
  return (
    <main className="fit stack" style={{ flex: 1, padding: 'clamp(18px,4vh,56px) var(--gx)', alignItems: 'flex-start', justifyContent: 'center', gap: 'clamp(12px,2.4vh,26px)' }}>
      <Mark />
      <span className="eyebrow">LINK SENT</span>
      <h1 className="disp sn-h">Check <span className="ital pop">your</span> inbox.</h1>
      <p className="note">We sent a sign-in link to {email}. Tap it and you're straight in. Look for the subject line that starts with PROMPT PACK ACCESS.</p>
      <button className="lnk" onClick={onBack}>USE A DIFFERENT EMAIL</button>
    </main>
  )
}

function Setup({ form, setForm, onSave, onSkip }) {
  return (
    <main style={{ display: 'flex', flexWrap: 'wrap', flex: 1 }}>
      <section className="stack" style={{ flex: '1 1 560px', minWidth: 0, padding: 'clamp(20px,2.6vw,36px) var(--gx) 32px', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Mark size={34} />
          <span className="eyebrow">ONE-TIME SETUP</span>
        </div>
        <div className="stack" style={{ gap: 12 }}>
          <h1 className="disp" style={{ margin: 0, fontSize: 'clamp(38px,4.6vw,64px)', lineHeight: 1 }}>
            <span style={{ display: 'block' }}>Who's in</span>
            <span className="ital pop" style={{ display: 'block' }}>the shot?</span>
          </h1>
          <p style={{ margin: 0, maxWidth: 520, fontSize: 15, lineHeight: 1.5, color: '#d4d4d4' }}>Tell us once and your prompts carry your character's details. No photos needed. You'll upload your reference photo in your own AI tool.</p>
        </div>
        <div className="stack" style={{ gap: 16, maxWidth: 600 }}>
          <CharFields form={form} setForm={setForm} />
          <Preview form={form} />
          <div className="row" style={{ gap: '16px 32px' }}>
            <button className="solid" onClick={onSave} style={{ padding: '20px 34px', fontSize: 13 }}>SAVE AND ENTER →</button>
            <button className="lnk" onClick={onSkip}>SKIP FOR NOW</button>
          </div>
        </div>
      </section>
      <section style={{ flex: '1 1 420px', minWidth: 0, position: 'relative', minHeight: 320 }}>
        <img className="cover" src="/unposed/hero-setup.webp" alt="" />
        <span className="tagc" style={{ left: 24, bottom: 24, padding: '10px 14px', fontSize: 12 }}>YOU CAN ADD MORE LATER</span>
      </section>
    </main>
  )
}

function Preview({ form, big }) {
  const t = charText(form)
  return (
    <div className="preview" style={big ? { padding: '16px 18px', gap: 8 } : undefined}>
      <span className="eyebrow">HOW IT READS IN YOUR PROMPTS</span>
      <span className="pop" style={{ fontSize: big ? 15 : 14, lineHeight: 1.55 }}>{t || 'Fill in the fields and your character shows up here.'}</span>
    </div>
  )
}

const agoText = (iso) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 90) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 86400 * 14) return `${Math.round(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

// The love note wall: docked to the right edge, open by default, minimizes to a letter-with-a-heart tab.
// Members read each other's notes (names only, never emails) and can leave their own; notes they write are public.
function LoveNote() {
  const [min, setMin] = useState(() => {
    try {
      const v = window.localStorage.getItem('ln-min')
      if (v === '1') return true
      if (v === '0') return false
    } catch {
      /* private mode: fall through */
    }
    return window.innerWidth < 700
  })
  const [tab, setTab] = useState('read')
  const [notes, setNotes] = useState(null)
  const [loadErr, setLoadErr] = useState('')
  const [text, setText] = useState('')
  const [name, setName] = useState(() => {
    try {
      return window.localStorage.getItem('ln-name') || ''
    } catch {
      return ''
    }
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const setMinimized = (v) => {
    setMin(v)
    try {
      window.localStorage.setItem('ln-min', v ? '1' : '0')
    } catch {
      /* ignore */
    }
  }
  const load = async () => {
    setLoadErr('')
    const r = await api.loveNotes()
    if (r.ok) setNotes(r.data.notes || [])
    else setLoadErr(r.data?.error === 'signed_out' ? 'Your session ended. Sign in again.' : r.data?.error || 'Couldn’t load the notes.')
  }
  useEffect(() => {
    if (!min && notes === null) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min])
  const send = async (e) => {
    e.preventDefault()
    if (busy || !text.trim()) return
    setBusy(true)
    setErr('')
    const nm = name.trim().slice(0, 40)
    const r = await api.loveNote(text, nm)
    setBusy(false)
    if (r.ok && r.data?.note) {
      try {
        window.localStorage.setItem('ln-name', nm)
      } catch {
        /* ignore */
      }
      setNotes((n) => [r.data.note, ...(n || [])])
      setText('')
      setTab('read')
    } else setErr(r.data?.error === 'signed_out' ? 'Your session ended. Sign in again.' : r.data?.error || 'Couldn’t send that. Try again.')
  }
  const remove = async (id) => {
    const r = await api.removeLoveNote(id)
    if (r.ok) setNotes((n) => (n || []).filter((x) => x.id !== id))
  }
  const heart = (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="1.5" />
      <path d="M3 6.5l9 6.5 9-6.5" />
      <path d="M12 18.2c-1.9-1.4-3-2.4-3-3.6a1.7 1.7 0 013-1 1.7 1.7 0 013 1c0 1.2-1.1 2.2-3 3.6z" fill="#ff2e93" stroke="#ff2e93" strokeWidth="0.6" />
    </svg>
  )
  if (min)
    return (
      <div className="ln">
        <button type="button" className="ln-tab" onClick={() => setMinimized(false)} aria-label="Open the love note wall" aria-expanded="false">
          {heart}
        </button>
      </div>
    )
  return (
    <div className="ln">
      <section className="ln-card" aria-label="Love notes">
        <div className="ln-top">
          <span className="ln-ic">{heart}</span>
          <span className="ln-h">Love notes</span>
          <button type="button" className="ln-x" onClick={() => setMinimized(true)} aria-label="Minimize the love note wall" title="Minimize">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
          </button>
        </div>
        <div className="ln-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'read'} className={tab === 'read' ? 'on' : ''} onClick={() => setTab('read')}>READ</button>
          <button type="button" role="tab" aria-selected={tab === 'write'} className={tab === 'write' ? 'on' : ''} onClick={() => setTab('write')}>LEAVE ONE</button>
        </div>
        {tab === 'read' ? (
          <div className="ln-wall">
            {loadErr ? (
              <p className="ln-e" role="alert">{loadErr} <button type="button" className="ln-l" onClick={load}>Try again</button></p>
            ) : notes === null ? (
              <p className="ln-p">Loading…</p>
            ) : notes.length === 0 ? (
              <p className="ln-p">No notes yet. Be the first one.</p>
            ) : (
              <ul className="ln-list">
                {notes.map((n) => (
                  <li key={n.id} className={n.mine ? 'mine' : ''}>
                    <p className="ln-m">{n.message}</p>
                    <p className="ln-by">
                      {n.mine ? `You${n.name !== 'A member' ? ` (${n.name})` : ''}` : n.name} · {agoText(n.at)}
                      {n.mine && (
                        <button type="button" className="ln-l" onClick={() => remove(n.id)}>Remove</button>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <form onSubmit={send}>
            <input className="ln-n" value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} maxLength={40} placeholder="Your name (optional)" aria-label="Your name, optional" autoComplete="off" />
            <textarea className="ln-t" value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} rows={3} maxLength={600} placeholder="Say something nice, or tell Allie what you want next…" aria-label="Your note" />
            <p className="ln-p">Everyone in the members area can read this, with your name or “A member”. Your email is never shown. {text.length}/600</p>
            {err && <p className="ln-e" role="alert">{err}</p>}
            <button type="submit" className="ln-b" disabled={busy || !text.trim()}>{busy ? 'SENDING…' : 'POST MY NOTE'}</button>
          </form>
        )}
      </section>
    </div>
  )
}

const HEAD_D = 'M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8z M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7'
function MemberCount({ n }) {
  if (n == null) return null
  return (
    <span className="mc" title={n + (n === 1 ? ' member' : ' members')} aria-label={n + (n === 1 ? ' member' : ' members')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={HEAD_D} /></svg>
      {n}
    </span>
  )
}

function Library({ me, counts, gwdOpen, buying, buyErr, unlocking, onOpen, onBuy }) {
  const owned = me.owned.includes('unposed')
  const price = PRICE(me.prices.unposed)
  const boss = me.owned.includes('boss')
  // FROSTBITE (free): invisible until it has prompts, unless this member already claimed it.
  const frostOwned = me.owned.includes('frostbite')
  const frostOpen = frostOwned && counts.frostbite > 0
  const showFrost = counts.frostbite > 0 || frostOwned
  // Every prompt on the site, across all packs, so it grows by itself as packs drop.
  const total = (counts.unposed || 0) + (counts.boss || 0) + (counts.frostbite || 0) + (counts.gwd || 0)
  return (
    <main className="stack" style={{ flex: 1, overflowX: 'clip', padding: 'clamp(20px,2.6vw,40px) var(--gx) 96px', gap: 'clamp(16px,2vw,28px)' }}>
      <h1 className="disp" style={{ margin: 0, fontSize: 'clamp(44px,min(8.9vw,10vh),104px)', lineHeight: 1 }}>Your products</h1>
      <p role="status" aria-label={`${total} prompts available`} style={{ margin: 0, display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '4px 14px' }}>
        <span className="disp" aria-hidden="true" style={{ fontSize: 'clamp(44px,6vw,80px)', lineHeight: 0.85 }}>{total}</span>
        <span className="eyebrow" aria-hidden="true">PROMPTS AVAILABLE</span>
      </p>
      {unlocking && <p className="note" role="status">Payment received. Unlocking your prompts…</p>}
      {buyErr && <p className="err" role="alert">{buyErr}</p>}
      <div className="shelf">
        <div className="pk pk-live" onClick={owned ? () => onOpen('unposed') : onBuy}>
          {owned && <span className="own">OWNED</span>}
          <div className="fan">
            <img className="fl fl0" style={{ zIndex: 10 }} src="/unposed/003.webp" alt="" />
            <img className="fl fl1" style={{ zIndex: 9 }} src="/unposed/013.webp" alt="" />
          </div>
          <div className="pk-t">Unposed</div>
          <div className="pk-m"><span>{counts.unposed} prompts{owned ? '' : ' · ' + price}</span><MemberCount n={me.members?.unposed} /></div>
          <div className="pk-d">Candid, caught-mid-moment photo prompts, each with its photo.</div>
          <button type="button" className="pbtn pb-open" disabled={buying}>{owned ? 'OPEN COLLECTION' : buying ? 'OPENING CHECKOUT…' : 'BUY COLLECTION · ' + price}</button>
        </div>
        <div className="pk pk-live" onClick={boss ? () => onOpen('boss') : () => window.location.assign('/boss')}>
          {boss && <span className="own">OWNED</span>}
          <div className="fan">
            <img className="fl fl0" style={{ zIndex: 10 }} src="/boss/005.webp" alt="" />
            <img className="fl fl1" style={{ zIndex: 9 }} src="/boss/012.webp" alt="" />
          </div>
          <div className="pk-t">She’s the Boss</div>
          <div className="pk-m"><span>{counts.boss} prompts{boss ? '' : ' · ' + PRICE(me.prices.boss)}</span><MemberCount n={me.members?.boss} /></div>
          <div className="pk-d">Corporate-fashion photo prompts, each with its photo.</div>
          <button type="button" className="pbtn pb-open">{boss ? 'OPEN COLLECTION' : 'BUY COLLECTION · ' + PRICE(me.prices.boss)}</button>
        </div>
        {showFrost && (
          <div className="pk pk-live pk-frost" onClick={frostOpen ? () => onOpen('frostbite') : frostOwned ? undefined : () => window.location.assign('/frostbite')}>
            {frostOwned && <span className="own">OWNED</span>}
            <div className="fan">
              <img className="fl fl0" style={{ zIndex: 10 }} src="/frostbite/009.webp" alt="" />
              <img className="fl fl1" style={{ zIndex: 9 }} src="/frostbite/003.webp" alt="" />
            </div>
            <div className="pk-t">🩵 Frostbite 🩵</div>
            <div className="pk-m"><span>{counts.frostbite > 0 ? `${counts.frostbite} prompts · FREE` : 'FREE · prompts dropping soon'}</span><MemberCount n={me.members?.frostbite} /></div>
            <div className="pk-d">The free pack. Photo prompts, each with its photo.</div>
            <button type="button" className="pbtn pb-open">{frostOpen ? 'OPEN COLLECTION' : frostOwned ? 'DROPPING SOON' : 'GET IT FREE'}</button>
          </div>
        )}
        <div className="pk pk-live pk-gwd" onClick={() => onOpen('gwd')}>
          {gwdOpen && <span className="own">UNLOCKED</span>}
          {GWD_TILE_IMAGES.length >= 2 ? (
            <div className="fan">
              <img className="fl fl0" style={{ zIndex: 10 }} src={GWD_TILE_IMAGES[0]} alt="" />
              <img className="fl fl1" style={{ zIndex: 9 }} src={GWD_TILE_IMAGES[1]} alt="" />
            </div>
          ) : (
            <div className="fan"><div className="gwd-ph"><span className="disp">GWD</span></div></div>
          )}
          <div className="pk-t">Girls Who Design access</div>
          <div className="pk-m"><span>Members only</span></div>
          <div className="pk-d">{GWD_DESC}</div>
          <button type="button" className="pbtn pb-open">{gwdOpen ? 'OPEN' : 'ENTER PASSWORD'}</button>
        </div>
      </div>
    </main>
  )
}

// ── Girls Who Design access: a front-door password, then a free area and a premium area (own password) ──
function PasswordForm({ label, busy, err, onSubmit, cta }) {
  const [pw, setPw] = useState('')
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (pw.trim()) onSubmit(pw.trim(), () => setPw('')) }} className="stack" style={{ gap: 12, maxWidth: 420 }}>
      <label className="eyebrow" htmlFor={'pw-' + label}>{label}</label>
      <input id={'pw-' + label} className="fld" type="password" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" style={{ marginTop: 0 }} />
      {err && <p className="err" role="alert">{err}</p>}
      <button type="submit" className="pbtn pb-open" disabled={busy || !pw.trim()} style={{ marginTop: 0 }}>{busy ? 'CHECKING…' : cta}</button>
    </form>
  )
}

function GwdJoin({ promptCount }) {
  return (
    <section className="gwd-join stack" style={{ gap: 18 }} aria-labelledby="gwd-join-h">
      <h2 id="gwd-join-h" className="disp" style={{ margin: 0, fontSize: 'clamp(30px,4.6vw,56px)', lineHeight: 1 }}>
        Want to be a part of Girls Who Design and get access to {promptCount > 0 ? `${promptCount}` : 'hundreds of'} prompts, daily prompt drops, and a suite of courses?
      </h2>
      <div className="gwd-join-cta">
        <a className="pbtn pb-open gwd-join-btn" href={GWD_URL} target="_blank" rel="noopener noreferrer">JOIN GWD FOR ONLY $37/MO</a>
        <p className="note" style={{ margin: 0 }}>Or <a className="gwd-free-link" href={GWD_URL} target="_blank" rel="noopener noreferrer">join for free</a> and get the daily prompts.</p>
      </div>
      <p className="eyebrow" style={{ margin: '10px 0 0' }}>LIVE INSIDE GWD FOR PREMIUM MEMBERS</p>
      <ul className="gwd-courses">
        {GWD_COURSES.map(([t, d]) => (
          <li key={t}><strong>{t}</strong><span>{d}</span></li>
        ))}
      </ul>
    </section>
  )
}

// `like this` in lesson text becomes a code chip.
const Tick = ({ t }) => String(t).split('`').map((x, i) => (i % 2 ? <code key={i} className="lz-code">{x}</code> : x))

// A lesson body: intro text, then sections of steps, commands or plain text.
function CopyBox({ text }) {
  const [done, setDone] = useState(false)
  return (
    <div className="lz-pre">
      <pre>{text}</pre>
      <button type="button" className="lz-copy" onClick={() => { navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1600) }, () => {}) }}>{done ? 'COPIED' : 'COPY'}</button>
    </div>
  )
}

function LessonBody({ lesson }) {
  return (
    <div className="lz-body stack" style={{ gap: 26 }}>
      {lesson.intro && <p className="note" style={{ maxWidth: 640 }}><Tick t={lesson.intro} /></p>}
      {(lesson.sections || []).map((sec) => (
        <div key={sec.h} className="stack" style={{ gap: 10 }}>
          <h4 className="lz-h">{sec.h}</h4>
          {sec.steps && <ol className="lz-steps">{sec.steps.map((t, i) => <li key={i}><Tick t={t} /></li>)}</ol>}
          {sec.commands && (
            <ul className="lz-cmds">
              {sec.commands.map(([c, d]) => <li key={c}><code className="lz-code">{c}</code> <span><Tick t={d} /></span></li>)}
            </ul>
          )}
          {sec.blocks && sec.blocks.map((b, i) => b.t === 'prompt' ? <CopyBox key={i} text={b.x} /> : b.t === 'ul' ? <ul key={i} className="lz-bul">{b.x.map((t, k) => <li key={k}><Tick t={t} /></li>)}</ul> : b.t === 'h' ? <h5 key={i} className="lz-h3">{b.x}</h5> : <p key={i} className="note" style={{ maxWidth: 640 }}><Tick t={b.x} /></p>)}
          {sec.bullets && <ul className="lz-bul">{sec.bullets.map((t, i) => <li key={i}><Tick t={t} /></li>)}</ul>}
          {sec.text && <p className="note" style={{ maxWidth: 640 }}><Tick t={sec.text} /></p>}
        </div>
      ))}
    </div>
  )
}

// One course: cover, blurb, then every lesson grouped by module. Modules fold up so a 50-lesson course stays easy to scan.
function CoursePage({ courseId, onBack, onLesson }) {
  const [state, setState] = useState({ loading: true, course: null, err: '' })
  const [shut, setShut] = useState({})
  useEffect(() => {
    let live = true
    setState({ loading: true, course: null, err: '' })
    api.course(courseId).then((r) => live && setState(r.ok ? { loading: false, course: r.data.course, err: '' } : { loading: false, course: null, err: r.status === 403 ? 'This course is for premium members.' : 'That didn’t load. Try again.' }))
    return () => { live = false }
  }, [courseId])
  const c = state.course
  const mods = c?.modules || []
  const folds = mods.length > 1
  let n = 0
  return (
    <main className="stack" style={{ flex: 1, padding: 'clamp(20px,2.6vw,40px) var(--gx) 96px', gap: 'clamp(16px,2vw,28px)' }}>
      <button type="button" className="lnk" onClick={onBack} style={{ alignSelf: 'flex-start', padding: '14px 18px 14px 0' }}>← GIRLS WHO DESIGN ACCESS</button>
      {state.loading && <p className="note" role="status">Loading…</p>}
      {state.err && <p className="err" role="alert">{state.err}</p>}
      {c && (
        <>
          <div className="lz-head" style={{ padding: 0 }}>
            {c.cover && <img className="lz-cover" src={c.cover} alt="" decoding="async" />}
            <div className="lz-meta stack" style={{ gap: 10 }}>
              <span className="eyebrow">COURSE · {c.tier === 'premium' ? 'PREMIUM' : 'FREE'} · {c.lessons} {c.lessons === 1 ? 'LESSON' : 'LESSONS'}</span>
              <h1 className="disp" style={{ margin: 0, fontSize: 'clamp(40px,min(8.9vw,10vh),104px)', lineHeight: 1 }}>{c.title}</h1>
              {c.blurb && <p className="note"><Tick t={c.blurb} /></p>}
            </div>
          </div>
          <div className="crs-mods stack" style={{ gap: 14 }}>
            {mods.map((m, mi) => {
              const closed = folds && shut[mi]
              return (
                <section key={mi} className="crs-mod">
                  {folds && (
                    <button type="button" className="crs-mh" aria-expanded={!closed} onClick={() => setShut((s) => ({ ...s, [mi]: !s[mi] }))}>
                      <span className="disp">{m.title || `Part ${mi + 1}`}</span>
                      <span className="eyebrow">{m.lessons.length} {m.lessons.length === 1 ? 'LESSON' : 'LESSONS'} {closed ? '＋' : '－'}</span>
                    </button>
                  )}
                  {!closed && (
                    <ol className="crs-ls">
                      {m.lessons.map((l) => {
                        n += 1
                        return (
                          <li key={l.id}>
                            <button type="button" className="crs-l" onClick={() => onLesson(l.id)}>
                              <span className="crs-n">{String(n).padStart(2, '0')}</span>
                              <span className="crs-lt">{l.title}</span>
                              <span className="crs-go" aria-hidden="true">→</span>
                            </button>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                  {closed && (n += m.lessons.length) && null}
                </section>
              )
            })}
          </div>
        </>
      )}
    </main>
  )
}

function LessonPage({ courseId, lessonId, onCourse, onLesson }) {
  const [state, setState] = useState({ loading: true, data: null, err: '' })
  useEffect(() => {
    let live = true
    setState({ loading: true, data: null, err: '' })
    api.lesson(courseId, lessonId).then((r) => live && setState(r.ok ? { loading: false, data: r.data, err: '' } : { loading: false, data: null, err: 'That lesson didn’t load. Try again.' }))
    return () => { live = false }
  }, [courseId, lessonId])
  const d = state.data
  const l = d?.lesson
  return (
    <main className="stack" style={{ flex: 1, padding: 'clamp(20px,2.6vw,40px) var(--gx) 96px', gap: 'clamp(16px,2vw,28px)' }}>
      <button type="button" className="lnk" onClick={onCourse} style={{ alignSelf: 'flex-start', padding: '14px 18px 14px 0' }}>← BACK TO THE COURSE</button>
      {state.loading && <p className="note" role="status">Loading…</p>}
      {state.err && <p className="err" role="alert">{state.err}</p>}
      {l && (
        <>
          <div className="stack" style={{ gap: 10 }}>
            <span className="eyebrow">{l.module ? `${l.module} · ` : ''}LESSON {l.number} OF {l.of}</span>
            <h1 className="disp" style={{ margin: 0, fontSize: 'clamp(36px,min(7.4vw,9vh),88px)', lineHeight: 1 }}>{l.title}</h1>
          </div>
          {l.downloads.length > 0 && (
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              {l.downloads.map((f) => <a key={f.url} className="pbtn lz-btn" href={f.url} download>{f.label.toUpperCase()}</a>)}
            </div>
          )}
          <LessonBody lesson={l} />
          {(d.prev || d.next) && (
            <nav className="crs-pn" aria-label="Lesson navigation">
              {d.prev ? <button type="button" className="crs-l" onClick={() => onLesson(d.prev.id)}><span className="crs-n">←</span><span className="crs-lt">{d.prev.title}</span></button> : <span />}
              {d.next ? <button type="button" className="crs-l" onClick={() => onLesson(d.next.id)}><span className="crs-lt">{d.next.title}</span><span className="crs-n">→</span></button> : <span />}
            </nav>
          )}
        </>
      )}
    </main>
  )
}

// The Girls Who Design dashboard. Locked: two doors. Unlocked: tiles for every prompt pack you can open, then your courses.
// A premium password opens the free things too, so premium members never log in twice.
function GwdArea({ gwd, promptCount, onUnlock, onOpen, onCourse, onLibrary }) {
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState({})
  const unlocked = gwd?.unlocked || { free: false, premium: false }
  const cfg = gwd?.configured || { free: false, premium: false }
  const packs = gwd?.packs || []
  const courses = gwd?.courses || []
  const submit = (tier) => async (pw, clear) => {
    setBusy(tier || 'door')
    setErr((e) => ({ ...e, [tier || 'door']: '' }))
    const r = await onUnlock(pw, tier)
    setBusy('')
    if (r.ok) clear()
    else setErr((e) => ({ ...e, [tier || 'door']: r.data?.error || 'That didn’t work. Try again.' }))
  }
  const freeDoor = (
    <div className="pk pk-gwd gwd-area gwd-door">
      <div className="pk-t">For Free Members, Gain Access</div>
      <div className="pk-d">Free prompt packs and free courses.</div>
      {cfg.free || cfg.premium ? <PasswordForm label="Free members password" busy={busy === 'door'} err={err.door} onSubmit={submit(undefined)} cta="GAIN ACCESS" /> : <p className="note">Not open yet. Check back soon.</p>}
    </div>
  )
  const premiumDoor = (
    <div className="pk pk-gwd gwd-area gwd-door">
      <div className="pk-t">For Premium Members, Gain Access</div>
      <div className="pk-d">Everything free, plus the premium prompt packs and courses.</div>
      {cfg.premium ? <PasswordForm label="Premium members password" busy={busy === 'premium'} err={err.premium} onSubmit={submit('premium')} cta="GAIN ACCESS" /> : <p className="note">Not open yet. Check back soon.</p>}
    </div>
  )
  return (
    <main className="stack" style={{ flex: 1, padding: 'clamp(20px,2.6vw,40px) var(--gx) 96px', gap: 'clamp(16px,2vw,28px)' }}>
      <button type="button" className="lnk" onClick={onLibrary} style={{ alignSelf: 'flex-start', padding: '14px 18px 14px 0' }}>← YOUR PRODUCTS</button>
      <h1 className="disp" style={{ margin: 0, fontSize: 'clamp(40px,min(8.9vw,10vh),104px)', lineHeight: 1 }}>Girls Who Design access</h1>
      <p className="note">{GWD_DESC}</p>
      {!gwd ? (
        <p className="note" role="status">Loading…</p>
      ) : !unlocked.free ? (
        <div className="shelf gwd-shelf">{freeDoor}{premiumDoor}</div>
      ) : (
        <>
          <p className="eyebrow">{unlocked.premium ? 'PREMIUM MEMBER · FREE AND PREMIUM, ALL IN ONE PLACE' : 'FREE MEMBER'}</p>
          <h2 className="disp" style={{ margin: 0, fontSize: 'clamp(30px,4.6vw,56px)', lineHeight: 1 }}>Prompt packs</h2>
          {packs.length ? (
            <div className="shelf">
              {packs.map((p) => (
                <div key={p.id} className="pk pk-live pk-gwd" onClick={() => onOpen(p.id)}>
                  <span className="own">{p.tier === 'premium' ? 'PRO' : 'FREE'}</span>
                  {p.tile.length >= 2 ? (
                    <div className="fan">
                      <img className="fl fl0" style={{ zIndex: 10 }} src={p.tile[0]} alt="" />
                      <img className="fl fl1" style={{ zIndex: 9 }} src={p.tile[1]} alt="" />
                    </div>
                  ) : (
                    <div className="fan"><div className="gwd-ph"><span className="disp">GWD</span></div></div>
                  )}
                  <div className="pk-t">{p.title}</div>
                  <div className="pk-m"><span>{p.count} prompts · {p.tier === 'premium' ? 'Premium' : 'Free'}</span></div>
                  <div className="pk-d">{p.blurb}</div>
                  <button type="button" className="pbtn pb-open">OPEN COLLECTION</button>
                </div>
              ))}
            </div>
          ) : (
            <p className="note">Free prompt packs are landing soon.</p>
          )}
          <h2 className="disp" style={{ margin: '12px 0 0', fontSize: 'clamp(30px,4.6vw,56px)', lineHeight: 1 }}>Courses</h2>
          {courses.length ? (
            <div className="shelf">
              {courses.map((c) => (
                <div key={c.id} className="pk pk-live pk-gwd" onClick={() => onCourse(c.id)}>
                  <span className="own">{c.tier === 'premium' ? 'PRO' : 'FREE'}</span>
                  <div className="fan">{c.cover ? <img className="crs-img" src={c.cover} alt="" loading="lazy" decoding="async" /> : <div className="gwd-ph"><span className="disp">GWD</span></div>}</div>
                  <div className="pk-t">{c.title}</div>
                  <div className="pk-m"><span>{c.lessons} {c.lessons === 1 ? 'lesson' : 'lessons'} · {c.tier === 'premium' ? 'Premium' : 'Free'}</span></div>
                  <div className="pk-d">{c.blurb}</div>
                  <button type="button" className="pbtn pb-open">OPEN COURSE</button>
                </div>
              ))}
            </div>
          ) : (
            <p className="note">Free courses are landing soon.</p>
          )}
          {!unlocked.premium && (
            <>
              <div className="shelf gwd-shelf">{premiumDoor}</div>
              <GwdJoin promptCount={promptCount} />
            </>
          )}
        </>
      )}
    </main>
  )
}

function Gallery({ product, title, backLabel = 'YOUR PRODUCTS', prompts, err, loading, active, filter, setFilter, copied, onCopy, onCustomize, onLibrary, menu, setMenu, chars, setActive, onNew, onEdit, tickFn }) {
  const keys = useMemo(() => {
    const c = {}
    prompts.forEach((p) => (p.tags || []).forEach((t) => (c[t] = (c[t] || 0) + 1)))
    return ['ALL', ...Object.keys(c).filter((t) => c[t] >= 3).sort((a, b) => c[b] - c[a] || a.localeCompare(b))]
  }, [prompts])
  const shown = prompts.filter((p) => filter === 'ALL' || (p.tags || []).includes(filter))
  const note = active ? charText(active) : ''
  const name = active ? active.name.toUpperCase() : 'ADD A CHARACTER'

  const menuRef = useRef(null)
  useEffect(() => {
    if (!menu) return undefined
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false)
    }
    document.addEventListener('click', close, true)
    return () => document.removeEventListener('click', close, true)
  }, [menu, setMenu])

  return (
    <main className="stack" style={{ flex: 1 }}>
      <section className="stack" style={{ padding: '20px var(--gx) 24px', gap: 12 }}>
        <button type="button" className="lnk" onClick={onLibrary} style={{ alignSelf: 'flex-start', padding: '14px 18px 14px 0', position: 'relative', zIndex: 3 }}>← {backLabel}</button>
        <h1 className="disp" style={{ margin: 0, fontSize: product === 'boss' || product.startsWith('gwd') ? 'clamp(40px,8.6vw,124px)' : 'clamp(52px,13.9vw,200px)', lineHeight: 0.85 }}>{title}</h1>
        {PACK_NOTES[product] && <p style={{ margin: '6px 0 0', maxWidth: 720, fontSize: 14, lineHeight: 1.55, color: '#a3a3a3' }}>{PACK_NOTES[product]}</p>}
      </section>

      <section style={{ position: 'sticky', top: 0, zIndex: 20, background: '#000', borderTop: '1px solid #fff', borderBottom: '1px solid #2e2e2e' }}>
        <div className="eyebrow" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px 24px', padding: '10px var(--gx) 0' }}>
          <span>{keys.length > 1 ? 'FILTER BY KEYWORD' : ''}</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px' }}>
            <div ref={menuRef} style={{ position: 'relative', zIndex: 2 }}>
              <button className="who" onClick={() => setMenu(!menu)} aria-label="Choose which character to copy for">
                <span style={{ color: '#a3a3a3' }}>COPYING FOR</span><span style={{ color: '#fff' }}>{name}</span><span style={{ color: '#8a95ff' }}>▾</span>
              </button>
              {menu && (
                <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 6px)', width: 260, maxWidth: '80vw', background: '#000', border: '1px solid #fff' }}>
                  {chars.map((c) => (
                    <button key={c.id} className="mi" onClick={() => { tickFn(520, true); setActive(c.id); setMenu(false) }}>
                      <span style={{ color: c.id === active?.id ? '#8a95ff' : '#4a4a4a' }}>●</span>&nbsp;&nbsp;{c.name.toUpperCase()}
                    </button>
                  ))}
                  <button className="mi" onClick={onNew}>+ NEW CHARACTER</button>
                  {active && <button className="mi" onClick={onEdit} style={{ borderBottom: 0 }}>EDIT {name}</button>}
                </div>
              )}
            </div>
            <span>SHOWING {shown.length} OF {prompts.length}</span>
          </div>
        </div>
        {keys.length > 1 && <Dial keys={keys} value={filter} onPick={setFilter} onTick={tickFn} />}
      </section>

      {loading && <p className="note" style={{ padding: '40px var(--gx)' }} role="status">Loading your prompts…</p>}
      {err && <p className="err" style={{ padding: '40px var(--gx)' }} role="alert">{err}</p>}

      {shown.map((p, i) => {
        const segs = segments(p.prompt, note)
        const isCopied = copied === p.n
        const copy = () => onCopy(p.n, segs.map((s) => s.t).join(''))
        return (
          <article key={p.n} style={{ display: 'flex', flexWrap: 'wrap', borderBottom: '1px solid #2e2e2e' }}>
            <div style={{ flex: '1 1 480px', minWidth: 0, padding: 'clamp(16px,2.2vw,32px) var(--gx)', order: i % 2 === 0 ? 0 : 2, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              {p.image ? <img className="photo" src={'/' + p.image} alt={p.title} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" /> : <div className="nophoto">PHOTO COMING</div>}
            </div>
            <div className="stack" style={{ flex: '1 1 480px', minWidth: 0, padding: 'clamp(16px,2.2vw,32px) var(--gx)', order: 1, justifyContent: 'center', gap: 16 }}>
              <span className="num" style={{ fontSize: 'clamp(64px,6.6vw,96px)', lineHeight: 0.8, color: 'transparent', WebkitTextStroke: '2px #fff' }}>{String(p.n).padStart(2, '0')}</span>
              <h2 className="ital" style={{ margin: 0, fontSize: 'clamp(36px,3.6vw,52px)', lineHeight: 1 }}>{p.title}</h2>
              {p.vibe && <p className="vibe">{p.vibe}</p>}
              <div className="row" style={{ gap: 8 }}>
                <button className="gold" onClick={onCustomize}>CUSTOMIZE THIS PROMPT</button>
                {(p.tags || []).map((t) => (
                  <span key={t} style={{ border: '1px solid #6b6b6b', padding: '5px 12px', fontSize: 11, letterSpacing: '.18em', fontWeight: 700, color: '#d4d4d4' }}>{t}</span>
                ))}
              </div>
              <div className={'pbox' + (isCopied ? ' copied' : '')} role="button" tabIndex={0} onClick={copy} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy() } }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 11, letterSpacing: '.22em', fontWeight: 700 }}>
                  <span>PROMPT{active ? ' · FOR ' + name : ''}</span>
                  <span>{isCopied ? 'COPIED' : 'CLICK TO COPY'}</span>
                </span>
                <div className="sbar pscroll">
                  {segs.map((s, j) => <span key={j} className={s.cls}>{s.t}</span>)}
                </div>
              </div>
            </div>
          </article>
        )
      })}

      <footer style={{ padding: '40px var(--gx)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, fontSize: 12, letterSpacing: '.18em', fontWeight: 700, color: '#a3a3a3' }}>
        <span>{PRODUCT_TITLES[product].toUpperCase()} · {product.startsWith('gwd') ? 'GIRLS WHO DESIGN' : 'A HER.EXE PROMPT PACK'}</span>
        <button className="lnk" onClick={onLibrary}>← BACK TO {backLabel}</button>
        <p style={{ margin: 0, flexBasis: '100%', maxWidth: 640, fontSize: 12, fontWeight: 400, letterSpacing: 0, lineHeight: 1.6, color: '#8a8a8a' }}>Every photo here is AI-generated. Results change from run to run, so treat each prompt as a starting point.</p>
      </footer>
    </main>
  )
}

function Drawer({ chars, editId, form, setForm, onPick, onNew, onSave, onDelete, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.74)' }} />
      <aside role="dialog" aria-label="Your characters" className="sbar stack" style={{ position: 'relative', width: 'min(560px,100%)', height: '100%', background: '#000', borderLeft: '1px solid #fff', padding: '24px clamp(20px,3vw,40px) 40px', gap: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="eyebrow">CUSTOMIZE</span>
          <button className="lnk" onClick={onClose}>CLOSE ✕</button>
        </div>
        <h2 className="disp" style={{ margin: 0, fontSize: 'clamp(40px,5vw,60px)', lineHeight: 1 }}>Your <span className="ital pop">characters.</span></h2>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: '#d4d4d4' }}>Pick who you're writing for, or add someone new. Every prompt you copy carries whoever is selected. No photos needed. You'll upload your reference photo in your own AI tool.</p>
        <div className="row" style={{ gap: 8 }}>
          {chars.map((c) => <button key={c.id} className={'pill' + (c.id === editId ? ' on' : '')} onClick={() => onPick(c)}>{c.name}</button>)}
          <button className={'pill' + (editId ? '' : ' on')} onClick={onNew}>+ NEW</button>
        </div>
        <CharFields form={form} setForm={setForm} />
        <Preview form={form} big />
        <div className="row" style={{ gap: '12px 28px' }}>
          <button className="solid" onClick={onSave} style={{ padding: '18px 28px', fontSize: 13 }}>SAVE CHARACTER</button>
          <button className="lnk" onClick={onClose}>CANCEL</button>
          {editId && <button className="lnk" onClick={onDelete} style={{ color: '#a3a3a3' }}>DELETE THIS CHARACTER</button>}
        </div>
      </aside>
    </div>
  )
}

// ── /members/verify: turns the emailed link into a session ───────────────────────────
function Verify() {
  const [state, setState] = useState('working')
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('t')
    if (!token) {
      setState('bad')
      return
    }
    api.verify(token).then((r) => {
      if (r.ok) window.location.replace('/members')
      else setState('bad')
    })
  }, [])
  return (
    <div className="app">
      <main className="fit stack" style={{ flex: 1, padding: 'var(--gx)', justifyContent: 'center', alignItems: 'flex-start', gap: 20 }}>
        <Mark />
        {state === 'working' ? (
          <h1 className="disp sn-h">Letting <span className="ital pop">you</span> in…</h1>
        ) : (
          <>
            <h1 className="disp sn-h">That link <span className="ital pop">didn't</span> work.</h1>
            <p className="note">It has expired or was already used. Links last 30 minutes and work once. Grab a fresh one.</p>
            <a className="solid" href="/members" style={{ padding: '16px 28px', fontSize: 13, textDecoration: 'none' }}>GET A NEW LINK →</a>
          </>
        )}
      </main>
    </div>
  )
}

// ── the app ──────────────────────────────────────────────────────────────────────────
function Members() {
  const [me, setMe] = useState(undefined) // undefined loading, null signed out, object signed in
  const [notReady, setNotReady] = useState(false)
  const [screen, setScreen] = useState('login')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [loginErr, setLoginErr] = useState('')
  const [signup, setSignup] = useState(false) // the "Coming from Girls Who Design? Sign up here." view of the login page
  const [chars, setChars] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [sound, setSound] = useState(true)
  const [drawer, setDrawer] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(BLANK)
  const [menu, setMenu] = useState(false)
  const [filter, setFilter] = useState('ALL')
  const [copied, setCopied] = useState(null)
  const [product, setProduct] = useState('unposed')
  const [packs, setPacks] = useState({})
  const [packState, setPackState] = useState({ loading: false, err: '' })
  const [courseId, setCourseId] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [gwd, setGwd] = useState(null) // Girls Who Design door status (null until loaded)
  const [buying, setBuying] = useState(false)
  const [buyErr, setBuyErr] = useState('')
  const [unlocking, setUnlocking] = useState(false)
  const copyTimer = useRef(0)

  const tickFn = useCallback((f, long) => beep(sound, f, long), [sound])
  const active = chars.find((c) => c.id === activeId) || null
  const top = () => window.scrollTo(0, 0)
  const go = (s) => {
    setMenu(false)
    setScreen(s)
    top()
  }

  const apply = useCallback((d, first) => {
    setMe(d)
    setChars(d.characters || [])
    setActiveId(d.active || null)
    setSound(d.sound !== false)
    if (first) setScreen(d.owned.length && !(d.characters || []).length ? 'setup' : 'library')
  }, [])

  useEffect(() => {
    api.me().then((r) => {
      if (r.ok) apply(r.data, true)
      else {
        setMe(null)
        if (r.status === 503) setNotReady(true)
      }
    })
  }, [apply])

  // Back from Stripe: the webhook may land a few seconds after the redirect, so wait for it.
  useEffect(() => {
    if (!me || new URLSearchParams(window.location.search).get('bought') !== 'unposed' || me.owned.includes('unposed')) return undefined
    setUnlocking(true)
    let n = 0
    const t = setInterval(async () => {
      n += 1
      const r = await api.me()
      if (r.ok && r.data.owned.includes('unposed')) {
        clearInterval(t)
        setUnlocking(false)
        window.history.replaceState(null, '', '/members')
        apply(r.data, true)
      } else if (n >= 15) {
        clearInterval(t)
        setUnlocking(false)
        setBuyErr('Payment went through but your pack is still unlocking. Give it a minute and refresh, or check your email for the access link.')
      }
    }, 2000)
    return () => clearInterval(t)
  }, [me, apply])

  // load the prompts when a gallery opens
  const prompts = packs[product] || []
  useEffect(() => {
    if (screen !== 'gallery' || packs[product]) return
    setPackState({ loading: true, err: '' })
    api.pack(product).then((r) => {
      if (r.ok) {
        setPacks((x) => ({ ...x, [product]: r.data.prompts }))
        setPackState({ loading: false, err: '' })
      } else setPackState({ loading: false, err: r.status === 401 ? 'Your session ended. Sign in again.' : r.status === 403 && product.startsWith('gwd') ? 'That area is locked. Go back and enter the password.' : 'Couldn’t load your prompts. Refresh and try again.' })
    })
  }, [screen, product, packs])

  const save = (next) => {
    const c = next.chars ?? chars
    const a = next.active === undefined ? activeId : next.active
    const s = next.sound ?? sound
    api.profile({ characters: c, active: a, sound: s })
  }

  const send = async (e) => {
    e.preventDefault()
    setSending(true)
    setLoginErr('')
    const r = await api.login(email)
    setSending(false)
    if (r.ok) setScreen('sent')
    else setLoginErr(r.data?.error || 'We couldn’t send that. Try again.')
  }

  const signOut = async () => {
    await api.logout()
    window.location.replace('/members')
  }

  const copy = (n, text) => {
    try {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {})
      else {
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
    } catch {
      /* clipboard blocked */
    }
    tickFn(520, true)
    setCopied(n)
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(null), 1800)
  }

  const openDrawer = (asNew) => {
    setMenu(false)
    setDrawer(true)
    if (asNew || !active) {
      setEditId(null)
      setForm(BLANK)
    } else {
      setEditId(active.id)
      setForm({ name: active.name, traits: active.traits, hair: active.hair, eyes: active.eyes, unique: active.unique })
    }
  }

  const saveChar = () => {
    const rec = { id: editId || newId(), name: clean(form.name) || 'My character', traits: form.traits || '', hair: form.hair || '', eyes: form.eyes || '', unique: form.unique || '' }
    const next = editId ? chars.map((c) => (c.id === editId ? rec : c)) : [...chars, rec]
    setChars(next)
    setActiveId(rec.id)
    setEditId(rec.id)
    setDrawer(false)
    tickFn(520, true)
    save({ chars: next, active: rec.id })
    if (screen === 'setup') go('library')
  }

  const deleteChar = () => {
    const left = chars.filter((c) => c.id !== editId)
    const nx = left[0] || null
    setChars(left)
    setActiveId(nx ? nx.id : null)
    setEditId(nx ? nx.id : null)
    setForm(nx ? { name: nx.name, traits: nx.traits, hair: nx.hair, eyes: nx.eyes, unique: nx.unique } : BLANK)
    save({ chars: left, active: nx ? nx.id : null })
  }

  // Buying happens on the sales page, so there's one place to land and one checkout.
  const buy = () => window.location.assign('/unposed')

  // Girls Who Design: load which doors are open whenever someone is signed in (the library tile shows UNLOCKED), and after a try.
  useEffect(() => {
    if (!me) return
    api.gwd().then((r) => r.ok && setGwd(r.data))
  }, [me])
  const unlockGwd = async (password, tier) => {
    const r = await api.gwdUnlock(password, tier)
    if (r.ok) {
      setGwd(r.data)
      tickFn(520, true)
    }
    return r
  }

  const openPack = (id) => {
    if (id === 'gwd') return go('gwd')
    setProduct(id)
    setFilter('ALL')
    go('gallery')
  }

  if (me === undefined) return <div className="app" />

  const body = (() => {
    if (!me) {
      if (notReady) return <main className="fit stack" style={{ flex: 1, padding: 'var(--gx)', justifyContent: 'center', gap: 16 }}><Mark /><h1 className="disp sn-h">Back <span className="ital pop">soon.</span></h1><p className="note">The members area isn't switched on yet. Check back shortly.</p></main>
      return screen === 'sent' ? <Sent email={email} onBack={() => setScreen('login')} /> : <Login email={email} setEmail={setEmail} busy={sending} err={loginErr} onSend={send} signup={signup} onToggle={() => { setSignup(!signup); setLoginErr('') }} />
    }
    const showNav = ['library', 'gallery', 'gwd', 'course', 'lesson'].includes(screen)
    return (
      <>
        {showNav && <Header me={me} sound={sound} onSound={() => { setSound(!sound); save({ sound: !sound }) }} onLibrary={() => go('library')} onCharacters={() => openDrawer(false)} onSignOut={signOut} />}
        {screen === 'setup' && <Setup form={form} setForm={setForm} onSave={saveChar} onSkip={() => go('library')} />}
        {screen === 'library' && (
          <Library me={me} counts={me.counts} gwdOpen={Boolean(gwd?.unlocked?.free)} buying={buying} buyErr={buyErr} unlocking={unlocking} onOpen={openPack} onBuy={buy} />
        )}
        {screen === 'gwd' && <GwdArea gwd={gwd} promptCount={me.counts?.gwd || 0} onUnlock={unlockGwd} onOpen={openPack} onCourse={(id) => { setCourseId(id); go('course') }} onLibrary={() => go('library')} />}
        {screen === 'course' && <CoursePage courseId={courseId} onBack={() => go('gwd')} onLesson={(id) => { setLessonId(id); go('lesson') }} />}
        {screen === 'lesson' && <LessonPage courseId={courseId} lessonId={lessonId} onCourse={() => go('course')} onLesson={(id) => { setLessonId(id); top() }} />}
        {screen === 'gallery' && (
          <Gallery product={product} title={PRODUCT_TITLES[product] || gwd?.packs?.find((x) => x.id === product)?.title || ''} backLabel={product.startsWith('gwd') ? 'GIRLS WHO DESIGN ACCESS' : 'YOUR PRODUCTS'} prompts={prompts} err={packState.err} loading={packState.loading} active={active} filter={filter} setFilter={setFilter} copied={copied} onCopy={copy}
            onCustomize={() => openDrawer(false)} onLibrary={() => go(product.startsWith('gwd') ? 'gwd' : 'library')} menu={menu} setMenu={setMenu} chars={chars} setActive={(id) => { setActiveId(id); save({ active: id }) }}
            onNew={() => openDrawer(true)} onEdit={() => openDrawer(false)} tickFn={tickFn} />
        )}
        {showNav && <LoveNote />}
        {drawer && (
          <Drawer chars={chars} editId={editId} form={form} setForm={setForm} onClose={() => setDrawer(false)} onSave={saveChar} onDelete={deleteChar}
            onNew={() => { setEditId(null); setForm(BLANK) }}
            onPick={(c) => { setEditId(c.id); setActiveId(c.id); setForm({ name: c.name, traits: c.traits, hair: c.hair, eyes: c.eyes, unique: c.unique }) }} />
        )}
      </>
    )
  })()

  return <div className="app">{body}</div>
}

export default function App() {
  return window.location.pathname.startsWith('/members/verify') ? <Verify /> : <Members />
}
