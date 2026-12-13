import { asset } from '../asset'
import React, { useEffect, useId, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useRouter, Link } from '../router'
import { useStore } from '../store'
import { Button, Icon, Wordmark, Chip } from '../ui'
import { EASE, reduced, usePageMotion } from '../motion'

const store = {
  get: (k) => { try { return sessionStorage.getItem(k) } catch { return null } },
  set: (k, v) => { try { sessionStorage.setItem(k, v) } catch {} },
}

const boot = ['C:\\KATE\\FRANCIS\\ > RUN members.exe', 'MOUNTING YOUR FILES ......... OK', 'hey, it’s her.']

const copy = {
  login: { eyebrow: 'MEMBERS · SIGN IN', title: 'welcome back.', sub: 'Your files are right where you left them.' },
  signup: { eyebrow: 'MEMBERS · NEW ACCOUNT', title: 'make it official.', sub: 'One login for every file you own, now and later.' },
  forgot: { eyebrow: 'MEMBERS · RESET', title: 'it happens.', sub: 'Pop in your email and we’ll send a reset link. Forgot your username too? Your email works for signing in.' },
  reset: { eyebrow: 'MEMBERS · NEW PASSWORD', title: 'fresh start.', sub: 'Choose a new password. 8 characters minimum, the weirder the better.' },
}

export default function Auth({ mode }) {
  const s = useStore()
  const { navigate, search } = useRouter()
  const root = useRef(null)
  const bootRef = useRef(null)
  const formRef = useRef(null)
  const c = copy[mode]
  const next = search.get('next')
  const keep = next ? '?next=' + encodeURIComponent(next) : ''
  const safeNext = next && next.startsWith('/members') ? next : '/members'

  usePageMotion(root, [mode])

  // Typewriter boot, once per visit
  useEffect(() => {
    const lines = bootRef.current?.querySelectorAll('[data-type]')
    if (!lines) return
    if (reduced() || store.get('herexe.booted')) {
      lines.forEach((l) => (l.textContent = l.dataset.type))
      return
    }
    store.set('herexe.booted', '1')
    const tl = gsap.timeline({ delay: 0.25 })
    lines.forEach((l) => {
      const full = l.dataset.type
      const o = { n: 0 }
      l.textContent = ''
      tl.to(o, { n: full.length, duration: full.length * 0.028, ease: 'none', onUpdate: () => (l.textContent = full.slice(0, Math.round(o.n))) }, '+=0.12')
    })
    gsap.from('.auth-kate', { yPercent: 18, autoAlpha: 0, duration: 1.4, ease: EASE, delay: 0.3 })
    gsap.from('.auth-sticker', { scale: 0, rotation: -30, duration: 1, ease: 'back.out(2)', delay: 1.3 })
    return () => tl.kill()
  }, [])

  // Re-animate the form when switching between sign in / sign up / forgot
  useEffect(() => {
    if (reduced() || !formRef.current) return
    gsap.fromTo(formRef.current.querySelectorAll('.field, .auth-actions > *, .auth-alt'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.04, duration: 0.6, ease: EASE })
  }, [mode])

  return (
    <main className="auth" ref={root}>
      <section className="auth-stage" aria-hidden="true">
        <div className="auth-boot" ref={bootRef}>
          {boot.map((b, i) => (
            <p key={i} className={i === 2 ? 'boot-hey' : ''}>
              <span data-type={b}>{b}</span>
            </p>
          ))}
        </div>
        <img className="auth-kate" src={asset("kate-ski.webp")} alt="" />
        <img className="auth-sticker" src={asset("kate-sticker.webp")} alt="" />
        <div className="auth-chips">
          <Chip tone="ink-lime">100% AI · 0% PRETENDING</Chip>
          <Chip tone="outline">CUTE BUT CACHED</Chip>
        </div>
      </section>

      <section className="auth-panel">
        <a href="/" className="auth-home" aria-label="Back to herexe.com"><Wordmark /></a>
        <div className="auth-card" ref={formRef}>
          <p className="eyebrow" data-reveal>{c.eyebrow}</p>
          <h1 className="serif-xl" data-reveal>{c.title}</h1>
          <p className="muted auth-sub" data-reveal>{c.sub}</p>

          {(mode === 'login' || mode === 'signup') && (
            <div className="tabs" role="tablist" data-reveal>
              <Link instant to={"/login" + keep} role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''}>Sign in</Link>
              <Link instant to={"/signup" + keep} role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''}>New here</Link>
              <span className="tabs-pill" style={{ transform: `translateX(${mode === 'signup' ? '100%' : '0'})` }} />
            </div>
          )}

          {mode === 'login' && <LoginForm s={s} navigate={navigate} next={safeNext} />}
          {mode === 'signup' && <SignupForm s={s} navigate={navigate} next={safeNext} prefillEmail={search.get('email')} />}
          {mode === 'forgot' && <ForgotForm s={s} />}
          {mode === 'reset' && <ResetForm s={s} navigate={navigate} />}
        </div>
        {s.backend.mode === 'preview' && (
          <p className="preview-note">
            Preview mode · sign in as <b>demo</b> / <b>preview</b>, or make an account. Nothing leaves this browser.
          </p>
        )}
      </section>
    </main>
  )
}

function Field({ label, hint, error, ...input }) {
  const [show, setShow] = useState(false)
  const id = useId()
  const pw = input.type === 'password'
  return (
    <div className={'field' + (error ? ' has-error' : '')}>
      <label className="field-label" htmlFor={id}>{label}</label>
      <span className="field-box">
        <input id={id} {...input} type={pw && show ? 'text' : input.type} aria-invalid={!!error} aria-describedby={error || hint ? id + '-d' : undefined} />
        {pw && (
          <button type="button" className="field-eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}>
            <Icon name={show ? 'eyeOff' : 'eye'} />
          </button>
        )}
      </span>
      {(error || hint) && <span id={id + '-d'} className={error ? 'field-error' : 'field-hint'} aria-live="polite">{error || hint}</span>}
    </div>
  )
}

function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = (fn) => async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await fn()
    } catch (err) {
      setError(err.message)
      if (!reduced()) gsap.fromTo('.auth-card', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' })
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, setError }
}

function LoginForm({ s, navigate, next }) {
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const { busy, error, run } = useSubmit()
  return (
    <form onSubmit={run(async () => {
      await s.backend.signIn(id, pw)
      navigate(next, { replace: true })
    })} noValidate>
      <Field label="Username or email" autoComplete="username" autoCapitalize="none" spellCheck="false" value={id} onChange={(e) => setId(e.target.value)} required />
      <Field label="Password" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="auth-actions">
        <Button tone="hot" icon="arrow" loading={busy} type="submit" disabled={!id || !pw}>Sign in</Button>
        <Link instant to="/forgot" className="text-link">Forgot password?</Link>
      </div>
    </form>
  )
}

function SignupForm({ s, navigate, next, prefillEmail }) {
  const [f, setF] = useState({ displayName: '', username: '', email: prefillEmail || '', password: '' })
  const [avail, setAvail] = useState(null) // null | 'checking' | true | false
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useSubmit()
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  useEffect(() => {
    const u = f.username.trim()
    if (u.length < 3) return setAvail(null)
    if (!/^[a-zA-Z0-9_.]{3,24}$/.test(u)) return setAvail('bad')
    setAvail('checking')
    const t = setTimeout(async () => setAvail(await s.backend.usernameAvailable(u).catch(() => null)), 350)
    return () => clearTimeout(t)
  }, [f.username])

  if (sent)
    return (
      <div className="auth-sent">
        <Icon name="check" />
        <p><b>Check your inbox.</b> We sent a link to {f.email}. Tap it and you’re in. Any files you’ve already bought will be waiting.</p>
      </div>
    )

  const uHint = { checking: 'Checking…', true: 'It’s yours.', false: 'Taken. Try another.', bad: '3–24 letters, numbers, dots or underscores.' }[String(avail)]
  return (
    <form onSubmit={run(async () => {
      if (f.password.length < 8) throw new Error('Passwords need at least 8 characters.')
      const r = await s.backend.signUp(f)
      if (r.needsConfirm) setSent(true)
      else navigate(next, { replace: true })
    })} noValidate>
      <div className="field-row">
        <Field label="What should we call you?" autoComplete="nickname" value={f.displayName} onChange={set('displayName')} />
        <Field label="Username" autoComplete="username" autoCapitalize="none" spellCheck="false" value={f.username} onChange={set('username')}
          hint={avail === true || avail === 'checking' ? uHint : undefined} error={avail === false || avail === 'bad' ? uHint : undefined} required />
      </div>
      <Field label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} hint="Use the one you bought with, so your files find you." required />
      <Field label="Password" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} hint="8 characters minimum." required />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="auth-actions">
        <Button tone="hot" icon="arrow" loading={busy} type="submit" disabled={!f.email || !f.username || !f.password || avail === false}>Create account</Button>
      </div>
      <p className="fine auth-alt">By joining you agree to get emails about your account. Newsletters are opt-in, separately.</p>
    </form>
  )
}

function ForgotForm({ s }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useSubmit()
  if (sent)
    return (
      <div className="auth-sent">
        <Icon name="check" />
        <p><b>Link sent.</b> If there’s an account on {email}, a reset link is on its way. It expires in an hour, so don’t ghost it.</p>
        <Link instant to="/login" className="text-link">Back to sign in</Link>
      </div>
    )
  return (
    <form onSubmit={run(async () => { await s.backend.requestReset(email); setSent(true) })} noValidate>
      <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="auth-actions">
        <Button tone="hot" icon="arrow" loading={busy} type="submit" disabled={!email}>Send reset link</Button>
        <Link instant to="/login" className="text-link">Back to sign in</Link>
      </div>
    </form>
  )
}

function ResetForm({ s, navigate }) {
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const { busy, error, run } = useSubmit()
  const signedIn = !!s.session
  if (!signedIn && s.backend.mode !== 'preview')
    return (
      <div className="auth-sent">
        <p>This reset link has expired or was already used. Links last one hour.</p>
        <Link to="/forgot" className="text-link">Send a new one</Link>
      </div>
    )
  return (
    <form onSubmit={run(async () => {
      if (pw.length < 8) throw new Error('Passwords need at least 8 characters.')
      if (pw !== pw2) throw new Error('Those two don’t match.')
      await s.backend.updatePassword(pw)
      s.clearRecovery()
      s.toast('Password updated. You’re in.', 'lime')
      navigate('/members', { replace: true })
    })} noValidate>
      <Field label="New password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
      <Field label="Same again" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="auth-actions">
        <Button tone="hot" icon="arrow" loading={busy} type="submit">Save password</Button>
      </div>
    </form>
  )
}
