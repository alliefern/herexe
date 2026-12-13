import { asset } from './asset'
import React, { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { EASE, reduced, useTilt } from './motion'
import { Link } from './router'
import { useStore, money, fileNo, daysUntil, fmtDate } from './store'

// Same 1.45-stroke icon language as the shop
const paths = {
  arrow: 'M3 12h18M14 5l7 7-7 7',
  back: 'M21 12H3M10 5l-7 7 7 7',
  lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  play: 'M6 3.4 21 12 6 20.6z',
  check: 'M3 12l6 6L21 5',
  close: 'M4 4l16 16M4 20 20 4',
  folder: 'M2 20V4h7l3 3h10v13H2ZM2 10h20',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.5 21a8.5 8.5 0 0 1 17 0',
  bag: 'M4 8h16l1 13H3L4 8z M8 10V6a4 4 0 0 1 8 0v4',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2zM10 21h4',
  copy: 'M8 8h13v13H8zM4 16H2V2h14v2',
  download: 'M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5',
  menu: 'M3 7h18M3 12h18M3 17h18',
  spark: 'M12 2v6M12 16v6M2 12h6M16 12h6',
  flame: 'M12 22c4.4 0 7-2.9 7-6.6 0-4.4-4-6.4-4.6-10.9C12 6.5 10.7 8.8 10.5 11 9.4 10.2 8.8 9 8.7 7.6 6.6 9.4 5 12 5 15.4 5 19.1 7.6 22 12 22Z',
  logout: 'M15 4h5v16h-5M10 8l-4 4 4 4M6 12h11',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
}
export function Icon({ name, size }) {
  return (
    <svg className={'icon icon-' + name} viewBox="0 0 24 24" aria-hidden="true" width={size} height={size}
      stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={paths[name]} />
    </svg>
  )
}

export function Wordmark({ small }) {
  return (
    <span className={'wordmark' + (small ? ' sm' : '')} aria-label="her.exe">
      <span className="wm-her">her</span>
      <span className="wm-exe">.exe</span>
      <span className="wm-cursor" />
    </span>
  )
}

/** Words rise from a mask. Animated by usePageMotion. */
export function Split({ as: Tag = 'span', text, className = '' }) {
  return (
    <Tag className={'split ' + className} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <React.Fragment key={i}>
          <span className="w" aria-hidden="true"><span>{w}</span></span>{' '}
        </React.Fragment>
      ))}
    </Tag>
  )
}

export function Chip({ children, tone = 'ink', className = '' }) {
  return <span className={`chip chip-${tone} ${className}`}>{children}</span>
}

export function Button({ children, tone = 'ink', icon, loading, className = '', ...rest }) {
  return (
    <button className={`btn btn-${tone} ${loading ? 'is-loading' : ''} ${className}`} disabled={loading || rest.disabled} {...rest}>
      <span className="btn-label">{children}</span>
      {icon && <Icon name={icon} />}
      {loading && <span className="btn-dots" aria-hidden="true"><i /><i /><i /></span>}
    </button>
  )
}

/** Product art. Uses the site's photography when deployed on herexe.com; falls back to a branded tile. */
export function Cover({ product, locked, className = '' }) {
  const [broken, setBroken] = useState(!product.cover)
  return (
    <div className={`cover accent-${product.accent} ${className}`}>
      {!broken && (
        <img src={product.cover} alt="" loading="lazy" onError={() => setBroken(true)} data-parallax="-8" />
      )}
      {broken && (
        <div className="cover-fallback" aria-hidden="true">
          <span className="cf-no">{String(product.file_no).padStart(3, '0')}</span>
          <img src={asset("kate-sticker.webp")} alt="" className="cf-sticker" />
        </div>
      )}
      {locked && <span className="cover-lock"><Icon name="lock" /></span>}
    </div>
  )
}

export function Ring({ pct = 0, size = 56, stroke = 5, children, tone = 'hot' }) {
  const ref = useRef(null)
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const target = c * (1 - pct)
    if (reduced()) return void (el.style.strokeDashoffset = target)
    gsap.fromTo(el, { strokeDashoffset: el.dataset.prev ?? c }, { strokeDashoffset: target, duration: 1.3, ease: EASE, delay: 0.15 })
    el.dataset.prev = target
  }, [pct, c])
  return (
    <span className={'ring ring-' + tone} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="ring-track" />
        <circle ref={ref} cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="ring-bar"
          strokeDasharray={c} strokeDashoffset={c} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="ring-label">{children}</span>
    </span>
  )
}

export function Bar({ pct, tone = 'hot' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current) return
    if (reduced()) return void (ref.current.style.transform = `scaleX(${pct})`)
    gsap.fromTo(ref.current, { scaleX: 0 }, { scaleX: pct, duration: 1.2, ease: EASE, delay: 0.2 })
  }, [pct])
  return (
    <span className={'bar bar-' + tone} role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin="0" aria-valuemax="100">
      <span ref={ref} />
    </span>
  )
}

/** Pixel blocks: "3 of 5 files installed" */
export function Blocks({ have, total }) {
  return (
    <span className="blocks" aria-label={`${have} of ${total}`}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < have ? 'on' : ''} />)}
    </span>
  )
}

export function Marquee({ items, tone = 'ink' }) {
  const track = useRef(null)
  useEffect(() => {
    if (!track.current || reduced()) return
    const t = gsap.to(track.current, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 })
    return () => t.kill()
  }, [])
  const row = [...items, ...items]
  return (
    <div className={'marquee marquee-' + tone} aria-hidden="true">
      <div className="marquee-track" ref={track}>
        {[...row, ...row].map((t, i) => (
          <span key={i}>{t}<i>✦</i></span>
        ))}
      </div>
    </div>
  )
}

/** One card for every file, in every state: owned, locked, coming soon. */
export function FileCard({ product, reveal = 'scroll' }) {
  const s = useStore()
  const ref = useRef(null)
  useTilt(ref)
  const owned = s.ownedSet.has(product.id)
  const soon = product.status === 'soon'
  const st = s.stats(product.id)
  const lessonCount = s.byProduct(product.id).length
  const onList = s.waitlist.includes(product.id)
  const revealAttr = reveal === 'scroll' ? { 'data-reveal-scroll': '' } : { 'data-reveal': '' }

  const body = (
    <>
      <Cover product={product} locked={!owned && !soon} />
      <div className="fc-meta">
        <div className="fc-top">
          <span className="fc-no">{fileNo(product.file_no)}</span>
          {owned && st.complete && <Chip tone="lime">Executed</Chip>}
          {owned && !st.complete && st.done > 0 && <Chip tone="hot">In progress</Chip>}
          {!owned && !soon && s.isNew(product) && <Chip tone="hot">New</Chip>}
          {soon && <Chip tone="ink">{product.release_at ? `Drops ${fmtDate(product.release_at)}` : 'Coming soon'}</Chip>}
        </div>
        <h3 className="fc-title">{product.title}</h3>
        <p className="fc-tag">{product.tagline}</p>
        <div className="fc-foot">
          {owned ? (
            <>
              <Bar pct={st.pct} tone={st.complete ? 'lime' : 'hot'} />
              <span className="fc-count">{st.done}/{st.total}</span>
            </>
          ) : soon ? (
            <span className="fc-cta">
              <Icon name="bell" /> {onList ? 'On the list' : 'Notify me'}
            </span>
          ) : (
            <span className="fc-cta">
              <span className="fc-price">{money(product.price_cents, product.currency)}</span>
              <span className="fc-install">Install <Icon name="arrow" /></span>
            </span>
          )}
        </div>
        {!owned && !soon && <span className="fc-lessons">{lessonCount} lessons inside</span>}
      </div>
    </>
  )

  const cls = `file-card ${owned ? 'is-owned' : soon ? 'is-soon' : 'is-locked'}`
  if (owned)
    return (
      <Link to={`/file/${product.id}`} className={cls} {...revealAttr}>
        <div ref={ref} className="fc-inner">{body}</div>
      </Link>
    )
  return (
    <button
      type="button"
      className={cls}
      {...revealAttr}
      onClick={() => (soon ? s.toggleWaitlist(product.id) : s.openSheet(product.id))}
      aria-label={soon ? `${product.title}, coming soon. ${onList ? 'Remove from' : 'Join'} the notify list` : `${product.title}, ${money(product.price_cents)}. See what’s inside`}
    >
      <div ref={ref} className="fc-inner">{body}</div>
    </button>
  )
}

/** Bottom sheet on phones, centred panel on desktop. */
export function PurchaseSheet() {
  const s = useStore()
  const product = s.sheet && s.product(s.sheet)
  const panel = useRef(null)
  const scrim = useRef(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!product) return
    setDone(false)
    document.documentElement.classList.add('locked')
    const mobile = matchMedia('(max-width: 720px)').matches
    if (!reduced()) {
      gsap.fromTo(scrim.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 })
      gsap.fromTo(panel.current, mobile ? { yPercent: 100 } : { y: 40, autoAlpha: 0, scale: 0.97 },
        mobile ? { yPercent: 0, duration: 0.7, ease: EASE } : { y: 0, autoAlpha: 1, scale: 1, duration: 0.7, ease: EASE })
      gsap.from(panel.current.querySelectorAll('[data-sheet-in]'), { y: 16, autoAlpha: 0, stagger: 0.05, duration: 0.6, ease: EASE, delay: 0.15 })
    }
    panel.current?.querySelector('button')?.focus()
    const esc = (e) => e.key === 'Escape' && close()
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('keydown', esc)
      document.documentElement.classList.remove('locked')
    }
  }, [product?.id])

  if (!product) return null
  const lessons = s.byProduct(product.id)
  const credit = s.hasCredit(product)
  const includes = (product.includes || []).map(s.product).filter(Boolean)
  const preview = lessons.find((l) => l.is_preview)

  function close() {
    if (reduced()) return s.closeSheet()
    const mobile = matchMedia('(max-width: 720px)').matches
    gsap.to(scrim.current, { autoAlpha: 0, duration: 0.25 })
    gsap.to(panel.current, mobile ? { yPercent: 100, duration: 0.35, ease: 'power3.in' } : { y: 30, autoAlpha: 0, duration: 0.3, ease: 'power3.in', onComplete: s.closeSheet, overwrite: true })
    if (mobile) setTimeout(s.closeSheet, 360)
  }
  async function install() {
    setBusy(true)
    try {
      const unlocked = await s.buy(product.id)
      if (unlocked) setDone(true)
    } catch (e) {
      s.toast(e.message, 'cherry')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div className="sheet-scrim" ref={scrim} onClick={close} />
      <div className="sheet" ref={panel}>
        <span className="sheet-grab" aria-hidden="true" />
        <button className="sheet-x" onClick={close} aria-label="Close"><Icon name="close" /></button>
        {done ? (
          <div className="sheet-done">
            <img src={asset("kate-sticker.webp")} alt="" className="sheet-kiss" />
            <p className="eyebrow">{fileNo(product.file_no)} · INSTALLED</p>
            <h2 id="sheet-title" className="serif-xl">it’s yours.</h2>
            <p className="muted">{lessons.length} lessons just unlocked. Start the first one now while you’re in the mood.</p>
            <Link to={`/file/${product.id}/${lessons[0]?.id}`} className="btn btn-hot" onClick={() => s.closeSheet()}>
              <span className="btn-label">Start lesson one</span><Icon name="arrow" />
            </Link>
          </div>
        ) : (
          <>
            <div className="sheet-head" data-sheet-in>
              <Cover product={product} className="sheet-cover" />
              <div>
                <p className="eyebrow">{fileNo(product.file_no)} · {product.kind.toUpperCase()}</p>
                <h2 id="sheet-title" className="sheet-title">{product.title}</h2>
              </div>
            </div>
            <p className="sheet-copy" data-sheet-in>{product.description}</p>
            {includes.length > 0 && (
              <p className="sheet-includes" data-sheet-in>
                <Icon name="spark" /> Comes with {includes.map((p) => p.title).join(', ')}
              </p>
            )}
            <div className="sheet-list" data-sheet-in>
              <p className="eyebrow">What’s inside · {lessons.length} lessons</p>
              <ol>
                {lessons.map((l) => (
                  <li key={l.id}>
                    <span className="sl-n">{String(l.sort).padStart(2, '0')}</span>
                    <span className="sl-t">{l.title}</span>
                    {l.is_preview ? <Chip tone="lime">Free</Chip> : <Icon name="lock" />}
                  </li>
                ))}
              </ol>
            </div>
            <div className="sheet-buy" data-sheet-in>
              <div className="sheet-price">
                <span className="price-big">{money(product.price_cents, product.currency)}</span>
                {credit && <span className="credit">You own {s.product(product.upgrade_from)?.title}, so what you paid comes off at checkout.</span>}
                {!credit && <span className="credit">One payment. Yours to keep, including future updates to this file.</span>}
              </div>
              <Button tone="hot" icon="arrow" loading={busy} onClick={install}>
                Install for {money(product.price_cents, product.currency)}
              </Button>
              {preview && (
                <Link to={`/file/${product.id}/${preview.id}`} className="sheet-preview" onClick={() => s.closeSheet()}>
                  <Icon name="play" /> Watch the free lesson first
                </Link>
              )}
              {s.backend.mode === 'preview' && <p className="fine">Preview mode: this unlocks instantly. No card, no charge.</p>}
              {s.backend.mode !== 'preview' && <p className="fine">Secure checkout by Stripe. You’ll come straight back here.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function Toasts() {
  const { toasts } = useStore()
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={'toast toast-' + t.tone}>{t.text}</div>
      ))}
    </div>
  )
}

export const avatars = [
  { id: 'pink', label: 'Bubblegum' },
  { id: 'hot', label: 'Hot glitch' },
  { id: 'lime', label: 'Lime screen' },
  { id: 'ink', label: 'Money piece' },
  { id: 'ice', label: 'Icy blowout' },
]
export function Avatar({ profile, size = 40 }) {
  const tone = profile?.avatar || 'pink'
  return (
    <span className={'avatar av-' + tone} style={{ width: size, height: size, fontSize: size * 0.55 }} aria-hidden="true">
      {(profile?.display_name || profile?.username || '?').trim().charAt(0).toLowerCase()}
    </span>
  )
}

export { daysUntil }
