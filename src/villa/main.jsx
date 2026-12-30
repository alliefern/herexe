import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/silkscreen/latin-400.css'
import { I, Initials, Copy, Modal, Stamp, api, photoURL, download } from './ui'
import Profile, { Add } from './profile'
import './studio.css'

const route = () => location.pathname.split('/')[2] || ''
const pageOf = (id) => (['season', 'opening'].includes(id) ? id : 'cast')
const logo = (
  <span className="brand">
    her<em>.exe</em>
  </span>
)
function Access({ load, checking, problem }) {
  const [key, set] = useState('')
  return (
    <main className="gate">
      <div className="signin">
        <div className="row spread">
          {logo}
          <span className="eyebrow">
            <I name="lock" size={12} />
            Private studio
          </span>
        </div>
        <div className="gatehero">
          <Stamp />
          <h1>
            The <em>Villa</em>
          </h1>
          <p>Cast, reference photos and scripts</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (key.trim()) load(key.trim())
          }}
        >
          <label htmlFor="studio-key">HER.EXE admin key</label>
          <div className="key">
            <input
              id="studio-key"
              type="password"
              value={key}
              placeholder="Enter your key"
              autoComplete="current-password"
              required
              onChange={(e) => set(e.target.value)}
            />
            <button className="primary" disabled={checking}>
              {checking ? 'Opening…' : 'Open studio'}
              <I name="next" size={14} />
            </button>
          </div>
          {problem && (
            <p className="error" role="alert">
              {problem}
            </p>
          )}
          <p className="mini">Use the same key as After Hours backstage.</p>
        </form>
      </div>
    </main>
  )
}
function CastList({ board, person, go, add, close }) {
  const [search, set] = useState(''),
    [wave, filter] = useState('All')
  const rows = board.people.filter(
    (p) =>
      (wave === 'All' ||
        (wave === 'No photos' ? !p.photos.length : wave === 'Originals' ? p.day === 1 : p.day > 1)) &&
      [p.name, p.city, p.job, p.wave, p.connection, 'Day ' + p.day]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  )
  const buttons = ['All', 'Originals', 'Arrivals', 'No photos']
  return (
    <>
      <div className="row spread">
        <h2>
          Cast <sup>{board.people.length}</sup>
        </h2>
        <button title="Add a character" className="round" onClick={add} aria-label="Add a character">
          <I name="add" />
        </button>
      </div>
      <label className="search">
        <I name="search" size={18} />
        <input
          type="search"
          value={search}
          placeholder="Search cast or city"
          aria-label="Search cast or city"
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className="filters">
        {buttons.map((x) => (
          <button key={x} aria-pressed={wave === x} onClick={() => filter(x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="list">
        {rows.map((p, i) => (
          <React.Fragment key={p.id}>
            {rows[i - 1]?.day !== p.day && (
              <h4>
                Day {String(p.day).padStart(2, '0')} <span />
              </h4>
            )}
            <button
              className={'castitem' + (person?.id === p.id ? ' selected' : '')}
              aria-pressed={person?.id === p.id}
              onClick={() => {
                go(p.id)
                close?.()
              }}
            >
              {p.photos.length ? (
                <img src={photoURL(p.photos[0])} alt="" loading="lazy" />
              ) : (
                <Initials p={p} index={board.people.indexOf(p)} />
              )}
              <span className="ident">
                <strong>{p.name}</strong>
                <small>{[p.age, p.city].filter(Boolean).join('  ·  ')}</small>
              </span>
              {p.status === 'Approved' ? (
                <I name="tick" />
              ) : p.photos.length ? (
                <span className="indicator">
                  {p.photos.length}
                  <I name="photo" size={12} />
                </span>
              ) : null}
            </button>
          </React.Fragment>
        ))}
        {!rows.length && <p className="mini">No cast members found. Try another name or group.</p>}
      </div>
    </>
  )
}
function Story({ board: b, mode, go }) {
  const map = mode === 'season'
  const items = map ? b.timeline : b.opening
  const [active, mark] = useState(0)
  const jump = (i) => {
    mark(i)
    document.querySelector('#chapter-' + i)?.scrollIntoView({ block: 'start' })
  }
  return (
    <div className="story">
      <div className="storyhead">
        <span className="eyebrow">Season 01 &nbsp; / &nbsp; {b.title}</span>
        <h1>
          {map ? 'Season ' : 'The '}
          <em>{map ? 'map' : 'entrance'}</em>
        </h1>
        <p>
          {map
            ? 'Draft storyline with spoilers through the finale. Select a name to edit that person.'
            : 'Five scenes from casting to the first date invitation. All dialogue is fictional.'}
        </p>
      </div>
      <div className="chapters">
        <aside>
          {items.map((s, i) => (
            <button key={s.id} aria-pressed={active === i} onClick={() => jump(i)}>
              <small>{map ? 'D' + s.day : '0' + (i + 1)}</small>
              {s.title}
            </button>
          ))}
        </aside>
        <div>
          {items.map((s, i) => {
            const entering = map ? b.people.filter((p) => p.day === s.day) : []
            return (
              <section className="chapter" key={s.id} id={'chapter-' + i}>
                <div className="row spread">
                  <span className="eyebrow">
                    {map ? 'Day ' + s.day + '   /   ' + s.remaining + ' in cast' : s.place}
                  </span>
                  <Copy
                    text={[s.title, s.pairs, s.story, s.exit ? 'Leaves: ' + s.exit : '', s.script]
                      .filter(Boolean)
                      .join('\n\n')}
                  />
                </div>
                <h2>{s.title}</h2>
                {!!entering.length && (
                  <div className="row wrap arrivals">
                    {entering.map((p) => (
                      <button className="pill" onClick={() => go(p.id)} key={p.id}>
                        {p.name}
                        <I name="link" size={12} />
                      </button>
                    ))}
                  </div>
                )}
                {map ? (
                  <>
                    <p>
                      <b>{s.pairs}</b>
                    </p>
                    <p>{s.story}</p>
                    {s.exit && <p className="exit">Leaving &nbsp; · &nbsp; {s.exit}</p>}
                  </>
                ) : (
                  s.script.split('\n\n').map((l, j) => {
                    const [who, line] = l.split('   ')
                    return line ? (
                      <blockquote key={j}>
                        <strong className="eyebrow">{who}</strong>
                        {line}
                      </blockquote>
                    ) : (
                      <p key={j}>{l}</p>
                    )
                  })
                )}
              </section>
            )
          })}
          <h2>Production references</h2>
          {b.sources.map(([name, copy, url]) => (
            <p key={url}>
              <a href={url} target="_blank" rel="noreferrer">
                {name} ↗
              </a>{' '}
              &nbsp;{copy}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}
function App() {
  const [board, setBoard] = useState(),
    [id, select] = useState(route),
    [busy, working] = useState(false)
  const [editing, setEditing] = useState(false),
    [drawer, setDrawer] = useState(false),
    [adding, add] = useState(false)
  const [checking, loading] = useState(true),
    [problem, error] = useState(''),
    [menu, options] = useState(false)
  const page = pageOf(id)
  const people = board?.people || []
  const person = people.find((p) => p.id === id) || people.find((p) => p.day > 1) || people[0]
  const last = useRef(''),
    index = people.indexOf(person)
  const ask = () => !busy && (!editing || confirm('Discard your unsaved edits?'))
  function go(to) {
    if (to === id) {
      setDrawer(false)
      return
    }
    if (!ask()) return
    setEditing(false)
    select(to)
    setDrawer(false)
    options(false)
    history.pushState({}, '', '/villa/' + to)
    window.scrollTo(0, 0)
    document.querySelector('.work')?.scrollTo(0, 0)
    if (pageOf(to) === 'cast') last.current = to
  }
  useEffect(() => {
    const pop = () => {
      if (!ask()) {
        history.pushState({}, '', '/villa/' + id)
        return
      }
      const to = route()
      setEditing(false)
      select(to)
      setDrawer(false)
      options(false)
      if (pageOf(to) === 'cast') last.current = to
    }
    const leave = (e) => {
      if (editing || busy) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    addEventListener('popstate', pop)
    addEventListener('beforeunload', leave)
    return () => {
      removeEventListener('popstate', pop)
      removeEventListener('beforeunload', leave)
    }
  }, [editing, busy, id])
  async function load(key) {
    loading(true)
    error('')
    try {
      if (key) await api({ op: 'login' }, {}, key)
      const data = await api()
      if (!Array.isArray(data.people) || !data.people.length) throw Error('The studio is unavailable.')
      data.people.sort((a, b) => a.day - b.day)
      setBoard(data)
      if (page === 'cast')
        last.current = route() || data.people.find((x) => x.day > 1)?.id || data.people[0]?.id
    } catch (e) {
      if (e.status === 401) setBoard(null)
      if (e.status !== 401 || key || board) error(e.message)
    } finally {
      loading(false)
    }
  }
  useEffect(() => {
    load()
  }, [])
  useEffect(() => {
    if (!board) {
      document.title = 'The Villa • her.exe'
      return
    }
    document.title =
      (page === 'cast' ? person.name : page === 'season' ? 'Season map' : 'Opening script') + ' • her.exe'
    if (id) document.querySelector('aside .castitem.selected')?.scrollIntoView({ block: 'nearest' })
  }, [id, !!board])
  async function signOut() {
    if (!ask()) return
    try {
      await api({ op: 'logout' }, {})
      options(false)
      setBoard(null)
      setEditing(false)
      error('')
    } catch (e) {
      error(e.message)
    }
  }
  if (!board) return <Access {...{ load, checking, problem }} />
  const update = (p) =>
    setBoard((b) => ({
      ...b,
      people: b.people.map((x) => (x.id === p.id ? p : x)).sort((a, b) => a.day - b.day),
    }))
  const showAdd = () => {
    if (ask()) {
      setEditing(false)
      setDrawer(false)
      add(true)
    }
  }
  const listProps = { board, person, go, add: showAdd }
  return (
    <>
      <header className="top">
        <div className="row">
          {logo}
          <span className="headerdiv" />
          <span className="eyebrow studio">The villa</span>
        </div>
        <nav>
          {[
            ['cast', 'Cast'],
            ['season', 'Season map'],
            ['opening', 'Opening script'],
          ].map(([path, label]) => (
            <button
              key={path}
              aria-current={page === path ? 'page' : undefined}
              onClick={() => go(path === 'cast' ? last.current || person.id : path)}
            >
              {label}
            </button>
          ))}
        </nav>
        <button className="pill account" onClick={() => options(true)} aria-label="Private studio options">
          <I name="lock" size={14} />
          <span>Private</span>
          <I name="down" size={13} />
        </button>
      </header>
      {problem && (
        <div className="error" role="alert">
          {problem}
        </div>
      )}
      {page === 'cast' ? (
        <main className="workspace">
          <aside className="rail">
            <CastList {...listProps} />
          </aside>
          <div className="work">
            <Profile
              key={person.id}
              p={person}
              index={index}
              grid={board.grid}
              update={update}
              {...{ editing, setEditing, busy, working }}
              reload={async () => {
                working(true)
                await load()
                working(false)
              }}
              move={(n) => go(people[(index + n + people.length) % people.length].id)}
              choose={() => setDrawer(true)}
            />
          </div>
        </main>
      ) : (
        <Story key={page} board={board} mode={page} go={go} />
      )}
      {drawer && (
        <Modal onClose={() => setDrawer(false)} title="Switch character">
          <div className="drawer">
            <CastList {...listProps} close={() => setDrawer(false)} />
          </div>
        </Modal>
      )}
      {adding && (
        <Add
          close={() => add(false)}
          onAdd={(p) => {
            setBoard((b) => ({ ...b, people: [...b.people, p].sort((a, b) => a.day - b.day) }))
            add(false)
            go(p.id)
          }}
        />
      )}
      {menu && (
        <Modal title="Private studio" onClose={() => options(false)}>
          <p>{board.title} • Season one</p>
          <p>
            Photos and profiles are private. Export a copy of all text, prompts and photo captions as JSON.
            Download the saved images from each profile.
          </p>
          <div className="row wrap">
            <button className="primary" onClick={() => download('villa-studio', board)}>
              <I name="download" />
              Export text
            </button>
            <button className="pill" onClick={signOut}>
              Sign out
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
