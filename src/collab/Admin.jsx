import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EVENT, LABELS } from './event'
import { adminList, adminPatch, preview } from './api'
import { Btn, Icon, PreviewBadge, Wordmark } from './ui'

const KEY = 'herexe-collab-admin-key'
const TABS = [
  ['all', 'All'],
  ['pending', 'Pending'],
  ['shortlist', 'Shortlist'],
  ['accepted', 'Accepted'],
  ['declined', 'Declined'],
]
const STATUS_LABEL = { pending: 'Pending', shortlist: 'Shortlist', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn' }

const getKey = () => {
  try {
    return sessionStorage.getItem(KEY) || ''
  } catch {
    return ''
  }
}
const saveKey = (k) => {
  try {
    k ? sessionStorage.setItem(KEY, k) : sessionStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

const ago = (iso) => {
  if (!iso) return ''
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return m + 'm ago'
  const h = Math.round(m / 60)
  if (h < 48) return h + 'h ago'
  return Math.round(h / 24) + 'd ago'
}

const relation = (a) => (a?.story?.relation === 'other' ? a.story.relationOther : LABELS.relation[a?.story?.relation] || '')

// ── Copy helpers: emails and the PrettyGens brief ─────────────

function inviteEmail(r) {
  const a = r.answers || {}
  const name = r.character_name
  const reel = a.extras?.reel === 'yes' || a.extras?.reel === 'maybe'
  const lines = [
    `Hi ${r.creator_name},`,
    '',
    `${name} is on the list for ${EVENT.name}, Kate Francis’s New Year’s Eve party.`,
    '',
    r.headliner
      ? `${name} is one of the ${EVENT.headliners} headline guests on the midnight carousel, so you’ll get a collaborator invite on Instagram when it posts. Make sure @${r.character_handle} is still public.`
      : `${name} will be tagged on the midnight carousel and gets their own photo booth collab post on New Year’s Day.`,
    '',
    'What happens next:',
    `- I generate ${name}’s shots from your references and house rules.`,
    `- You get your slides to approve on ${EVENT.approveLabel}. Anything you don’t like doesn’t go up.`,
  ]
  if (reel) {
    lines.push(
      '- Your venue kit and Kate’s cameo pack: [LINK]. Please cut in the cameo clips instead of generating Kate yourself, so she stays consistent.',
      '- Reel drop window: [TIME] on New Year’s Eve. Label it as AI, and add Kate as a collaborator if you want her audience on it.',
    )
  }
  lines.push('', 'Reply to this email with any questions.', '', 'Allie', 'her.exe')
  return { subject: `${name} is on the list for ${EVENT.name}`, body: lines.join('\n') }
}

function declineEmail(r) {
  const a = r.answers || {}
  const lines = [
    `Hi ${r.creator_name},`,
    '',
    `Thank you for RSVPing ${r.character_name} to ${EVENT.name}. I couldn’t fit everyone this time, and ${r.character_name} didn’t make this list.`,
  ]
  if (a.extras?.futureEvents) lines.push('', 'You asked to hear about future her.exe events, so you’ll be one of the first to know when the next one opens.')
  lines.push('', 'Thanks for wanting to come. Really.', '', 'Allie', 'her.exe')
  return { subject: `About ${EVENT.name}`, body: lines.join('\n') }
}

function brief(r) {
  const a = r.answers || {}
  const L = (label, v) => (v ? `${label}: ${v}` : null)
  return [
    `${r.character_name} (@${r.character_handle})${r.headliner ? ' · HEADLINER' : ''}`,
    L('Bio', a.character?.bio),
    L('Personality', a.character?.personality),
    L('Style', a.character?.style),
    '',
    L('Hair', a.look?.hair),
    L('Eyes', a.look?.eyes),
    L('Skin', a.look?.skin),
    L('Signature details', a.look?.signature),
    L('NEVER', a.rules?.never),
    L('ALWAYS', a.rules?.always),
    '',
    L('Outfit', [LABELS.outfit[a.outfit?.choice], a.outfit?.notes].filter(Boolean).join(' · ')),
    'Dress code: black, silver, one hit of hot pink or cherry red',
    L('With Kate', relation(a)),
    L('Comfortable with', (a.story?.comfort || []).map((c) => LABELS.comfort[c]).join(', ')),
    L('At midnight', a.story?.midnight),
    L('Arrival reel', LABELS.reel[a.extras?.reel]),
    `References: ${(r.photos || []).filter((p) => p.kind === 'ref').length} photos${(r.photos || []).some((p) => p.kind === 'outfit') ? ' + outfit' : ''}`,
  ]
    .filter((x) => x !== null)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
}

// ── Page ──────────────────────────────────────────────────────

export default function Admin({ status }) {
  const [key, setKey] = useState(status.live ? getKey() : 'preview')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('all')
  const [openId, setOpenId] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let meta = document.querySelector('meta[name=robots]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'robots'
      document.head.appendChild(meta)
    }
    meta.content = 'noindex'
    document.title = `Guest list · ${EVENT.name} · her.exe`
  }, [])

  const load = useCallback(async () => {
    if (!key) return
    setLoading(true)
    setError(null)
    try {
      setRows(status.live ? await adminList(key) : await preview.list())
    } catch (err) {
      if (err.status === 401) {
        saveKey('')
        setKey('')
      }
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [key, status.live])

  useEffect(() => {
    load()
  }, [load])

  const patch = async (p) => {
    setError(null)
    try {
      const row = status.live ? await adminPatch(key, p) : await preview.patch(p)
      setRows((list) => list.map((r) => (r.id === row.id ? { ...r, ...row } : r)))
    } catch (err) {
      setError(err.message)
    }
  }

  if (!key) return <KeyGate error={error} onKey={(k) => (saveKey(k), setKey(k))} />

  const all = rows || []
  const count = (s) => all.filter((r) => r.status === s).length
  const accepted = count('accepted')
  const headliners = all.filter((r) => r.headliner).length
  const reels = all.filter((r) => r.status === 'accepted' && ['yes', 'maybe'].includes(r.answers?.extras?.reel)).length
  const shown = tab === 'all' ? all.filter((r) => r.status !== 'withdrawn') : all.filter((r) => r.status === tab)
  const open = all.find((r) => r.id === openId)

  return (
    <div className="admin">
      <header className="admin-top">
        <Wordmark />
        <div className="admin-title">
          <span className="eyebrow">Guest list</span>
          <strong>{EVENT.name}</strong>
        </div>
        <div className="admin-actions">
          {!status.live && <PreviewBadge />}
          <button type="button" className="text-btn" onClick={load} disabled={loading}>
            <Icon name="refresh" /> {loading ? 'Loading' : 'Refresh'}
          </button>
          {status.live && (
            <button type="button" className="text-btn" onClick={() => (saveKey(''), setKey(''))}>
              Lock
            </button>
          )}
        </div>
      </header>

      <section className="stats" aria-label="Counts">
        <Stat label="Pending" value={count('pending')} />
        <Stat label="Shortlist" value={count('shortlist')} />
        <Stat label="Accepted" value={accepted} of={EVENT.capacity} warn={accepted > EVENT.capacity} />
        <Stat label="Headliners" value={headliners} of={EVENT.headliners} />
        <Stat label="Reels coming" value={reels} />
      </section>

      <nav className="admin-tabs" aria-label="Filter">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)} aria-pressed={tab === id}>
            {label}
            <span>{id === 'all' ? all.filter((r) => r.status !== 'withdrawn').length : count(id)}</span>
          </button>
        ))}
      </nav>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {rows && !shown.length && (
        <div className="admin-empty">
          <p>{all.length ? 'Nobody in this pile.' : 'No RSVPs yet. Send people to herexe.com/collab.'}</p>
        </div>
      )}

      <ul className="cards">
        {shown.map((r) => {
          const cover = (r.photos || []).find((p) => p.kind === 'ref')
          return (
            <li key={r.id}>
              <button type="button" className={'card status-' + r.status} onClick={() => setOpenId(r.id)}>
                <span className="card-img">{cover?.url ? <img src={cover.url} alt="" loading="lazy" /> : <span>No photo</span>}</span>
                <span className="card-body">
                  <span className="card-tags">
                    <span className={'tag tag-' + r.status}>{STATUS_LABEL[r.status]}</span>
                    {r.headliner && (
                      <span className="tag tag-headliner">
                        <Icon name="star" /> Headliner
                      </span>
                    )}
                  </span>
                  <strong className="card-name">{r.character_name}</strong>
                  <span className="card-meta">@{r.character_handle}</span>
                  <span className="card-meta">
                    {relation(r.answers)} · reel: {LABELS.reel[r.answers?.extras?.reel] || '?'}
                  </span>
                  <span className="card-meta faint">
                    by {r.creator_name} · {ago(r.submitted_at)}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {!status.live && all.length > 0 && (
        <p className="fine admin-foot">
          Preview mode: these RSVPs only live in this browser.{' '}
          <button type="button" className="link-btn" onClick={() => (preview.clear(), load())}>
            Clear them
          </button>
        </p>
      )}

      {open && <Detail row={open} onClose={() => setOpenId(null)} onPatch={patch} headlinersFull={headliners >= EVENT.headliners} />}
    </div>
  )
}

function Stat({ label, value, of, warn }) {
  return (
    <div className={'stat' + (warn ? ' warn' : '')}>
      <span className="eyebrow">{label}</span>
      <strong>
        {value}
        {of !== undefined && <small> / {of}</small>}
      </strong>
    </div>
  )
}

function KeyGate({ onKey, error }) {
  const [value, setValue] = useState('')
  return (
    <div className="admin gate">
      <form
        className="gate-card"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) onKey(value.trim())
        }}
      >
        <Wordmark />
        <h1 className="q-title">Guest list</h1>
        <p className="q-help">Enter the review key you set as COLLAB_ADMIN_KEY in Vercel. It stays in this tab only.</p>
        <label className="field">
          <span className="field-label">Review key</span>
          <input type="password" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="current-password" />
        </label>
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        <Btn tone="ink" leading="key" type="submit">
          Open the list
        </Btn>
      </form>
    </div>
  )
}

function Detail({ row: r, onClose, onPatch, headlinersFull }) {
  const a = r.answers || {}
  const [notes, setNotes] = useState(r.admin_notes || '')
  const [copied, setCopied] = useState(null)
  const panel = useRef(null)

  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => setNotes(r.admin_notes || ''), [r.id])
  useEffect(() => {
    const prev = document.activeElement
    panel.current?.focus()
    const esc = (e) => e.key === 'Escape' && closeRef.current()
    addEventListener('keydown', esc)
    document.documentElement.classList.add('locked')
    return () => {
      removeEventListener('keydown', esc)
      document.documentElement.classList.remove('locked')
      prev?.focus?.()
    }
  }, [])

  const copy = async (label, text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      setCopied('Copy failed')
    }
  }
  const mail = ({ subject, body }) => `mailto:${r.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

  const set = (status) => onPatch({ id: r.id, status })
  const rows = [
    ['Creator', `${r.creator_name} · @${r.creator_handle} · ${r.email}`],
    ['Bio', a.character?.bio],
    ['Personality', a.character?.personality],
    ['Style', a.character?.style],
    ['Hair', a.look?.hair],
    ['Eyes', a.look?.eyes],
    ['Skin', a.look?.skin],
    ['Signature', a.look?.signature],
    ['Never', a.rules?.never],
    ['Always', a.rules?.always],
    ['Outfit', [LABELS.outfit[a.outfit?.choice], a.outfit?.notes].filter(Boolean).join(' · ')],
    ['With Kate', relation(a)],
    ['At midnight', a.story?.midnight],
    ['Photo comfort', (a.story?.comfort || []).map((c) => LABELS.comfort[c]).join(', ')],
    ['Arrival reel', LABELS.reel[a.extras?.reel]],
    ['Future events', a.extras?.futureEvents ? 'Yes, invite them' : 'No'],
    ['Sponsored looks', a.extras?.sponsoredLooks ? 'Open to it' : 'No'],
    ['Anything else', a.extras?.anythingElse],
  ].filter(([, v]) => v)

  return (
    <div className="drawer-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={r.character_name} tabIndex={-1} ref={panel}>
        <div className="drawer-head">
          <div>
            <span className={'tag tag-' + r.status}>{STATUS_LABEL[r.status]}</span>
            <h2 className="serif-l">{r.character_name}</h2>
            <a className="text-btn" href={`https://instagram.com/${r.character_handle}`} target="_blank" rel="noreferrer noopener">
              @{r.character_handle} <Icon name="external" />
            </a>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <ul className="drawer-photos">
          {(r.photos || []).map((p, i) => (
            <li key={p.path}>
              {p.url ? (
                <a href={p.url} target="_blank" rel="noreferrer noopener" aria-label={`Open ${p.kind === 'outfit' ? 'outfit' : 'reference ' + (i + 1)} full size`}>
                  <img src={p.url} alt="" loading="lazy" />
                </a>
              ) : (
                <span className="no-img">Missing</span>
              )}
              {p.kind === 'outfit' && <span className="photo-tag">Outfit</span>}
            </li>
          ))}
        </ul>

        <div className="drawer-status">
          <Btn tone={r.status === 'accepted' ? 'ink' : 'lime'} leading="check" type="button" onClick={() => set('accepted')} disabled={r.status === 'accepted'}>
            Accept
          </Btn>
          <Btn tone="outline" type="button" onClick={() => set('shortlist')} disabled={r.status === 'shortlist'}>
            Shortlist
          </Btn>
          <Btn tone="outline" type="button" onClick={() => set('declined')} disabled={r.status === 'declined'}>
            Decline
          </Btn>
          {r.status !== 'pending' && (
            <button type="button" className="text-btn" onClick={() => set('pending')}>
              Back to pending
            </button>
          )}
        </div>

        {r.status === 'accepted' && (
          <label className={'check headliner' + (r.headliner ? ' on' : '')}>
            <input
              type="checkbox"
              checked={r.headliner}
              disabled={!r.headliner && headlinersFull}
              onChange={(e) => onPatch({ id: r.id, headliner: e.target.checked })}
            />
            <span className="check-box" aria-hidden="true">
              <Icon name="check" />
            </span>
            <span className="check-text">
              Headliner on the midnight carousel {!r.headliner && headlinersFull && '(all 5 spots taken)'}
            </span>
          </label>
        )}

        <dl className="answers">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        <label className="field">
          <span className="field-label">Your notes (only you see these)</span>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (r.admin_notes || '') && onPatch({ id: r.id, admin_notes: notes })} />
        </label>

        <div className="drawer-copy">
          <button type="button" className="text-btn" onClick={() => copy('Brief', brief(r))}>
            <Icon name="copy" /> Copy generation brief
          </button>
          {r.status === 'accepted' && (
            <>
              <button type="button" className="text-btn" onClick={() => copy('Invite', inviteEmail(r).body)}>
                <Icon name="copy" /> Copy invite email
              </button>
              <a className="text-btn" href={mail(inviteEmail(r))}>
                <Icon name="external" /> Open invite in email
              </a>
            </>
          )}
          {r.status === 'declined' && (
            <>
              <button type="button" className="text-btn" onClick={() => copy('Decline', declineEmail(r).body)}>
                <Icon name="copy" /> Copy "not this time" email
              </button>
              <a className="text-btn" href={mail(declineEmail(r))}>
                <Icon name="external" /> Open it in email
              </a>
            </>
          )}
          <span className="copied" aria-live="polite">
            {copied && (copied === 'Copy failed' ? copied : `${copied} copied`)}
          </span>
        </div>
        <p className="fine">
          RSVP’d {new Date(r.submitted_at).toLocaleString()} · Ticked all five consent boxes
        </p>
      </aside>
    </div>
  )
}
