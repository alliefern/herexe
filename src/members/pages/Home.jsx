import { asset } from '../asset'
import React, { useRef } from 'react'
import { useStore, money, fileNo, daysUntil } from '../store'
import { Link } from '../router'
import { usePageMotion, useTilt } from '../motion'
import { Split, Chip, Cover, Ring, Blocks, Marquee, FileCard, Icon, Button } from '../ui'

export default function Home() {
  const s = useStore()
  const root = useRef(null)
  usePageMotion(root, [s.mine.length, s.locked.length])
  const name = (s.profile.display_name || s.profile.username).split(' ')[0].toLowerCase()
  const nextDrop = s.upcoming.find((p) => p.release_at)

  let sub
  if (s.resume) {
    const st = s.stats(s.resume.product.id)
    sub = st.done
      ? `You’re ${st.done} of ${st.total} into ${s.resume.product.title}. One more?`
      : `${s.resume.product.title} is installed and waiting. Lesson one takes about ${s.resume.lesson.duration_min} minutes.`
  } else if (s.mine.length) sub = 'Everything you own is executed. Overachiever. Something new below.'
  else sub = 'Nothing installed yet. Every file has a free lesson, so try before you buy.'

  return (
    <main className="home" ref={root}>
      <section className="hero">
        <div className="hero-in">
          <div className="hero-copy">
            <p className="eyebrow" data-reveal>C:\MEMBERS\{s.profile.username.toUpperCase()}\</p>
            <h1 className="serif-hero"><Split text={`hey, ${name}.`} /></h1>
            <p className="hero-sub" data-reveal>{sub}</p>
          </div>
          {s.resume ? <ResumeCard {...s.resume} /> : s.recommend ? <StarterCard product={s.recommend} /> : null}
        </div>
        <img className="hero-sticker" src={asset("kate-sticker.webp")} alt="" data-parallax="-30" />
      </section>

      <section className="stats" aria-label="Your progress">
        <div className="stat" data-reveal>
          <span className="stat-k">FILES INSTALLED</span>
          <span className="stat-v"><b data-count={s.mine.length}>{s.mine.length}</b><small>/{s.live.length}</small></span>
          <Blocks have={s.mine.length} total={s.live.length + s.upcoming.length} />
        </div>
        <div className="stat" data-reveal>
          <span className="stat-k">LESSONS DONE</span>
          <span className="stat-v"><b data-count={s.lessonsDone}>{s.lessonsDone}</b></span>
          <span className="stat-note">{s.lessonsDone ? 'and counting' : 'your first is free'}</span>
        </div>
        <div className="stat" data-reveal>
          <span className="stat-k">STREAK</span>
          <span className="stat-v"><b data-count={s.streak}>{s.streak}</b><small>{s.streak === 1 ? ' day' : ' days'}</small></span>
          <span className="stat-note">{s.streak ? 'don’t break it, babe' : 'one lesson starts it'}</span>
        </div>
        <div className="stat" data-reveal>
          <span className="stat-k">NEXT DROP</span>
          {nextDrop ? (
            <>
              <span className="stat-v"><b data-count={daysUntil(nextDrop.release_at)}>{daysUntil(nextDrop.release_at)}</b><small> days</small></span>
              <span className="stat-note">{nextDrop.title.split(' / ')[0]}</span>
            </>
          ) : (
            <span className="stat-v"><small>TBA</small></span>
          )}
        </div>
      </section>

      <Marquee items={['PROUDLY ARTIFICIAL', 'RUNNING ON VIBES + GPUS', 'CUTE BUT CACHED', 'SHE’S NOT REAL. THE TOOLS ARE.', 'INSTALL HER AT YOUR OWN RISK']} />

      <section className="block">
        <header className="block-head">
          <h2 className="h-pixel">01 / YOUR FILES</h2>
          {s.mine.length > 0 && <span className="muted">{s.completedFiles} of {s.mine.length} executed</span>}
        </header>
        {s.mine.length ? (
          <div className="grid">{s.mine.map((p) => <FileCard key={p.id} product={p} />)}</div>
        ) : (
          <div className="empty" data-reveal-scroll>
            <img src={asset("kate-sticker.webp")} alt="" />
            <div>
              <h3 className="serif-l">your desktop is empty.</h3>
              <p className="muted">Open any file below. The first lesson in each one is free, no card needed.</p>
            </div>
          </div>
        )}
      </section>

      {s.recommend && <Recommend product={s.recommend} />}

      {s.locked.length > 0 && (
        <section className="block">
          <header className="block-head">
            <h2 className="h-pixel">02 / NOT INSTALLED YET</h2>
            <Link to="/files" className="text-link">See all files <Icon name="arrow" /></Link>
          </header>
          <div className="grid">{s.locked.map((p) => <FileCard key={p.id} product={p} />)}</div>
        </section>
      )}

      {s.upcoming.length > 0 && (
        <section className="block">
          <header className="block-head">
            <h2 className="h-pixel">03 / DROPPING SOON</h2>
            <span className="muted">{s.upcoming.some((p) => p.release_at) ? 'Real dates. We don’t do fake countdowns.' : 'Dates go up when they’re real. Get on the list and you’ll hear first.'}</span>
          </header>
          <div className="drops">{s.upcoming.map((p) => <DropRow key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="block">
        <header className="block-head"><h2 className="h-pixel">04 / ACHIEVEMENTS</h2></header>
        <div className="badges">
          {s.achievements.map((a) => (
            <div key={a.id} className={'badge' + (a.got ? ' got' : '')} data-reveal-scroll>
              <span className="badge-ico">{a.got ? <Icon name="check" /> : <Icon name="lock" />}</span>
              <span className="badge-l">{a.label}</span>
              <span className="badge-h">{a.hint}</span>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  )
}

function ResumeCard({ product, lesson }) {
  const s = useStore()
  const ref = useRef(null)
  useTilt(ref)
  const st = s.stats(product.id)
  return (
    <Link to={`/file/${product.id}/${lesson.id}`} className="resume" data-reveal>
      <div ref={ref} className="resume-in">
        <Cover product={product} className="resume-cover" />
        <div className="resume-body">
          <span className="eyebrow lime">{st.done ? 'PICK UP WHERE YOU LEFT OFF' : 'START HERE'}</span>
          <span className="resume-file">{fileNo(product.file_no)} · {product.title}</span>
          <span className="resume-lesson">{String(lesson.sort).padStart(2, '0')} · {lesson.title}</span>
          <span className="resume-foot">
            <Ring pct={st.pct} size={52} tone="lime">{Math.round(st.pct * 100)}%</Ring>
            <span className="btn btn-hot"><span className="btn-label">{st.done ? 'Resume' : 'Start'}</span><Icon name="play" /></span>
          </span>
        </div>
      </div>
    </Link>
  )
}

function StarterCard({ product }) {
  const s = useStore()
  const free = s.byProduct(product.id).find((l) => l.is_preview)
  return (
    <div className="resume" data-reveal>
      <div className="resume-in">
        <Cover product={product} className="resume-cover" />
        <div className="resume-body">
          <span className="eyebrow lime">FREE LESSON</span>
          <span className="resume-file">{fileNo(product.file_no)} · {product.title}</span>
          <span className="resume-lesson">{free ? free.title : product.tagline}</span>
          <span className="resume-foot">
            {free && <Link to={`/file/${product.id}/${free.id}`} className="btn btn-hot"><span className="btn-label">Watch free</span><Icon name="play" /></Link>}
            <button className="btn btn-ghost-light" onClick={() => s.openSheet(product.id)}><span className="btn-label">What’s inside</span></button>
          </span>
        </div>
      </div>
    </div>
  )
}

/** The big "your next file" feature. Honest: shows the real price and any real credit. */
function Recommend({ product }) {
  const s = useStore()
  const credit = s.hasCredit(product)
  const lessons = s.byProduct(product.id)
  return (
    <section className="reco" data-reveal-scroll>
      <div className="reco-art"><Cover product={product} /></div>
      <div className="reco-body">
        <p className="eyebrow">{credit ? 'YOU’VE EARNED AN UPGRADE' : 'YOUR NEXT FILE'}</p>
        <h2 className="serif-xl">{product.title}</h2>
        <p className="reco-copy">{product.description}</p>
        <ul className="reco-list">
          {lessons.slice(0, 4).map((l) => <li key={l.id}><Icon name="check" />{l.title}</li>)}
          {lessons.length > 4 && <li className="muted">+ {lessons.length - 4} more</li>}
        </ul>
        <div className="reco-buy">
          <Button tone="hot" icon="arrow" onClick={() => s.openSheet(product.id)}>
            Install · {money(product.price_cents, product.currency)}
          </Button>
          {credit && <Chip tone="lime">Your {s.product(product.upgrade_from)?.title.split(' / ')[0]} purchase counts towards it</Chip>}
        </div>
      </div>
    </section>
  )
}

function DropRow({ product }) {
  const s = useStore()
  const on = s.waitlist.includes(product.id)
  const n = product.release_at ? daysUntil(product.release_at) : null
  return (
    <div className="drop" data-reveal-scroll>
      <span className="drop-no">{fileNo(product.file_no)}</span>
      <div className="drop-main">
        <span className="drop-title">{product.title}</span>
        <span className="muted">{product.tagline}</span>
      </div>
      <span className="drop-when">{n === null ? 'TBA' : n === 0 ? 'TODAY' : `IN ${n} DAY${n === 1 ? '' : 'S'}`}</span>
      <button className={'btn ' + (on ? 'btn-lime' : 'btn-outline')} onClick={() => s.toggleWaitlist(product.id)} aria-pressed={on}>
        <span className="btn-label">{on ? 'On the list' : 'Notify me'}</span>
        <Icon name={on ? 'check' : 'bell'} />
      </button>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="foot">
      <span>her.exe · members</span>
      <span>Kate Francis is an AI character. Every image of her is generated, and we’ll always say so.</span>
      <a href={"mailto:" + (import.meta.env.VITE_SUPPORT_EMAIL || "hello@herexe.com")} className="text-link">Help</a>
    </footer>
  )
}
