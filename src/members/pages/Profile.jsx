import React, { useRef, useState } from 'react'
import { useStore, fileNo, fmtDate } from '../store'
import { Link, useRouter } from '../router'
import { usePageMotion } from '../motion'
import { Split, Avatar, avatars, Button, Icon, Chip } from '../ui'
import { Footer } from './Home'

export default function Profile() {
  const s = useStore()
  const { navigate } = useRouter()
  const root = useRef(null)
  usePageMotion(root, [])
  const p = s.profile
  const [f, setF] = useState({ display_name: p.display_name, username: p.username, bio: p.bio || '', avatar: p.avatar })
  const [busy, setBusy] = useState(false)
  const dirty = f.display_name !== p.display_name || f.username !== p.username || f.bio !== (p.bio || '') || f.avatar !== p.avatar
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const since = new Date(p.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  async function save(e) {
    e.preventDefault()
    if (!/^[a-zA-Z0-9_.]{3,24}$/.test(f.username)) return s.toast('Usernames are 3–24 letters, numbers, dots or underscores.', 'cherry')
    setBusy(true)
    try {
      await s.saveProfile(f)
      s.toast('Saved. Looking good.', 'lime')
    } catch (err) {
      s.toast(err.message, 'cherry')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="profile" ref={root}>
      <section className="profile-hero">
        <div data-reveal><Avatar profile={{ ...p, ...f }} size={112} /></div>
        <div>
          <p className="eyebrow" data-reveal>@{p.username} · MEMBER SINCE {since.toUpperCase()}</p>
          <h1 className="serif-hero"><Split text={(f.display_name || p.username).toLowerCase() + '.'} /></h1>
          {p.bio && <p className="hero-sub" data-reveal>{p.bio}</p>}
          <div className="profile-stats" data-reveal>
            <span><b>{s.mine.length}</b> files</span>
            <span><b>{s.lessonsDone}</b> lessons</span>
            <span><b>{s.streak}</b> day streak</span>
            <span><b>{s.achievements.filter((a) => a.got).length}</b>/{s.achievements.length} badges</span>
          </div>
        </div>
      </section>

      <div className="profile-grid">
        <form className="panel" onSubmit={save} data-reveal-scroll>
          <h2 className="h-pixel">EDIT PROFILE</h2>
          <fieldset className="avatar-pick">
            <legend className="field-label">Colourway</legend>
            {avatars.map((a) => (
              <label key={a.id} className={'ap av-' + a.id + (f.avatar === a.id ? ' on' : '')} title={a.label}>
                <input type="radio" name="avatar" value={a.id} checked={f.avatar === a.id} onChange={set('avatar')} />
                <span className="sr-only">{a.label}</span>
              </label>
            ))}
          </fieldset>
          <label className="field"><span className="field-label">Display name</span><span className="field-box"><input value={f.display_name} onChange={set('display_name')} maxLength={40} /></span></label>
          <label className="field"><span className="field-label">Username</span><span className="field-box"><span className="field-at">@</span><input value={f.username} onChange={set('username')} autoCapitalize="none" spellCheck="false" maxLength={24} /></span></label>
          <label className="field"><span className="field-label">Bio <small>{f.bio.length}/280</small></span><span className="field-box"><textarea rows={3} value={f.bio} onChange={set('bio')} maxLength={280} placeholder="What are you building?" /></span></label>
          <Button tone="hot" type="submit" loading={busy} disabled={!dirty}>Save changes</Button>
        </form>

        <div className="panel-stack">
          <section className="panel" data-reveal-scroll>
            <h2 className="h-pixel">YOUR PURCHASES</h2>
            {s.mine.length ? (
              <ul className="purchases">
                {s.mine.map((x) => (
                  <li key={x.id}>
                    <Link to={`/file/${x.id}`}>
                      <span className="pu-no">{fileNo(x.file_no)}</span>
                      <span className="pu-t">{x.title}</span>
                      {s.stats(x.id).complete ? <Chip tone="lime">Executed</Chip> : <span className="muted">{Math.round(s.stats(x.id).pct * 100)}%</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nothing yet. <Link to="/files" className="text-link">Browse files</Link></p>
            )}
            <p className="fine">Bought something and it’s not here? Make sure you’re signed in with the email you paid with, or reply to your receipt and we’ll sort it.</p>
          </section>

          <Account />
        </div>
      </div>

      <section className="block">
        <header className="block-head"><h2 className="h-pixel">ACHIEVEMENTS</h2></header>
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

      <div className="signout-row">
        <Button tone="outline" icon="logout" onClick={async () => { await s.backend.signOut(); navigate('/members/login', { replace: true }) }}>Sign out</Button>
      </div>
      <Footer />
    </main>
  )
}

function Account() {
  const s = useStore()
  const [email, setEmail] = useState(s.session.user.email)
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState('')
  const run = (k, fn) => async (e) => {
    e.preventDefault()
    setBusy(k)
    try {
      await fn()
    } catch (err) {
      s.toast(err.message, 'cherry')
    } finally {
      setBusy('')
    }
  }
  return (
    <section className="panel" data-reveal-scroll>
      <h2 className="h-pixel">ACCOUNT</h2>
      <form onSubmit={run('email', async () => {
        await s.backend.updateEmail(email)
        s.toast(s.backend.mode === 'preview' ? 'Email updated.' : 'Check both inboxes to confirm the change.', 'lime')
      })}>
        <label className="field"><span className="field-label">Email</span>
          <span className="field-box inline"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <Button tone="ink" type="submit" loading={busy === 'email'} disabled={email === s.session.user.email}>Update</Button></span>
        </label>
      </form>
      <form onSubmit={run('pw', async () => {
        if (pw.length < 8) throw new Error('Passwords need at least 8 characters.')
        await s.backend.updatePassword(pw)
        setPw('')
        s.toast('Password changed.', 'lime')
      })}>
        <label className="field"><span className="field-label">New password</span>
          <span className="field-box inline"><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder="8+ characters" />
            <Button tone="ink" type="submit" loading={busy === 'pw'} disabled={!pw}>Change</Button></span>
        </label>
      </form>
      <p className="fine">Forgot it entirely? Sign out and use “Forgot password” on the sign-in screen.</p>
    </section>
  )
}
