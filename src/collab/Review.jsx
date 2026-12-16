import React, { useEffect, useState } from 'react'
import { HERO, EVENT, PHOTO_OPS } from './content'
import GlassPage from './GlassPage'

const KEY = 'collab-admin-key'
const TABS = ['pending', 'approved', 'waitlist', 'rejected']

export default function Review() {
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) || '')
  const [apps, setApps] = useState(null)
  const [tab, setTab] = useState('pending')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)

  async function load(k = key) {
    setError('')
    const res = await fetch('/api/collab-review', { headers: { authorization: 'Bearer ' + k } })
    const data = await res.json().catch(() => ({}))
    if (data.preview) return setPreview(true)
    if (!res.ok) {
      sessionStorage.removeItem(KEY)
      setApps(null)
      return setError(data.error || 'Couldn\'t load.')
    }
    sessionStorage.setItem(KEY, k)
    setApps(data.apps)
  }

  useEffect(() => { if (key) load() }, [])

  async function decide(app, status, note) {
    const res = await fetch('/api/collab-review', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({ id: app.id, status, note }),
    })
    if (!res.ok) return setError('That didn\'t save. Refresh and try again.')
    setApps((list) => list.map((a) => (a.id === app.id ? { ...a, status, review_note: note } : a)))
  }

  // Lounge bits for approved guests: photo ops and their private lounge link (api/lounge-admin.js).
  async function lounge(action, body) {
    const res = await fetch('/api/lounge-admin', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...body }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { setError(data.error || 'That didn\'t save. Refresh and try again.'); return null }
    if (action === 'photo_ops') setApps((list) => list.map((a) => (a.id === body.id ? { ...a, photo_ops: body.ops } : a)))
    if (action === 'mint_link') setApps((list) => list.map((a) => (a.id === body.id ? { ...a, lounge_key_at: data.issued_at } : a)))
    return data
  }

  if (preview) {
    return (
      <GlassPage photo="review" img={HERO.review} eyebrow="Door list" lines={['The door list']}>
      <main className="cx-shell wide">
        <section className="cx-card"><h1 className="cx-title">Review</h1>
          <p className="cx-lede sm">Supabase isn't connected yet, so there's nothing to review. See COLLAB.md for setup.</p>
        </section>
      </main>
      </GlassPage>
    )
  }

  if (!apps) {
    return (
      <GlassPage photo="review" img={HERO.review} eyebrow="Door list" lines={['The door list']}>
      <main className="cx-shell">
        <form className="cx-card" onSubmit={(e) => { e.preventDefault(); load() }}>
          <p className="cx-eyebrow">{EVENT.name}</p>
          <h1 className="cx-title">Door list</h1>
          <div className="cx-field">
            <label className="cx-label" htmlFor="k">Admin key</label>
            <input id="k" className="cx-input" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="current-password" />
          </div>
          <p className="cx-error" role="alert">{error}</p>
          <div className="cx-nav"><button className="cx-btn">Open the list</button></div>
        </form>
      </main>
      </GlassPage>
    )
  }

  const count = (s) => apps.filter((a) => a.status === s).length
  const shown = apps.filter((a) => a.status === tab)

  return (
    <GlassPage photo="review" img={HERO.review} eyebrow="Door list" lines={[`${apps.length} RSVPs`]}
      nav={<a className="gx-tab-link" href="/collab/backstage">Backstage</a>}>
    <main className="cx-shell wide">
      <header className="cx-review-head">
        <div>
          <p className="cx-eyebrow">{EVENT.name} · Door list</p>
          <h1 className="cx-title">{apps.length} RSVPs</h1>
        </div>
        <p className="cx-cap">
          {count('approved')} going
        </p>
        <a className="cx-btn sm ghost" href="/collab/backstage">Backstage</a>
      </header>
      <nav className="cx-tabs">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t} ({count(t)})</button>
        ))}
      </nav>
      <p className="cx-error" role="alert">{error}</p>
      {!shown.length && <p className="cx-lede sm">Nothing here.</p>}
      <div className="cx-apps">
        {shown.map((a) => <AppCard key={a.id} app={a} onDecide={decide} onLounge={lounge} />)}
      </div>
    </main>
    </GlassPage>
  )
}

function AppCard({ app: a, onDecide, onLounge }) {
  const [note, setNote] = useState(a.review_note || '')
  const [loungeUrl, setLoungeUrl] = useState('')
  const ops = a.photo_ops || []
  const mint = async () => {
    if (a.lounge_key_at && !confirm(`Make a new lounge link for ${a.character_name}? The old one stops working.`)) return
    const r = await onLounge('mint_link', { id: a.id })
    if (r?.url) setLoungeUrl(r.url)
  }
  const [copied, setCopied] = useState('')
  const copy = async (label, text) => {
    await navigator.clipboard.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(''), 1500)
  }
  const comfort = a.comfort.join(', ').replace(/-/g, ' ')
  const outfit = a.outfit_choice === 'pick' ? a.outfit_vibe : a.outfit_choice === 'own' ? 'Own outfit (see photo)' : 'Stylist\'s choice'

  return (
    <article className="cx-app">
      <div className="cx-app-photos">
        {a.refs.map((u, i) => (
          <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`${a.character_name} reference ${i + 1}`} loading="lazy" /></a>
        ))}
        {a.outfit && <a href={a.outfit} target="_blank" rel="noreferrer" className="outfit"><img src={a.outfit} alt="Outfit reference" loading="lazy" /></a>}
      </div>
      <div className="cx-app-body">
        <h2 className="cx-h2">{a.character_name} <a href={`https://instagram.com/${a.character_ig}`} target="_blank" rel="noreferrer">@{a.character_ig}</a></h2>
        <p className="cx-fine">
          From {a.applicant_name} (@{a.applicant_ig}, {a.email}) on {new Date(a.created_at).toLocaleString('en-GB')}
        </p>
        <p><em>{a.bio}</em></p>
        <dl className="cx-dl">
          <dt>Personality</dt><dd>{a.personality || '-'}</dd>
          <dt>Style</dt><dd>{a.style || '-'}</dd>
          <dt>Hair / eyes / skin</dt><dd>{a.hair} / {a.eyes} / {a.skin}</dd>
          <dt>Signature</dt><dd>{a.signature || '-'}</dd>
          <dt>She NEVER</dt><dd>{a.rules_never || '-'}</dd>
          <dt>She ALWAYS</dt><dd>{a.rules_always || '-'}</dd>
          <dt>Outfit</dt><dd>{outfit}{a.outfit_notes ? `. ${a.outfit_notes}` : ''}</dd>
          <dt>Knows Kate</dt><dd>{a.knows_kate}{a.story ? `. ${a.story}` : ''}</dd>
          <dt>At midnight</dt><dd>{a.midnight_plan || '-'}</dd>
          <dt>Photo comfort</dt><dd>{comfort}</dd>
          <dt>Opt-ins</dt>
          <dd>
            {[a.reel_opt_in && 'Making a reel', a.future_events && 'Future events', a.sponsored_looks && 'Open to sponsored looks']
              .filter(Boolean).join(', ') || 'None'}
          </dd>
        </dl>
        {a.status === 'approved' && (
          <div className="cx-field">
            <span className="cx-label">Photo ops</span>
            <div className="cx-chips">
              {PHOTO_OPS.map(([k, n]) => (
                <button key={k} type="button" className={'cx-chip' + (ops.includes(k) ? ' on' : '')} aria-pressed={ops.includes(k)}
                  onClick={() => onLounge('photo_ops', { id: a.id, ops: ops.includes(k) ? ops.filter((o) => o !== k) : [...ops, k] })}>{n}</button>
              ))}
            </div>
            <p className="cx-fine">
              Lounge link: {loungeUrl ? 'ready, and it’s in the email below. Copy it now, it’s only shown once.' : a.lounge_key_at ? 'sent ' + new Date(a.lounge_key_at).toLocaleDateString('en-GB') : 'not made yet'}
            </p>
          </div>
        )}
        <textarea className="cx-input" rows={2} placeholder="Private note (only you see this)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="cx-actions">
          <button className="cx-btn sm" onClick={() => onDecide(a, 'approved', note)} disabled={a.status === 'approved'}>Approve</button>
          <button className="cx-btn sm ghost" onClick={() => onDecide(a, 'waitlist', note)} disabled={a.status === 'waitlist'}>Waitlist</button>
          <button className="cx-btn sm ghost" onClick={() => onDecide(a, 'rejected', note)} disabled={a.status === 'rejected'}>Remove</button>
          <button className="cx-btn sm ghost" onClick={() => copy('brief', brief(a))}>{copied === 'brief' ? 'Copied' : 'Copy character brief'}</button>
          {a.status === 'approved' && (
            <button className="cx-btn sm ghost" onClick={mint}>{a.lounge_key_at || loungeUrl ? 'New lounge link' : 'Make lounge link'}</button>
          )}
          {a.status !== 'pending' && (
            <button className="cx-btn sm ghost" onClick={() => copy('email', email(a, loungeUrl))}>{copied === 'email' ? 'Copied' : 'Copy email'}</button>
          )}
        </div>
      </div>
    </article>
  )
}

// A paste-ready block for the PrettyGens vault.
const brief = (a) => `${a.character_name} (@${a.character_ig})
${a.bio}
Personality: ${a.personality}
Style: ${a.style}
Hair: ${a.hair}
Eyes: ${a.eyes}
Skin: ${a.skin}
Signature details: ${a.signature}
She NEVER: ${a.rules_never}
She ALWAYS: ${a.rules_always}
Outfit: ${a.outfit_choice === 'pick' ? a.outfit_vibe : a.outfit_choice === 'own' ? 'own outfit ref' : "stylist's choice"} ${a.outfit_notes}
Knows Kate: ${a.knows_kate}. ${a.story}
Midnight: ${a.midnight_plan}
Photo comfort: ${a.comfort.join(', ')}`

const email = (a, loungeUrl) => {
  if (a.status === 'approved') {
    return `Subject: You're on the list for ${EVENT.name}

Hi ${a.applicant_name},

${a.character_name} is in. Welcome to ${EVENT.name}, ${EVENT.presenter.toLowerCase()}.

Your private guest lounge: ${loungeUrl || '[click "Make lounge link" on the door list, then copy this email again]'}
That's where you'll see your photo ops, meet the other guests, pair up for shots and approve every photo before it posts. The link is just for you, so please don't share it.

The guest kit is here: ${location.origin}/collab/kit
${a.reel_opt_in ? 'That page has the venue kit, Kate\'s cameo pack and the drop window for your arrival reel.\n' : ''}Your hostess is Kate Francis, and the hashtag for the night is ${EVENT.hashtag}.

What happens next:
- 23 to 28 December: we make the photos from your refs and house rules.
- 29 to 30 December: you approve your slides in the lounge. Nothing posts without your yes, and you can pull any photo, any time.
- 31 December: midnight, we go live.
- 1 January: red carpet roundup and superlatives.

Make sure @${a.character_ig} is a public account so it can be added as a collaborator.

See you on the carpet,
The her.exe team`
  }
  if (a.status === 'waitlist') {
    return `Subject: ${EVENT.name}: you're on the waitlist

Hi ${a.applicant_name},

We loved ${a.character_name}, and the list filled up fast. She's first in line if a spot opens before 23 December, and you'll hear from us either way.

The her.exe team`
  }
  return `Subject: ${EVENT.name}

Hi ${a.applicant_name},

Thank you for RSVPing ${a.character_name}. We can't fit her in this time. The guest list is capped at ${EVENT.guestCap}, and we had to make some hard calls.
${a.future_events ? '\nYou asked to hear about future her.exe events, so you\'ll be first to know about the next one.\n' : ''}
Your reference photos are deleted after the event and were never used for anything else.

The her.exe team`
}
