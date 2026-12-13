import React, { useRef, useState } from 'react'
import { useStore } from '../store'
import { usePageMotion } from '../motion'
import { Split, FileCard, Blocks } from '../ui'
import { Footer } from './Home'

const filters = [
  ['all', 'All'],
  ['mine', 'Installed'],
  ['locked', 'Not yet'],
  ['soon', 'Coming soon'],
]

export default function Files() {
  const s = useStore()
  const root = useRef(null)
  const [f, setF] = useState('all')
  usePageMotion(root, [f])
  const list = { all: [...s.live, ...s.upcoming], mine: s.mine, locked: s.locked, soon: s.upcoming }[f]

  return (
    <main className="files" ref={root}>
      <section className="page-head">
        <p className="eyebrow" data-reveal>C:\KATE\FRANCIS\FILES\</p>
        <h1 className="serif-hero"><Split text="the whole drive." /></h1>
        <p className="hero-sub" data-reveal>
          Every prompt pack, course and skill Kate runs on. You’ve installed {s.mine.length} of {s.live.length}.
        </p>
        <div data-reveal><Blocks have={s.mine.length} total={s.live.length + s.upcoming.length} /></div>
      </section>

      <div className="filters" role="tablist" aria-label="Filter files" data-reveal>
        {filters.map(([id, label]) => {
          const count = { all: s.live.length + s.upcoming.length, mine: s.mine.length, locked: s.locked.length, soon: s.upcoming.length }[id]
          return (
            <button key={id} role="tab" aria-selected={f === id} className={f === id ? 'on' : ''} onClick={() => setF(id)}>
              {label} <small>{count}</small>
            </button>
          )
        })}
      </div>

      <section className="block">
        {list.length ? (
          <div className="grid">{list.map((p) => <FileCard key={f + p.id} product={p} reveal="load" />)}</div>
        ) : (
          <p className="muted empty-line">Nothing here yet.</p>
        )}
      </section>
      <Footer />
    </main>
  )
}
