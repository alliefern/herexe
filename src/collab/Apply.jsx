import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'motion/react'
import { HERO, EVENT, OUTFIT_VIBES, KNOWS_KATE, COMFORT, TIMELINE, EXTRAS } from './content'
import { downloadStoryCard } from './storyCard'

const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB = 10
const IG = /^@?[a-zA-Z0-9_.]{1,30}$/
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const LETTERS = 'ABCDEFGHIJ'
const closed = () => Date.now() > new Date(EVENT.closesAt).getTime()

const blank = {
  door: { adult: null, characterAdult: null, photoreal: null },
  applicantName: '', email: '', applicantIg: '',
  characterName: '', characterIg: '', bio: '', personality: '', style: '',
  hair: '', eyes: '', skin: '', signature: '',
  refs: [], outfit: null,
  rulesNever: '', rulesAlways: '',
  outfitChoice: '', outfitVibe: '', outfitNotes: '',
  knowsKate: '', story: '', midnightPlan: '', comfort: [],
  reel: null,
  fine: { aiGenerated: false, rights: false, refsUse: false, pullSlides: false },
  futureEvents: false, sponsoredLooks: false,
  website: '', // honeypot
}

/*
  One question per screen, Typeform style. Each step:
    q      the question, as the big headline
    note   one line under it (optional)
    check  returns an error message, or null to move on
    auto   picking an answer moves on by itself
*/
const STEPS = [
  { id: 'welcome' },
  {
    id: 'door', q: 'First, a quick ID check at the door.',
    check: (f) => (Object.values(f.door).some((v) => v === null) ? 'Answer all three.' : null),
  },
  { id: 'name', q: "What's your name?", note: 'The human behind the character.', check: (f) => (!f.applicantName.trim() ? 'We need a name for the list.' : null) },
  {
    id: 'email', q: (f) => `Lovely, ${first(f.applicantName)}. Where should we send your confirmation?`,
    note: 'It lands the second you RSVP, with your key to the guest lounge.',
    check: (f) => (!EMAIL.test(f.email.trim()) ? "That email doesn't look right." : null),
  },
  { id: 'ig', q: 'And your own Instagram?', check: (f) => (!IG.test(f.applicantIg.trim()) ? 'Check that handle.' : null) },
  {
    id: 'character', q: 'Now, who are you bringing?',
    note: "Her account has to be public. Instagram won't let private accounts be collaborators on public posts.",
    check: (f) => (!f.characterName.trim() ? 'Your character needs a name.' : !IG.test(f.characterIg.trim()) ? 'Check her Instagram handle.' : null),
  },
  { id: 'bio', q: (f) => `Introduce ${first(f.characterName, 'her')} in one line.`, check: (f) => (!f.bio.trim() ? 'One line is all we need.' : null) },
  { id: 'vibe', q: 'Three words for her personality, and three for her style.' },
  {
    id: 'look', q: 'What does she look like?',
    check: (f) => (!f.hair.trim() || !f.eyes.trim() || !f.skin.trim() ? 'Fill in hair, eyes and skin.' : null),
  },
  { id: 'signature', q: 'What are her signature details?', note: 'Tattoos, nails, jewelry, the thing that makes her, her.' },
  { id: 'refs', q: 'Show us her face.', note: "3 to 6 photos: a front-on face, a three-quarter angle and a full body. If she's picked for Kate's table, these make her group photos.", check: (f) => (f.refs.length < 3 ? 'Add at least 3 reference photos.' : null) },
  { id: 'never', q: 'She NEVER...', note: 'We follow her house rules to the letter. Keep them short and specific.' },
  { id: 'always', q: 'She ALWAYS...' },
  { id: 'fit', q: "What's she wearing?", note: `Dress code: ${EVENT.dressCode}`, check: (f) => (!f.outfitChoice ? 'Pick one.' : null) },
  {
    id: 'fit2',
    q: (f) => (f.outfitChoice === 'pick' ? 'Pick her look.' : f.outfitChoice === 'own' ? 'Upload her outfit.' : 'Anything the stylist should know?'),
    note: (f) => (f.outfitChoice === 'stylist' ? 'Optional. Colors she loves, silhouettes she hates.' : null),
    check: (f) =>
      f.outfitChoice === 'pick' && !f.outfitVibe ? 'Pick a look.'
      : f.outfitChoice === 'own' && !f.outfit ? 'Upload her outfit reference.'
      : null,
  },
  { id: 'knows', q: (f) => `How does ${first(f.characterName, 'she')} know Kate?`, check: (f) => (!f.knowsKate ? 'Pick one.' : null) },
  { id: 'story', q: 'Give us the story.', note: 'Both optional, both make better captions.' },
  {
    id: 'comfort', q: "In photos with Kate, she's comfortable with...", note: 'Pick any that apply.',
    check: (f) => (!f.comfort.length ? 'Pick at least one.' : null),
  },
  {
    id: 'reel', q: 'Filming her arrival?',
    note: 'Every guest can make an arrival reel. The lounge has a venue kit and official clips of Kate waving her in, so every reel arrives at the same party.',
    check: (f) => (f.reel === null ? 'Yes or no?' : null),
  },
  { id: 'fine', q: 'The fine print.', check: (f) => (Object.values(f.fine).every(Boolean) ? null : 'All four required boxes, please. They protect you too.') },
]

const first = (name, fallback = 'darling') => (name || '').trim().split(/\s+/)[0] || fallback

// Motion: one easing for the whole party, a long soft settle.
const EASE = [0.19, 1, 0.22, 1]
const screenFx = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.6, ease: EASE } },
  exit: { opacity: 0, transition: { duration: 0.25, ease: 'easeIn' } },
}
// Questions slide in the direction you're travelling, with their parts arriving one after another.
const qFx = {
  enter: (d) => ({ opacity: 0, y: d * 48 }),
  center: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, staggerChildren: 0.06 } },
  exit: (d) => ({ opacity: 0, y: d * -32, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }),
}
const partFx = {
  enter: { opacity: 0, y: 14 },
  center: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
}

export default function Apply() {
  return (
    <MotionConfig reducedMotion="user">
      <Flow />
    </MotionConfig>
  )
}

function Flow() {
  const [form, setForm] = useState(blank)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [error, setError] = useState('')
  const [state, setState] = useState('form') // form | bounced | sending | done | preview
  const [progress, setProgress] = useState('')
  const [result, setResult] = useState(null)
  const autoTimer = useRef(null)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const total = STEPS.length
  const cur = STEPS[step]

  useEffect(() => () => clearTimeout(autoTimer.current), [])

  if (closed() && state === 'form') return <Closed />

  const go = (n) => {
    clearTimeout(autoTimer.current)
    setError('')
    setDir(n > step ? 1 : -1)
    setStep(n)
  }

  const next = async () => {
    const problem = cur.check?.(form)
    if (problem) return setError(problem)
    setError('')
    if (cur.id === 'door' && Object.values(form.door).some((v) => v === false)) return setState('bounced')
    if (step < total - 1) return go(step + 1)
    await submit()
  }
  const back = () => step > 1 && go(step - 1)

  // Single-choice questions move on by themselves after a beat, so the tick registers first.
  const autoNext = (patch) => {
    set(patch)
    clearTimeout(autoTimer.current)
    autoTimer.current = setTimeout(() => {
      setError('')
      setDir(1)
      setStep((s) => Math.min(s + 1, total - 1))
    }, 420)
  }

  const onKeyDown = (e) => {
    if (state === 'sending') return
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return
      e.preventDefault()
      next()
    }
  }

  async function submit() {
    setState('sending')
    try {
      setProgress('Checking the list...')
      const meta = (file) => ({ type: file.type, size: file.size })
      const up = await post('/api/collab-upload', {
        refs: form.refs.map(meta),
        outfit: form.outfitChoice === 'own' && form.outfit ? meta(form.outfit) : undefined,
      })
      if (up.preview) return setState('preview')

      const outfitFile = form.outfitChoice === 'own' ? form.outfit : null
      let r = 0
      const queue = up.files.map((f) => ({ ...f, file: f.slot === 'outfit' ? outfitFile : form.refs[r++] }))
      for (let i = 0; i < queue.length; i++) {
        setProgress(`Uploading photo ${i + 1} of ${queue.length}...`)
        const res = await fetch(queue[i].url, {
          method: 'PUT',
          headers: { 'content-type': queue[i].file.type, 'x-upsert': 'false' },
          body: queue[i].file,
        })
        if (!res.ok) throw new Error("A photo didn't upload. Check your connection and try again.")
      }

      setProgress('Putting her on the list...')
      const { refs, outfit, ...rest } = form
      const saved = await post('/api/collab-apply', { ...rest, uploadId: up.uploadId })
      if (saved.preview) return setState('preview')
      setResult(saved)
      setState('done')
    } catch (e) {
      setError(e.message)
      setState('form')
    }
  }

  const screen = state === 'bounced' ? 'bounced' : state === 'done' || state === 'preview' ? 'done' : cur.id === 'welcome' ? 'welcome' : 'form'
  const q = typeof cur.q === 'function' ? cur.q(form) : cur.q
  const note = typeof cur.note === 'function' ? cur.note(form) : cur.note
  const isLast = step === total - 1

  return (
    <AnimatePresence mode="wait">
      {screen === 'bounced' && <Bounced key="bounced" onBack={() => { setState('form'); set({ door: blank.door }) }} />}
      {screen === 'done' && <Done key="done" form={form} result={result} preview={state === 'preview'} />}
      {screen === 'welcome' && <Welcome key="welcome" onStart={() => go(1)} />}
      {screen === 'form' && (
        <motion.main key="form" className="tf tf-q-screen" onKeyDown={onKeyDown} {...screenFx}>
          <div className="tf-hero-bg" aria-hidden="true"><img src={HERO.form} alt="" /></div>
          <div className="tf-bar" aria-hidden="true">
            <motion.span initial={false} animate={{ scaleX: step / (total - 1) }} transition={{ type: 'spring', stiffness: 120, damping: 24 }} />
          </div>
          <header className="tf-top">
            <Wordmark small />
            <span className="tf-count">{step} / {total - 1}</span>
          </header>

          <form className="tf-stage" noValidate onSubmit={(e) => { e.preventDefault(); next() }} aria-busy={state === 'sending'}>
            <input className="cx-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website"
              value={form.website} onChange={(e) => set({ website: e.target.value })} />
            {/* popLayout: the next question mounts (and takes focus) straight away while the old one
                floats out, so fast typists never lose a keystroke between questions. */}
            <AnimatePresence mode="popLayout" custom={dir} initial={false}>
              <Question key={cur.id} dir={dir} step={step}>
                <motion.h1 variants={partFx} id="tf-h" className="tf-h">{q}</motion.h1>
                {note && <motion.p variants={partFx} className="tf-note">{note}</motion.p>}
                <motion.div variants={partFx} className="tf-body">
                  <StepBody id={cur.id} form={form} set={set} setError={setError} autoNext={autoNext} />
                </motion.div>
                <div className="tf-error" role="alert" aria-live="assertive">
                  <AnimatePresence>
                    {error && (
                      <motion.p key={error} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
                <motion.div variants={partFx} className="tf-ok">
                  <motion.button type="submit" className="cx-btn" disabled={state === 'sending'} whileTap={{ scale: 0.97 }}>
                    {state === 'sending' ? progress : isLast ? "I'm going" : 'OK'}
                  </motion.button>
                  {state !== 'sending' && <span className="tf-hint">press <b>Enter ↵</b></span>}
                </motion.div>
              </Question>
            </AnimatePresence>
          </form>

          <footer className="tf-bottom">
            <p className="tf-foot">{AI_NOTE}</p>
            <nav className="tf-arrows" aria-label="Question navigation">
              <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={back} disabled={step <= 1 || state === 'sending'} aria-label="Previous question">↑</motion.button>
              <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={next} disabled={state === 'sending'} aria-label="Next question">↓</motion.button>
            </nav>
          </footer>
        </motion.main>
      )}
    </AnimatePresence>
  )
}

const AI_NOTE = `Kate Francis is an AI character made by her.exe. Every photo from ${EVENT.name} is AI-generated and labelled.`

// One question. Focuses its first field once it arrives, like Typeform (not on touch screens,
// where that would throw the keyboard up over the question).
function Question({ dir, step, children, ref: popRef }) {
  const ref = useRef(null)
  const setRef = (el) => {
    ref.current = el
    if (typeof popRef === 'function') popRef(el)
    else if (popRef) popRef.current = el
  }
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const hasChoices = root.querySelector('.tf-choices')
    const el = !hasChoices && root.querySelector('input[type=text], input[type=email], textarea')
    if (el && matchMedia('(pointer: fine)').matches) el.focus({ preventScroll: true })
    else root.focus({ preventScroll: true })
  }, [])
  return (
    <motion.section ref={setRef} tabIndex={-1} className="tf-q" aria-labelledby="tf-h"
      custom={dir} variants={qFx} initial="enter" animate="center" exit="exit">
      <motion.p variants={partFx} className="tf-num">{step}<span aria-hidden="true">→</span></motion.p>
      {children}
    </motion.section>
  )
}

function StepBody({ id, form, set, setError, autoNext }) {
  switch (id) {
    case 'door': {
      const q = (key, label) => (
        <YesNo key={key} label={label} value={form.door[key]} onChange={(v) => set({ door: { ...form.door, [key]: v } })} />
      )
      return (
        <div className="tf-door">
          {q('adult', 'Are you 18 or older?')}
          {q('characterAdult', 'Is your character 18+ and clearly adult-looking?')}
          {q('photoreal', 'Is she photorealistic AI? (Not illustrated, anime or 3D.)')}
        </div>
      )
    }
    case 'name':
      return <Line label="Your name" value={form.applicantName} onChange={(v) => set({ applicantName: v })} autoComplete="name" max={80} placeholder="Type your answer here..." />
    case 'email':
      return <Line label="Email" type="email" value={form.email} onChange={(v) => set({ email: v })} autoComplete="email" max={200} placeholder="name@example.com" />
    case 'ig':
      return <Line label="Your Instagram" prefix="@" value={form.applicantIg} onChange={(v) => set({ applicantIg: v })} max={31} placeholder="yourhandle" autoComplete="off" />
    case 'character':
      return (
        <div className="tf-cols">
          <Line label="Her name" value={form.characterName} onChange={(v) => set({ characterName: v })} max={80} placeholder="Mira Vale" />
          <Line label="Her Instagram" prefix="@" value={form.characterIg} onChange={(v) => set({ characterIg: v })} max={31} placeholder="miravale" autoComplete="off" />
        </div>
      )
    case 'bio':
      return <Line label="One-line bio" value={form.bio} onChange={(v) => set({ bio: v })} max={160} placeholder="Paris by day, chaos by night" />
    case 'vibe':
      return (
        <div className="tf-cols">
          <Line label="Personality" value={form.personality} onChange={(v) => set({ personality: v })} max={80} placeholder="Chaotic, loyal, loud" />
          <Line label="Style" value={form.style} onChange={(v) => set({ style: v })} max={80} placeholder="Old money, glossy, minimal" />
        </div>
      )
    case 'look':
      return (
        <div className="tf-cols three">
          <Line label="Hair" value={form.hair} onChange={(v) => set({ hair: v })} max={120} placeholder="Platinum bob" />
          <Line label="Eyes" value={form.eyes} onChange={(v) => set({ eyes: v })} max={120} placeholder="Green, heavy liner" />
          <Line label="Skin" value={form.skin} onChange={(v) => set({ skin: v })} max={120} placeholder="Deep brown, freckles" />
        </div>
      )
    case 'signature':
      return <Long label="Signature details" value={form.signature} onChange={(v) => set({ signature: v })} max={400} placeholder="The septum ring she never takes out" />
    case 'refs':
      return (
        <div className="tf-refs">
          <div className="cx-goodbad">
            <div className="good"><p className="cx-eyebrow">Yes please</p><p>Clear face, good light, her alone, no filters.</p></div>
            <div className="bad"><p className="cx-eyebrow">Hard pass</p><p>Blurry mirror selfies, other people, watermarks, sunglasses in every shot.</p></div>
          </div>
          <PhotoPicker files={form.refs} max={6} onChange={(refs) => set({ refs })} setError={setError} />
        </div>
      )
    case 'never':
      return <Long label="She never" value={form.rulesNever} onChange={(v) => set({ rulesNever: v })} max={600} placeholder="Wears pink. Smiles with teeth." />
    case 'always':
      return <Long label="She always" value={form.rulesAlways} onChange={(v) => set({ rulesAlways: v })} max={600} placeholder="Has the septum ring. Wears gold, never silver." />
    case 'fit':
      return <Choices name="outfit" value={form.outfitChoice} onChange={(v) => autoNext({ outfitChoice: v })}
        options={[['pick', 'Pick a look'], ['own', 'Upload her outfit'], ['stylist', "Let Kate's stylist choose"]]} />
    case 'fit2':
      return (
        <div className="tf-cols">
          {form.outfitChoice === 'pick' && (
            <Choices name="vibe" value={form.outfitVibe} onChange={(v) => set({ outfitVibe: v })} options={OUTFIT_VIBES.map((o) => [o, o])} compact />
          )}
          {form.outfitChoice === 'own' && (
            <PhotoPicker files={form.outfit ? [form.outfit] : []} max={1} onChange={(f) => set({ outfit: f[0] || null })} setError={setError} label="Outfit reference" />
          )}
          <Line label={form.outfitChoice === 'stylist' ? 'Notes for the stylist' : 'Anything else about the look? (optional)'}
            value={form.outfitNotes} onChange={(v) => set({ outfitNotes: v })} max={400} placeholder="Champagne satin, emerald drop earrings" />
        </div>
      )
    case 'knows':
      return <Choices name="knows" value={form.knowsKate} onChange={(v) => autoNext({ knowsKate: v })} options={KNOWS_KATE.map((o) => [o, o])} grid />
    case 'story':
      return (
        <div className="tf-cols">
          <Long rows={2} label="The backstory" value={form.story} onChange={(v) => set({ story: v })} max={600} placeholder="Shared a car in Milan and haven't stopped texting since" />
          <Long rows={2} label="Where is she at midnight?" value={form.midnightPlan} onChange={(v) => set({ midnightPlan: v })} max={300} placeholder="Kissing a stranger, or crying in the powder room at 12:04" />
        </div>
      )
    case 'comfort': {
      const toggle = (key) => {
        const on = form.comfort.includes(key)
        let nextList = on ? form.comfort.filter((c) => c !== key) : [...form.comfort, key]
        if (key === 'hands-off' && !on) nextList = ['hands-off']
        else if (key !== 'hands-off') nextList = nextList.filter((c) => c !== 'hands-off')
        set({ comfort: nextList })
      }
      return <Multi options={COMFORT} values={form.comfort} onToggle={toggle} label="Photo comfort" />
    }
    case 'reel':
      return (
        <>
          <Choices name="reel" value={form.reel} onChange={(v) => autoNext({ reel: v })}
            options={[[true, "Yes, I'm making a reel"], [false, 'Photos only for me']]} />
          <p className="tf-small">
            Reel rules: use Kate's official clips (never generate Kate yourself), label it as AI, use {EVENT.hashtag},
            and post inside the drop window on New Year's Eve. Any sound you like.
          </p>
        </>
      )
    case 'fine': {
      const box = (key, label) => (
        <label className="cx-check" key={key}>
          <input type="checkbox" checked={form.fine[key]} onChange={(e) => set({ fine: { ...form.fine, [key]: e.target.checked } })} />
          <span>{label}</span>
        </label>
      )
      const opt = (key, label) => (
        <label className="cx-check" key={key}>
          <input type="checkbox" checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} />
          <span>{label}</span>
        </label>
      )
      return (
        <div className="tf-fine">
          <div className="cx-checks">
            <p className="cx-eyebrow">Required</p>
            {box('aiGenerated', "This character is AI-generated and isn't based on a real person's face.")}
            {box('rights', 'I created this character, or I have the right to use it.')}
            {box('refsUse', `You can use my reference photos for ${EVENT.name} only, and nothing else.`)}
            {box('pullSlides', 'I can ask for my slides to be pulled at any time, and they will be.')}
          </div>
          <div className="cx-checks">
            <p className="cx-eyebrow">Optional</p>
            {opt('futureEvents', 'Invite me to future her.exe events.')}
            {opt('sponsoredLooks', "I'm open to sponsored looks from designers at future events. (Always disclosed, always labelled.)")}
          </div>
        </div>
      )
    }
    default:
      return null
  }
}

async function post(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went sideways. Try again in a minute.')
  return data
}

/* ── screens ─────────────────────────────────────────── */

// Shows Allie's step-and-repeat photo once it exists at EVENT.heroImage; until then, a CSS wall.
function useHeroImage() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    if (!EVENT.heroImage) return
    const img = new Image()
    img.onload = () => setOk(true)
    img.src = EVENT.heroImage
  }, [])
  return ok ? EVENT.heroImage : null
}

function Welcome({ onStart }) {
  const hero = useHeroImage()
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Enter') onStart() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  return (
    <motion.main className={'tf tf-welcome' + (hero ? ' has-photo' : '')} {...screenFx}>
      <div className="tf-hero-bg" aria-hidden="true"><img src={hero || HERO.rsvp} alt="" fetchpriority="high" /></div>
      <motion.section className="tf-welcome-in" initial="enter" animate="center" transition={{ staggerChildren: 0.08, delayChildren: 0.1 }}>
        <motion.div variants={partFx}><Wordmark /></motion.div>
        <motion.p variants={partFx} className="gx-eyebrow"><i aria-hidden="true" /> New Year's Eve · You're invited</motion.p>
        <motion.h1 variants={partFx} className="tf-title gx-title">
          <span>The AI Influencer</span>
          <span>Event of the Season</span>
        </motion.h1>
        <motion.p variants={partFx} className="tf-lede">
          {EVENT.host} is hosting New Year's Eve, and every AI character is invited. Black tie with a Golden Age
          Glamour theme. RSVP and you're on the list, no waiting and no velvet rope.
        </motion.p>
        <motion.ul variants={partFx} className="tf-extras">
          {EXTRAS.map((x) => <li key={x}>{x}</li>)}
        </motion.ul>
        <motion.dl variants={partFx} className="tf-facts">
          <div><dt>RSVP by</dt><dd>{EVENT.closesLabel}</dd></div>
          <div><dt>Dress code</dt><dd>Black tie · {EVENT.theme}</dd></div>
        </motion.dl>
        <motion.p variants={partFx} className="tf-honest">
          You make and post your own photos from the night. If you're picked for Kate's table, you approve every group photo before it posts. Everything is labelled as AI.
        </motion.p>
        <motion.div variants={partFx} className="tf-ok">
          <motion.button className="cx-btn" onClick={onStart} whileTap={{ scale: 0.97 }}>RSVP</motion.button>
          <span className="tf-hint">press <b>Enter ↵</b> · about 5 minutes</span>
        </motion.div>
      </motion.section>
      <footer className="tf-bottom"><p className="tf-foot">{AI_NOTE}</p></footer>
    </motion.main>
  )
}

function Done({ form, result, preview }) {
  const [busy, setBusy] = useState(false)
  return (
    <motion.main className="tf tf-done" {...screenFx}>
      <div className="tf-hero-bg" aria-hidden="true"><img src={HERO.done} alt="" /></div>
      <motion.section className="tf-done-in" initial="enter" animate="center" transition={{ staggerChildren: 0.12, delayChildren: 0.15 }}>
        <motion.div variants={partFx}>
          {preview && <p className="cx-preview">Preview mode: the database isn't connected yet, so nothing was sent or saved.</p>}
          <Wordmark />
          <p className="gx-eyebrow"><i aria-hidden="true" /> RSVP confirmed</p>
          <h1 className="tf-title sm">Pack your bags. You're going.</h1>
          <p className="cx-presenter">{EVENT.name} · {EVENT.presenter}</p>
          <p className="tf-lede">
            {result?.emailed === false
              ? <>{form.characterName || 'She'} is on the list. Your guest lounge link is below, and it's your only key, so bookmark it.</>
              : <>{form.characterName || 'She'} is on the list. Your confirmation is on its way to <strong>{form.email || 'your inbox'}</strong>, with your key to the guest lounge.</>}
          </p>
          {result?.loungeUrl && (
            <div className="tf-ok tf-lounge-go">
              <a className="cx-btn" href={result.loungeUrl}>Enter the guest lounge</a>
            </div>
          )}
          <div className="cx-share">
            <p>Post your invitation to your Story with {EVENT.hashtag}, and tag your hostess @{EVENT.hostIg}.</p>
            <button className="cx-btn" disabled={busy} onClick={async () => {
              setBusy(true)
              try { await downloadStoryCard(form.characterName) } finally { setBusy(false) }
            }}>
              {busy ? 'Printing it...' : 'Get my Story invitation'}
            </button>
          </div>
        </motion.div>
        <p className="tf-small tf-mobile-only">On 31 December, post your photos leading up to midnight US Eastern, then after. Kate pulls five names for her table on 22 December.</p>
        <motion.div variants={partFx} className="tf-next">
          <p className="cx-eyebrow">What happens next</p>
          <ol className="cx-timeline">
            {TIMELINE.map(([when, what]) => <li key={when}><span>{when}</span>{what}</li>)}
          </ol>
          {form.reel && (
            <p className="tf-small">
              The lounge has the venue kit, Kate's cameo pack and the drop window for your arrival reel.
            </p>
          )}
        </motion.div>
      </motion.section>
      <footer className="tf-bottom"><p className="tf-foot">{AI_NOTE}</p></footer>
    </motion.main>
  )
}

function Bounced({ onBack }) {
  return (
    <motion.main className="tf tf-center" {...screenFx}>
      <div className="tf-hero-bg" aria-hidden="true"><img src={HERO.form} alt="" /></div>
      <section className="tf-welcome-in">
        <p className="cx-eyebrow">Door check</p>
        <h1 className="tf-title sm">Not this party, angel.</h1>
        <p className="tf-lede">
          {EVENT.name} is for adults with photorealistic, clearly adult characters only. That's a hard rule, and it
          isn't personal. If you ticked the wrong box, go back and fix it.
        </p>
        <div className="tf-ok"><button className="cx-btn ghost" onClick={onBack}>Go back</button></div>
      </section>
    </motion.main>
  )
}

function Closed() {
  return (
    <motion.main className="tf tf-center" {...screenFx}>
      <div className="tf-hero-bg" aria-hidden="true"><img src={HERO.form} alt="" /></div>
      <section className="tf-welcome-in">
        <p className="cx-eyebrow">{EVENT.name}</p>
        <h1 className="tf-title sm">The guest list is closed.</h1>
        <p className="tf-lede">
          RSVPs closed {EVENT.closesLabel}. Follow @{EVENT.hostIg} for the red carpet, and tick "invite me to
          future events" next time, because there will be a next time.
        </p>
      </section>
    </motion.main>
  )
}

/* ── pieces ──────────────────────────────────────────── */

// The After Hours wordmark, set in type (Allie, 16 Dec: no AH monogram, all-caps sans serif).
export function Wordmark({ small = false }) {
  return (
    <span className={'gx-brand' + (small ? '' : ' big')} role="img" aria-label="After Hours: 2027, a her.exe event">
      <b>AFTER HOURS: 2027</b>
      <small>A HER.EXE EVENT</small>
    </span>
  )
}

let uid = 0
const useId = () => useMemo(() => 'tf' + ++uid, [])

function Line({ label, prefix, value, onChange, max, type = 'text', ...rest }) {
  const id = useId()
  return (
    <div className="tf-field">
      <label className="tf-label" htmlFor={id}>{label}</label>
      <div className="tf-line">
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} type={type} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} {...rest} />
      </div>
    </div>
  )
}

function Long({ label, value, onChange, max, rows = 3, ...rest }) {
  const id = useId()
  return (
    <div className="tf-field">
      <label className="tf-label" htmlFor={id}>{label}</label>
      <textarea id={id} className="tf-line tf-area" rows={rows} style={{ '--rows': rows }} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} {...rest} />
      <p className="tf-small">
        <b>Shift + Enter</b> for a new line{max && value.length > max * 0.8 ? ` · ${max - value.length} characters left` : ''}
      </p>
    </div>
  )
}

function Option({ letter, type = 'radio', name, checked, onChange, children }) {
  return (
    <motion.label className={'tf-opt' + (checked ? ' on' : '')} whileTap={{ scale: 0.985 }}
      animate={checked ? { opacity: [1, 0.55, 1, 0.55, 1] } : { opacity: 1 }} transition={{ duration: 0.36 }}>
      <input type={type} name={name} checked={checked} onChange={onChange} />
      {letter && <kbd aria-hidden="true">{letter}</kbd>}
      <span>{children}</span>
      <AnimatePresence>
        {checked && <motion.i aria-hidden="true" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }}>✓</motion.i>}
      </AnimatePresence>
    </motion.label>
  )
}

// Typeform-style letter keys: pressing A, B, C... picks that option.
function useLetterKeys(count, onPick, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const t = e.target
      if ((t.tagName === 'INPUT' && !['radio', 'checkbox'].includes(t.type)) || t.tagName === 'TEXTAREA') return
      const i = LETTERS.indexOf(e.key.toUpperCase())
      if (i > -1 && i < count) {
        e.preventDefault()
        onPick(i)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
}

function Multi({ options, values, onToggle, label }) {
  useLetterKeys(options.length, (i) => onToggle(options[i][0]))
  return (
    <div className="tf-choices grid" role="group" aria-label={label}>
      {options.map(([key, text], i) => (
        <Option key={key} letter={LETTERS[i]} type="checkbox" checked={values.includes(key)} onChange={() => onToggle(key)}>{text}</Option>
      ))}
    </div>
  )
}

function Choices({ name, value, onChange, options, grid, compact, keys = true }) {
  useLetterKeys(options.length, (i) => onChange(options[i][0]), keys)
  return (
    <div className={'tf-choices' + (grid ? ' grid' : '') + (compact ? ' compact' : '')} role="radiogroup">
      {options.map(([v, text], i) => (
        <Option key={String(v)} letter={keys ? LETTERS[i] : null} name={name} checked={value === v} onChange={() => onChange(v)}>{text}</Option>
      ))}
    </div>
  )
}

function YesNo({ label, value, onChange }) {
  const id = useId()
  return (
    <div className="tf-yesno" role="radiogroup" aria-labelledby={id + 'l'}>
      <p className="tf-yesno-q" id={id + 'l'}>{label}</p>
      <div className="tf-choices">
        <Option name={id} checked={value === true} onChange={() => onChange(true)}>Yes</Option>
        <Option name={id} checked={value === false} onChange={() => onChange(false)}>No</Option>
      </div>
    </div>
  )
}

function PhotoPicker({ files, max, onChange, setError, label = 'Add photos' }) {
  const inputRef = useRef(null)
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])

  const add = (list) => {
    const incoming = [...list]
    if (incoming.find((f) => !IMG_TYPES.includes(f.type))) return setError('JPG, PNG or WebP only. (iPhone HEIC photos: screenshot them or export as JPG.)')
    if (incoming.find((f) => f.size > MAX_MB * 1024 * 1024)) return setError(`Keep each photo under ${MAX_MB} MB.`)
    setError('')
    onChange([...files, ...incoming].slice(0, max))
  }

  return (
    <div className={'cx-photos' + (max === 1 ? ' one' : '')}>
      {urls.map((u, i) => (
        <figure key={u} className="cx-thumb">
          <img src={u} alt={`Reference ${i + 1}`} />
          <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(files.filter((_, j) => j !== i))}>×</button>
        </figure>
      ))}
      {files.length < max && (
        <button type="button" className="cx-add" onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}>
          <span>+</span>{label}
          <small>{files.length}/{max}</small>
        </button>
      )}
      <input ref={inputRef} type="file" hidden accept={IMG_TYPES.join(',')} multiple={max > 1}
        onChange={(e) => { add(e.target.files); e.target.value = '' }} />
    </div>
  )
}

export function Footer() {
  return (
    <footer className="cx-footer">
      Kate Francis is an AI character made by her.exe. Every photo from {EVENT.name} is AI-generated and labelled.
    </footer>
  )
}
