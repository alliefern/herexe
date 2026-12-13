import { asset } from '../asset'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { useStore, money, fileNo } from '../store'
import { Link, useRouter } from '../router'
import { EASE, reduced, burst, usePageMotion } from '../motion'
import { Icon, Button, Chip, Bar, Cover } from '../ui'

export default function Lesson({ productId, lessonId }) {
  const s = useStore()
  const { navigate } = useRouter()
  const root = useRef(null)
  const doneBtn = useRef(null)
  const [content, setContent] = useState(undefined) // undefined loading, null locked
  const [drawer, setDrawer] = useState(false)
  const [countdown, setCountdown] = useState(null)

  const p = s.product(productId)
  const lessons = s.byProduct(productId)
  const i = lessons.findIndex((l) => l.id === lessonId)
  const lesson = lessons[i]
  const prev = lessons[i - 1]
  const next = lessons[i + 1]
  const owned = s.ownedSet.has(productId)
  const isDone = s.done.has(lessonId)
  const st = s.stats(productId)

  useEffect(() => {
    let alive = true
    setContent(undefined)
    s.backend.getLessonContent(lessonId).then((c) => alive && setContent(c)).catch(() => alive && setContent(null))
    return () => (alive = false)
  }, [lessonId, owned])

  usePageMotion(root, [lessonId, content === undefined])

  // Auto-advance after completing, cancellable. Only ever fires on an explicit "complete" click.
  useEffect(() => {
    if (countdown === null) return
    if (countdown === 0) return void navigate(`/members/file/${productId}/${next.id}`)
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  useEffect(() => {
    if (!drawer) return
    const esc = (e) => e.key === 'Escape' && setDrawer(false)
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [drawer])

  const html = useMemo(() => (content?.body_md ? renderMd(content.body_md) : ''), [content])

  if (!p || !lesson) return <main className="block"><p>Lesson not found. <Link to="/" className="text-link">Back to my files</Link></p></main>

  async function complete() {
    const val = !isDone
    await s.complete(lessonId, val)
    if (!val) return
    burst(doneBtn.current)
    const finishedFile = lessons.every((l) => l.id === lessonId || s.done.has(l.id))
    if (finishedFile) {
      setTimeout(() => navigate(`/members/file/${productId}?done=1`), 900)
    } else if (next && (owned || next.is_preview)) {
      setCountdown(6)
    }
  }

  return (
    <div className="lesson-app" ref={root}>
      <header className="lesson-bar">
        <Link to={`/file/${productId}`} className="lb-back" aria-label={`Back to ${p.title}`}><Icon name="back" /></Link>
        <div className="lb-mid">
          <span className="lb-file">{fileNo(p.file_no)} · {p.title}</span>
          <span className="lb-pos">Lesson {i + 1} of {lessons.length}</span>
        </div>
        {owned && <div className="lb-bar"><Bar pct={st.pct} tone={st.complete ? 'lime' : 'hot'} /></div>}
        <button className="lb-list" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="lesson-drawer">
          <Icon name="list" /><span>Lessons</span>
        </button>
      </header>

      <div className="lesson-layout">
        <main className="lesson-main">
          <Media lesson={lesson} product={p} content={content} />

          <div className="lesson-head">
            <p className="eyebrow" data-reveal>LESSON {String(lesson.sort).padStart(2, '0')}{lesson.duration_min ? ` · ${lesson.duration_min} MIN` : ''}</p>
            <h1 className="serif-xl" data-reveal>{lesson.title}</h1>
            {!owned && lesson.is_preview && <p data-reveal><Chip tone="lime">Free preview lesson</Chip></p>}
          </div>

          {content === undefined && <div className="skeleton" aria-label="Loading lesson"><i /><i /><i /><i /></div>}
          {content === null && <LockedLesson product={p} lessons={lessons} />}
          {content && (
            <>
              <article className="prose" data-reveal dangerouslySetInnerHTML={{ __html: html }} onClick={copyHandler(s.toast)} />
              {content.downloads?.length > 0 && (
                <div className="downloads" data-reveal>
                  <p className="eyebrow">DOWNLOADS</p>
                  {content.downloads.map((d, k) => (
                    <a key={k} href={d.url} className="dl" target="_blank" rel="noopener noreferrer" download>
                      <Icon name="download" /><span>{d.label}</span>
                    </a>
                  ))}
                </div>
              )}

              {owned ? (
                <div className="complete-row">
                  <button ref={doneBtn} className={'complete-btn' + (isDone ? ' is-done' : '')} onClick={complete} aria-pressed={isDone}>
                    <span className="cb-box"><Icon name="check" /></span>
                    <span>{isDone ? 'Completed' : 'Mark lesson complete'}</span>
                  </button>
                  <div className="pager">
                    {prev && <Link to={`/file/${productId}/${prev.id}`} className="btn btn-outline"><Icon name="back" /><span className="btn-label">Previous</span></Link>}
                    {next && <Link to={`/file/${productId}/${next.id}`} className="btn btn-ink"><span className="btn-label">Next lesson</span><Icon name="arrow" /></Link>}
                  </div>
                </div>
              ) : (
                <PreviewUpsell product={p} lessons={lessons} />
              )}
            </>
          )}
        </main>

        <aside id="lesson-drawer" className={'lesson-side' + (drawer ? ' open' : '')} aria-label="Lessons in this file">
          <div className="ls-head">
            <span className="h-pixel">{fileNo(p.file_no)}</span>
            <button className="ls-x" onClick={() => setDrawer(false)} aria-label="Close lessons"><Icon name="close" /></button>
          </div>
          <ol>
            {lessons.map((l) => {
              const open = owned || l.is_preview
              const done = s.done.has(l.id)
              return (
                <li key={l.id}>
                  {open ? (
                    <Link to={`/file/${productId}/${l.id}`} className={'ls-item' + (l.id === lessonId ? ' on' : '') + (done ? ' done' : '')} onClick={() => setDrawer(false)} instant>
                      <span className="ls-n">{done ? <Icon name="check" /> : String(l.sort).padStart(2, '0')}</span>
                      <span>{l.title}</span>
                    </Link>
                  ) : (
                    <button className="ls-item locked" onClick={() => { setDrawer(false); s.openSheet(productId) }}>
                      <span className="ls-n"><Icon name="lock" /></span>
                      <span>{l.title}</span>
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
          {!owned && (
            <Button tone="hot" icon="arrow" className="ls-buy" onClick={() => { setDrawer(false); s.openSheet(productId) }}>
              Unlock all · {money(p.price_cents, p.currency)}
            </Button>
          )}
        </aside>
        {drawer && <div className="drawer-scrim" onClick={() => setDrawer(false)} />}
      </div>

      {countdown !== null && next && (
        <UpNext lesson={next} seconds={countdown} onCancel={() => setCountdown(null)} onGo={() => navigate(`/members/file/${productId}/${next.id}`)} />
      )}
    </div>
  )
}

function Media({ lesson, product, content }) {
  const embed = content?.video_url ? toEmbed(content.video_url) : null
  if (embed?.type === 'iframe')
    return (
      <div className="media" data-reveal>
        <iframe src={embed.src} title={lesson.title} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen loading="lazy" />
      </div>
    )
  if (embed?.type === 'video')
    return (
      <div className="media" data-reveal>
        <video src={embed.src} controls playsInline preload="metadata" />
      </div>
    )
  return (
    <div className={'media media-card accent-' + product.accent} data-reveal>
      <span className="mc-no">{String(lesson.sort).padStart(2, '0')}</span>
      <span className="mc-title">{lesson.title}</span>
      <img src={asset("kate-sticker.webp")} alt="" className="mc-sticker" />
    </div>
  )
}

function LockedLesson({ product, lessons }) {
  const s = useStore()
  return (
    <div className="locked-lesson" data-reveal>
      <span className="ll-lock"><Icon name="lock" /></span>
      <h2 className="serif-l">this one’s behind the paywall.</h2>
      <p className="muted">Install {product.title} to unlock all {lessons.length} lessons, downloads and prompts. Yours for good.</p>
      <Button tone="hot" icon="arrow" onClick={() => s.openSheet(product.id)}>Install · {money(product.price_cents, product.currency)}</Button>
    </div>
  )
}

function PreviewUpsell({ product, lessons }) {
  const s = useStore()
  return (
    <div className="preview-upsell" data-reveal>
      <Cover product={product} className="pu-cover" />
      <div>
        <p className="eyebrow">ENJOYED THAT?</p>
        <h2 className="serif-l">there are {lessons.length - 1} more where that came from.</h2>
        <p className="muted">{product.tagline}</p>
      </div>
      <Button tone="hot" icon="arrow" onClick={() => s.openSheet(product.id)}>Install · {money(product.price_cents, product.currency)}</Button>
    </div>
  )
}

function UpNext({ lesson, seconds, onCancel, onGo }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!reduced()) gsap.from(ref.current, { y: 80, autoAlpha: 0, duration: 0.8, ease: EASE })
    ref.current?.querySelector('button')?.focus()
  }, [])
  return (
    <div className="upnext" ref={ref} role="status">
      <div className="un-ring" style={{ '--p': seconds / 6 }}><span>{seconds}</span></div>
      <div className="un-body">
        <span className="eyebrow lime">UP NEXT</span>
        <span className="un-title">{lesson.title}</span>
      </div>
      <button className="btn btn-hot" onClick={onGo}><span className="btn-label">Play now</span><Icon name="play" /></button>
      <button className="un-cancel" onClick={onCancel}>Stay here</button>
    </div>
  )
}

// ── helpers ──────────────────────────────────────────────
function renderMd(md) {
  const renderer = new marked.Renderer()
  renderer.code = ({ text, lang }) => {
    const label = lang === 'prompt' ? 'PROMPT' : (lang || 'CODE').toUpperCase()
    const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    return `<div class="prompt"><div class="prompt-bar"><span>${label}</span><button type="button" class="prompt-copy" data-copy>Copy</button></div><pre><code>${esc}</code></pre></div>`
  }
  renderer.link = ({ href, text }) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`
  return DOMPurify.sanitize(marked.parse(md, { renderer }), { ADD_ATTR: ['target', 'data-copy'] })
}

function copyHandler(toast) {
  return async (e) => {
    const btn = e.target.closest('[data-copy]')
    if (!btn) return
    const code = btn.closest('.prompt').querySelector('code').innerText
    try {
      await navigator.clipboard.writeText(code)
      btn.textContent = 'Copied'
      btn.classList.add('ok')
      setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('ok') }, 1600)
    } catch {
      toast('Couldn’t reach the clipboard. Select the text and copy it manually.', 'cherry')
    }
  }
}

function toEmbed(url) {
  try {
    const u = new URL(url)
    if (/youtube\.com|youtu\.be/.test(u.hostname)) {
      const id = u.hostname.includes('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v') || u.pathname.split('/').pop()
      return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` }
    }
    if (/vimeo\.com/.test(u.hostname)) {
      const id = u.pathname.split('/').filter(Boolean).pop()
      return { type: 'iframe', src: u.hostname.startsWith('player.') ? url : `https://player.vimeo.com/video/${id}?dnt=1&title=0&byline=0` }
    }
    if (/stream\.mux\.com|player\.mux\.com|iframe\.mediadelivery\.net|cloudflarestream\.com/.test(u.hostname)) return { type: 'iframe', src: url }
    if (/\.(mp4|webm|m3u8)(\?|$)/.test(u.pathname)) return { type: 'video', src: url }
    return { type: 'iframe', src: url }
  } catch {
    return null
  }
}
