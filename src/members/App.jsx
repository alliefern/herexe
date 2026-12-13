import React, { useEffect, useRef } from 'react'
import { RouterProvider, useRouter, Link } from './router'
import { StoreProvider, useStore } from './store'
import { makeTransition } from './motion'
import { Wordmark, Icon, Avatar, PurchaseSheet, Toasts } from './ui'
import Auth from './pages/Auth'
import Home from './pages/Home'
import Files from './pages/Files'
import Course from './pages/Course'
import Lesson from './pages/Lesson'
import Profile from './pages/Profile'

const PUBLIC = new Set(['login', 'signup', 'forgot', 'reset'])

export default function App({ backend }) {
  const wipe = useRef(null)
  return (
    <StoreProvider backend={backend}>
      <RouterProvider onBeforeNavigate={makeTransition(wipe)}>
        <Shell />
        <div className="wipe" ref={wipe} aria-hidden="true">
          <span className="wipe-label">LOADING_<i /></span>
        </div>
      </RouterProvider>
    </StoreProvider>
  )
}

function Shell() {
  const s = useStore()
  const r = useRouter()
  const isPublic = PUBLIC.has(r.name)

  // Guard: bounce signed-out visitors to sign in (and back after), signed-in ones away from auth
  useEffect(() => {
    if (!s.ready) return
    if (s.recovery && r.name !== 'reset') return r.navigate('/members/reset', { replace: true, instant: true })
    if (!s.session && !isPublic)
      r.navigate('/members/login?next=' + encodeURIComponent(r.here), { replace: true, instant: true })
    if (s.session && (r.name === 'login' || r.name === 'signup'))
      r.navigate((r.search.get('next') || '').startsWith('/members') ? r.search.get('next') : '/members', { replace: true, instant: true })
  }, [s.ready, s.session, s.recovery, r.name])

  // Back from Stripe: /members?installed=course
  useEffect(() => {
    const id = r.search.get('installed')
    if (!id || !s.session) return
    s.refresh().then(() => {
      s.toast('Payment received. Your file is unlocked.', 'lime')
      r.navigate(r.here.split('?')[0], { replace: true, instant: true })
    })
  }, [s.session])

  useEffect(() => {
    const titles = { login: 'Sign in', signup: 'Join', forgot: 'Reset password', reset: 'New password', files: 'All files', profile: 'Profile' }
    document.title = (titles[r.name] ? titles[r.name] + ' · ' : '') + 'her.exe members'
  }, [r.name])

  if (!s.ready) return <BootScreen />
  if (isPublic) return (<><Auth mode={r.name} /><Toasts /></>)
  if (!s.session || !s.profile) return <BootScreen />

  const page = {
    home: <Home />,
    files: <Files />,
    profile: <Profile />,
    file: <Course id={r.params[0]} key={r.params[0]} />,
    lesson: <Lesson productId={r.params[0]} lessonId={r.params[1]} key={r.params.join('/')} />,
  }[r.name] || <Home />

  return (
    <div className={'app route-' + r.name}>
      <a href="#main" className="skip">Skip to content</a>
      {r.name !== 'lesson' && <Header />}
      <div id="main" inert={s.sheet ? true : undefined}>{page}</div>
      {r.name !== 'lesson' && <TabBar />}
      {s.backend.mode === 'preview' && <PreviewBadge />}
      <PurchaseSheet />
      <Toasts />
    </div>
  )
}

function BootScreen() {
  return (
    <div className="boot-screen" role="status">
      <Wordmark />
      <span className="boot-bar"><i /></span>
      <span className="sr-only">Loading your files</span>
    </div>
  )
}

const nav = [
  { to: '/members', name: 'home', label: 'My files', icon: 'folder' },
  { to: '/members/files', name: 'files', label: 'All files', icon: 'grid' },
  { to: '/members/profile', name: 'profile', label: 'Profile', icon: 'user' },
]

function Header() {
  const s = useStore()
  const r = useRouter()
  return (
    <header className="hdr">
      <div className="hdr-in">
        <Link to="/members" className="hdr-brand" aria-label="her.exe members home">
          <Wordmark small />
          <span className="hdr-tag">MEMBERS</span>
        </Link>
        <nav className="hdr-nav" aria-label="Members">
          {nav.map((n) => (
            <Link key={n.name} to={n.to} className={r.name === n.name ? 'on' : ''} aria-current={r.name === n.name ? 'page' : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hdr-right">
          {s.streak > 0 && (
            <span className="streak" title={`${s.streak}-day streak`}>
              <Icon name="flame" /> {s.streak}
            </span>
          )}
          <Link to="/members/profile" className="hdr-me" aria-label="Your profile">
            <Avatar profile={s.profile} size={36} />
          </Link>
        </div>
      </div>
    </header>
  )
}

function TabBar() {
  const r = useRouter()
  return (
    <nav className="tabbar" aria-label="Members">
      {nav.map((n) => (
        <Link key={n.name} to={n.to} className={r.name === n.name ? 'on' : ''} aria-current={r.name === n.name ? 'page' : undefined}>
          <Icon name={n.icon} />
          <span>{n.label}</span>
        </Link>
      ))}
    </nav>
  )
}

function PreviewBadge() {
  const s = useStore()
  const r = useRouter()
  const [armed, setArmed] = React.useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3500)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <button
      className={'preview-badge' + (armed ? ' armed' : '')}
      onClick={async () => {
        if (!armed) return setArmed(true)
        s.backend.reset()
        await s.backend.signOut()
        r.navigate('/members/login', { replace: true, instant: true })
      }}
    >
      {armed ? 'TAP AGAIN TO WIPE THE PREVIEW' : <>PREVIEW MODE · <u>reset</u></>}
    </button>
  )
}
