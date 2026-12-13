import { asset } from '../asset'
import React, { useEffect, useRef } from 'react'
import { useStore, money, fileNo } from '../store'
import { Link, useRouter } from '../router'
import { usePageMotion, burst } from '../motion'
import { Split, Chip, Cover, Ring, Icon, Button, FileCard } from '../ui'
import { Footer } from './Home'

export default function Course({ id }) {
  const s = useStore()
  const { search } = useRouter()
  const root = useRef(null)
  const done = useRef(null)
  const p = s.product(id)
  usePageMotion(root, [id, s.ownedSet.has(id)])

  const justFinished = search.get('done') === '1'
  useEffect(() => {
    if (justFinished && done.current) setTimeout(() => burst(done.current, 28), 500)
  }, [justFinished])

  if (!p) return <NotFound />
  const owned = s.ownedSet.has(p.id)
  const st = s.stats(p.id)
  const lessons = s.byProduct(p.id)
  const mods = s.modules.filter((m) => m.product_id === p.id).sort((a, b) => a.sort - b.sort)
  const groups = mods.length ? mods.map((m) => ({ ...m, lessons: lessons.filter((l) => l.module_id === m.id) })) : [{ id: 'all', title: 'Lessons', lessons }]
  const next = s.nextLesson(p.id)
  const free = lessons.find((l) => l.is_preview)
  const minutes = lessons.reduce((a, l) => a + (l.duration_min || 0), 0)
  const others = s.locked.filter((x) => x.id !== p.id).slice(0, 3)

  const executed = (
<section className="executed" ref={done} data-reveal>
          <img src={asset("kate-sticker.webp")} alt="" />
          <div>
            <p className="eyebrow">{fileNo(p.file_no)} · STATUS: EXECUTED</p>
            <h2 className="serif-xl">you actually finished it.</h2>
            <p className="muted">Most people don’t. {s.recommend ? 'Your next file is ready when you are.' : 'You own everything that’s out. New files drop soon.'}</p>
          </div>
          {s.recommend && (
            <Button tone="hot" icon="arrow" onClick={() => s.openSheet(s.recommend.id)}>
              Next: {s.recommend.title.split(' / ')[0]}
            </Button>
          )}
        </section>
  )

  return (
    <main className="course" ref={root}>
      {owned && st.complete && justFinished && executed}
      <section className={'course-hero accent-' + p.accent}>
        <div className="course-art"><Cover product={p} locked={!owned} /></div>
        <div className="course-copy">
          <Link to="/" className="crumb" data-reveal><Icon name="back" /> My files</Link>
          <p className="eyebrow" data-reveal>{fileNo(p.file_no)} · {p.kind.toUpperCase()}</p>
          <h1 className="serif-xl"><Split text={p.title} /></h1>
          <p className="course-desc" data-reveal>{p.description}</p>
          <p className="course-meta" data-reveal>
            <span>{lessons.length} lessons</span><span>{minutes} min</span>
            {(p.includes || []).length > 0 && <span>Includes {p.includes.map((i) => s.product(i)?.title.split(' / ')[0]).join(', ')}</span>}
          </p>
          <div className="course-cta" data-reveal>
            {owned ? (
              <>
                <Ring pct={st.pct} size={64} stroke={6} tone={st.complete ? 'lime' : 'hot'}>{Math.round(st.pct * 100)}%</Ring>
                <Link to={`/file/${p.id}/${next.id}`} className="btn btn-hot">
                  <span className="btn-label">{st.complete ? 'Rewatch from the top' : st.done ? `Resume · lesson ${next.sort}` : 'Start lesson one'}</span>
                  <Icon name="play" />
                </Link>
              </>
            ) : (
              <>
                <Button tone="hot" icon="arrow" onClick={() => s.openSheet(p.id)}>Install · {money(p.price_cents, p.currency)}</Button>
                {free && (
                  <Link to={`/file/${p.id}/${free.id}`} className="btn btn-outline"><span className="btn-label">Free lesson</span><Icon name="play" /></Link>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {owned && st.complete && !justFinished && executed}

      <section className="block lessons">
        {groups.map((g, gi) => (
          <div className="module" key={g.id}>
            <h2 className="h-pixel" data-reveal-scroll>{String(gi + 1).padStart(2, '0')} / {g.title.toUpperCase()}</h2>
            <ol className="lesson-list">
              {g.lessons.map((l) => {
                const open = owned || l.is_preview
                const isDone = s.done.has(l.id)
                const isNext = owned && !st.complete && next.id === l.id
                const inner = (
                  <>
                    <span className={'ll-state' + (isDone ? ' done' : '')}>
                      {isDone ? <Icon name="check" /> : open ? String(l.sort).padStart(2, '0') : <Icon name="lock" />}
                    </span>
                    <span className="ll-main">
                      <span className="ll-title">{l.title}</span>
                      {l.summary && <span className="ll-sum">{l.summary}</span>}
                    </span>
                    <span className="ll-side">
                      {isNext && <Chip tone="hot">Up next</Chip>}
                      {!owned && l.is_preview && <Chip tone="lime">Free</Chip>}
                      {l.duration_min > 0 && <span className="ll-min">{l.duration_min} min</span>}
                    </span>
                  </>
                )
                return (
                  <li key={l.id} data-reveal-scroll>
                    {open ? (
                      <Link to={`/file/${p.id}/${l.id}`} className={'ll' + (isNext ? ' is-next' : '')}>{inner}</Link>
                    ) : (
                      <button className="ll is-locked" onClick={() => s.openSheet(p.id)} aria-label={`${l.title}. Locked. Install to unlock`}>{inner}</button>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </section>

      {!owned && (
        <section className="unlock-bar" data-reveal-scroll>
          <span><b>{lessons.length - (free ? 1 : 0)} lessons</b> locked. One payment unlocks them for good.</span>
          <Button tone="hot" icon="arrow" onClick={() => s.openSheet(p.id)}>Install · {money(p.price_cents, p.currency)}</Button>
        </section>
      )}

      {others.length > 0 && (
        <section className="block">
          <header className="block-head"><h2 className="h-pixel">KEEP BUILDING · MORE FILES</h2></header>
          <div className="grid">{others.map((o) => <FileCard key={o.id} product={o} />)}</div>
        </section>
      )}
      <Footer />
    </main>
  )
}

function NotFound() {
  return (
    <main className="block notfound">
      <h1 className="serif-xl">file not found.</h1>
      <p className="muted">It may have moved, or it hasn’t dropped yet.</p>
      <Link to="/" className="btn btn-hot"><span className="btn-label">Back to my files</span></Link>
    </main>
  )
}
