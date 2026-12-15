import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { EVENT, LIMITS, OUTFITS, RELATIONS, COMFORT, REEL, LABELS, EMAIL_RE, cleanHandle, isClosed } from './event'
import { submitRsvp } from './api'
import { StoryCard } from './StoryCard'
import { Btn, Check, Choices, Counter, Field, Icon, PreviewBadge, Wordmark, YesNo } from './ui'

const DRAFT_KEY = 'herexe-collab-draft-' + EVENT.id
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const BLANK = {
  gates: { adult: null, characterAdult: null, photoreal: null },
  you: { name: '', email: '', handle: '' },
  character: { name: '', handle: '', isPublic: false, bio: '', personality: '', style: '' },
  look: { hair: '', eyes: '', skin: '', signature: '' },
  rules: { never: '', always: '' },
  outfit: { choice: '', notes: '' },
  story: { relation: '', relationOther: '', midnight: '', comfort: [] },
  extras: { reel: '', futureEvents: false, sponsoredLooks: false, anythingElse: '' },
  consent: { aiOnly: false, rights: false, license: false, approve: false, label: false },
}

// The questions, in order. 'intro' comes before, 'review' after.
const STEPS = ['door', 'you', 'character', 'look', 'photos', 'rules', 'outfit', 'story', 'extras', 'consent']

const CHECKS = {
  door: (f) => (Object.values(f.gates).some((v) => v === null) ? 'Answer all three.' : null),
  you: (f) =>
    !f.you.name.trim()
      ? 'Add your name.'
      : !EMAIL_RE.test(f.you.email.trim())
        ? 'That email doesn’t look right.'
        : !cleanHandle(f.you.handle)
          ? 'That Instagram handle doesn’t look right.'
          : null,
  character: (f) =>
    !f.character.name.trim()
      ? 'Add your character’s name.'
      : !cleanHandle(f.character.handle)
        ? 'That Instagram handle doesn’t look right.'
        : !f.character.isPublic
          ? 'Their account needs to be public. Instagram won’t let private accounts be collaborators.'
          : !f.character.bio.trim()
            ? 'Add a one-line bio.'
            : null,
  look: (f) => (!f.look.hair.trim() ? 'Tell me about their hair at least.' : null),
  photos: (f, files) => (files.refs.length < LIMITS.refsMin ? `Add at least ${LIMITS.refsMin} reference photos.` : null),
  rules: () => null,
  outfit: (f, files) =>
    !f.outfit.choice
      ? 'Pick one.'
      : f.outfit.choice === 'upload' && !files.outfit
        ? 'Add the outfit photo, or pick another option.'
        : null,
  story: (f) =>
    !f.story.relation
      ? 'Tell me how they know Kate.'
      : f.story.relation === 'other' && !f.story.relationOther.trim()
        ? 'Tell me how they know Kate.'
        : !f.story.comfort.length
          ? 'Pick at least one.'
          : null,
  extras: (f) => (!f.extras.reel ? 'Let me know about the reel.' : null),
  consent: (f) => (Object.values(f.consent).every(Boolean) ? null : 'Tick every box to send your RSVP.'),
}

function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null')
    if (!saved) return BLANK
    // Merge section by section so a draft from an older version of the form still opens
    return Object.fromEntries(Object.keys(BLANK).map((k) => [k, { ...BLANK[k], ...(saved[k] || {}) }]))
  } catch {
    return BLANK
  }
}

const fileError = (file) =>
  !LIMITS.types.includes(file.type)
    ? `${file.name} isn’t a JPG, PNG or WebP.`
    : file.size > LIMITS.fileBytes
      ? `${file.name} is over 15 MB.`
      : null

export default function Apply({ status }) {
  const [form, setForm] = useState(loadDraft)
  const [files, setFiles] = useState({ refs: [], outfit: null })
  const [step, setStep] = useState('intro')
  const [error, setError] = useState(null)
  const [returnToReview, setReturnToReview] = useState(false)
  const [progress, setProgress] = useState(0)
  const [honeypot, setHoneypot] = useState('')
  const [sent, setSent] = useState(null)
  const stage = useRef(null)
  const closed = status.closed || isClosed()

  // Autosave typed answers (never the photos) so a refresh doesn't wipe anyone's work
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form))
    } catch {
      // Private browsing. Fine.
    }
  }, [form])

  // Free the photo previews when we're done with them
  const filesRef = useRef(files)
  filesRef.current = files
  useEffect(
    () => () => {
      const f = filesRef.current
      f.refs.forEach((r) => URL.revokeObjectURL(r.url))
      if (f.outfit) URL.revokeObjectURL(f.outfit.url)
    },
    [],
  )

  // Each screen rises in; focus moves to its heading for keyboard and screen reader users
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    // Desktop: straight into the first box, like Typeform. Touch: the heading, so the keyboard doesn't pop up uninvited.
    const first = el.querySelector('.q input:not([type=checkbox]):not([type=radio]):not([type=file]):not(.hp), .q textarea')
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
    if (first && fine) first.focus({ preventScroll: true })
    else el.querySelector('h1, h2')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
    if (reduced()) return
    const tween = gsap.fromTo(
      el.querySelectorAll('[data-rise]'),
      { y: 26, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.8, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity,visibility' },
    )
    return () => tween.kill()
  }, [step])

  const set = (section, key, value) => {
    setError(null)
    setForm((f) => ({ ...f, [section]: { ...f[section], [key]: value } }))
  }

  const index = STEPS.indexOf(step)
  const go = (to) => {
    setError(null)
    setStep(to)
  }

  const next = (e) => {
    e?.preventDefault()
    if (step === 'intro') return go(STEPS[0])
    const problem = CHECKS[step]?.(form, files)
    if (problem) return setError(problem)
    if (step === 'door' && Object.values(form.gates).includes(false)) return go('turned-away')
    if (returnToReview) {
      setReturnToReview(false)
      return go('review')
    }
    go(index === STEPS.length - 1 ? 'review' : STEPS[index + 1])
  }
  const back = () => {
    if (returnToReview) {
      setReturnToReview(false)
      return go('review')
    }
    go(index <= 0 ? 'intro' : STEPS[index - 1])
  }
  const edit = (to) => {
    setReturnToReview(true)
    go(to)
  }

  // Cmd/Ctrl + Enter moves on from a textarea, like Typeform
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target.tagName === 'TEXTAREA') next(e)
  }

  const addRefs = (list) => {
    setError(null)
    const incoming = Array.from(list || [])
    const problems = []
    const room = LIMITS.refsMax - files.refs.length
    const ok = []
    for (const file of incoming) {
      const p = fileError(file)
      if (p) problems.push(p)
      else if (ok.length < room) ok.push({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) })
      else problems.push(`${LIMITS.refsMax} photos max, so I left some out.`)
    }
    if (ok.length) setFiles((f) => ({ ...f, refs: [...f.refs, ...ok] }))
    if (problems.length) setError([...new Set(problems)].join(' '))
  }
  const removeRef = (id) =>
    setFiles((f) => {
      const gone = f.refs.find((r) => r.id === id)
      if (gone) URL.revokeObjectURL(gone.url)
      return { ...f, refs: f.refs.filter((r) => r.id !== id) }
    })
  const setOutfitFile = (file) => {
    setError(null)
    if (file) {
      const p = fileError(file)
      if (p) return setError(p)
    }
    setFiles((f) => {
      if (f.outfit) URL.revokeObjectURL(f.outfit.url)
      return { ...f, outfit: file ? { file, url: URL.createObjectURL(file) } : null }
    })
  }

  const send = async () => {
    for (const s of STEPS) {
      const problem = CHECKS[s](form, files)
      if (problem) {
        setReturnToReview(true)
        go(s)
        return setError(problem)
      }
    }
    const answers = {
      ...form,
      you: { ...form.you, email: form.you.email.trim().toLowerCase(), handle: cleanHandle(form.you.handle) },
      character: { ...form.character, handle: cleanHandle(form.character.handle) },
    }
    const upload = [
      ...files.refs.map((r) => ({ kind: 'ref', file: r.file })),
      ...(answers.outfit.choice === 'upload' && files.outfit ? [{ kind: 'outfit', file: files.outfit.file }] : []),
    ]
    setProgress(0)
    go('sending')
    try {
      await submitRsvp({ live: status.live, answers, files: upload, honeypot, onProgress: setProgress })
      try {
        localStorage.removeItem(DRAFT_KEY)
      } catch {
        // ignore
      }
      setSent({ name: answers.character.name.trim(), reel: answers.extras.reel })
      go('done')
    } catch (err) {
      setStep('review')
      setError(err.message)
    }
  }

  const startOver = () => {
    setForm(BLANK)
    setFiles((f) => {
      f.refs.forEach((r) => URL.revokeObjectURL(r.url))
      if (f.outfit) URL.revokeObjectURL(f.outfit.url)
      return { refs: [], outfit: null }
    })
    go('intro')
  }

  const asking = index >= 0
  const pct = asking ? (index / STEPS.length) * 100 : step === 'review' ? 100 : 0

  return (
    <div className={'collab' + (step === 'intro' ? ' is-intro' : '')}>
      <header className="top">
        <Wordmark />
        <div className="top-right">
          {!status.live && <PreviewBadge />}
          {(asking || step === 'review') && (
            <span className="top-count">
              {asking ? `${String(index + 1).padStart(2, '0')} / ${STEPS.length}` : 'Last look'}
            </span>
          )}
        </div>
        {(asking || step === 'review') && (
          <div
            className="progress"
            role="progressbar"
            aria-label="RSVP progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
          >
            <i style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
        )}
      </header>

      <main ref={stage} key={step} className={'stage stage-' + step}>
        {step === 'intro' && <Intro closed={closed} onStart={next} hasDraft={form !== BLANK && !!form.you.name} onReset={startOver} />}

        {asking && (
          <form className="q" onSubmit={next} onKeyDown={onKeyDown} noValidate>
            {/* Hidden from people. Bots fill it in. */}
            <input
              className="hp"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              aria-hidden="true"
            />
            <Question step={step} form={form} set={set} setForm={setForm} files={files} addRefs={addRefs} removeRef={removeRef} setOutfitFile={setOutfitFile} />
            <ErrorLine error={error} />
            <div className="q-nav" data-rise>
              <button type="button" className="text-btn" onClick={back}>
                <Icon name="back" /> Back
              </button>
              <Btn type="submit" tone="hot" icon="arrow">
                {returnToReview ? 'Save' : step === 'consent' ? 'Review my RSVP' : 'Continue'}
              </Btn>
              <span className="enter-hint" aria-hidden="true">
                or press <kbd>Enter</kbd>
              </span>
            </div>
          </form>
        )}

        {step === 'review' && <Review form={form} files={files} edit={edit} error={error} onSend={send} onBack={back} live={status.live} />}

        {step === 'sending' && (
          <section className="q sending" aria-live="polite">
            <p className="eyebrow" data-rise>Sending</p>
            <h2 className="q-title" tabIndex={-1} data-rise>
              Getting {form.character.name.trim() || 'them'} on the list…
            </h2>
            <div className="bar" data-rise>
              <i style={{ transform: `scaleX(${progress})` }} />
            </div>
            <p className="q-help" data-rise>
              Uploading {files.refs.length + (form.outfit.choice === 'upload' && files.outfit ? 1 : 0)} photos. Keep this tab open.
            </p>
          </section>
        )}

        {step === 'done' && sent && <Done sent={sent} live={status.live} />}

        {step === 'turned-away' && (
          <section className="q turned-away">
            <p className="eyebrow" data-rise>Door check</p>
            <h2 className="q-title" tabIndex={-1} data-rise>
              Not this time, babe.
            </h2>
            <p className="q-help" data-rise>
              This party is for photorealistic AI characters who are clearly adults, and it’s run by adults. If one of
              those answers was a misclick, go back and fix it.
            </p>
            <div className="q-nav" data-rise>
              <Btn tone="outline-light" leading="back" type="button" onClick={() => go('door')}>
                Go back
              </Btn>
              <a className="text-btn" href="/">
                Back to her.exe
              </a>
            </div>
          </section>
        )}
      </main>

      <footer className="foot">
        <span>her.exe · {EVENT.name}</span>
        <span>Kate is an AI character. Every photo of this party will be generated and labeled as AI.</span>
      </footer>
    </div>
  )
}

function ErrorLine({ error }) {
  return (
    <p className="q-error" role="alert" aria-live="assertive">
      {error}
    </p>
  )
}

// ── Intro ─────────────────────────────────────────────────────

const RUN_OF_SHOW = [
  ['The Arrival', 'Car door, heels on the pavement, a wall of camera flashes.'],
  ['Step and repeat', `Solo and duo shots in front of the ${EVENT.name} wall. These ones are yours to post.`],
  ['Photo booth', 'Strips and candids with Kate, posted as a collab on New Year’s Day.'],
  ['Midnight', `The main carousel. Kate plus ${EVENT.headliners} headline guests as collaborators, everyone else tagged.`],
  ['The morning after', 'Sunglasses at a diner, heels in hand. You’ll see.'],
]

function Intro({ closed, onStart, hasDraft, onReset }) {
  return (
    <div className="intro">
      <figure className="intro-photo" data-rise>
        <img src="/kate.webp" alt="Kate Francis, the host, an AI-generated character" width="1280" height="1600" />
        <img className="intro-sticker" src="/members/kate-sticker.webp" alt="" width="720" height="809" />
      </figure>

      <div className="intro-copy">
        <p className="eyebrow" data-rise>
          Private guest list · {EVENT.night}
        </p>
        <h1 className="intro-title" tabIndex={-1} data-rise>
          {EVENT.name}
        </h1>
        <p className="lede" data-rise>
          Kate Francis is throwing a New Year’s Eve party for AI influencers, and your character can be on the list.
          I shoot them with Kate, they end up in the posts, and everybody’s audience gets to meet everybody else.
        </p>

        {closed ? (
          <div className="closed-note" data-rise>
            <strong>RSVPs are closed.</strong> The list is being picked now. The posts go up on {EVENT.postLabel}.
          </div>
        ) : (
          <div className="intro-cta" data-rise>
            <Btn tone="hot" icon="arrow" onClick={onStart}>
              {hasDraft ? 'Pick up where you left off' : 'Request an invite'}
            </Btn>
            <p className="fine">
              Takes about 8 minutes. Have {LIMITS.refsMin} to {LIMITS.refsMax} clear photos of your character ready.
              {hasDraft && (
                <>
                  {' '}
                  <button type="button" className="link-btn" onClick={onReset}>
                    Start over
                  </button>
                </>
              )}
            </p>
          </div>
        )}

        <section className="intro-block" data-rise>
          <h2 className="eyebrow">How the night runs</h2>
          <ol className="run">
            {RUN_OF_SHOW.map(([title, body], i) => (
              <li key={title}>
                <span className="run-n">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{title}</strong>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="intro-block honest" data-rise>
          <h2 className="eyebrow">The fine print, up front</h2>
          <ul>
            <li>Every photo is generated with AI from the references you send. Kate isn’t real either.</li>
            <li>You see your slides before anything posts. If you don’t like one, it doesn’t go up.</li>
            <li>Every post is labeled as AI.</li>
            <li>Your photos are only used for this party. Change your mind later and I’ll take your slides down.</li>
          </ul>
        </section>

        <section className="intro-block" data-rise>
          <h2 className="eyebrow">Who can come</h2>
          <p>
            AI characters only, never a real person’s face. Photorealistic only, so no illustrated, anime or 3D
            characters. Every character has to be 18+ and clearly look it, and so does the human behind them.
          </p>
        </section>

        <section className="intro-block" data-rise>
          <h2 className="eyebrow">Dates</h2>
          <dl className="dates">
            <div>
              <dt>RSVPs close</dt>
              <dd>{EVENT.closesLabel}</dd>
            </div>
            <div>
              <dt>The list is picked</dt>
              <dd>{EVENT.pickLabel}</dd>
            </div>
            <div>
              <dt>You approve your slides</dt>
              <dd>{EVENT.approveLabel}</dd>
            </div>
            <div>
              <dt>Posts go up</dt>
              <dd>{EVENT.postLabel}</dd>
            </div>
          </dl>
          <p className="fine">
            About {EVENT.capacity} spots. I read every RSVP myself and you’ll hear back either way.
          </p>
        </section>
      </div>
    </div>
  )
}

// ── The questions ─────────────────────────────────────────────

function Head({ eyebrow, title, help }) {
  return (
    <>
      {eyebrow && (
        <p className="eyebrow" data-rise>
          {eyebrow}
        </p>
      )}
      <h2 className="q-title" tabIndex={-1} data-rise>
        {title}
      </h2>
      {help && (
        <p className="q-help" data-rise>
          {help}
        </p>
      )}
    </>
  )
}

function Question({ step, form, set, setForm, files, addRefs, removeRef, setOutfitFile }) {
  const f = form
  switch (step) {
    case 'door':
      return (
        <>
          <Head eyebrow="Door check" title="Quick door check." help="Three yeses and you’re through." />
          <div className="stack" data-rise>
            <YesNo name="adult" value={f.gates.adult} onChange={(v) => set('gates', 'adult', v)}>
              You’re 18 or older.
            </YesNo>
            <YesNo name="characterAdult" value={f.gates.characterAdult} onChange={(v) => set('gates', 'characterAdult', v)}>
              Your character is 18+ and clearly looks like an adult.
            </YesNo>
            <YesNo name="photoreal" value={f.gates.photoreal} onChange={(v) => set('gates', 'photoreal', v)}>
              Your character is photorealistic AI. Not illustrated, anime or 3D.
            </YesNo>
          </div>
        </>
      )

    case 'you':
      return (
        <>
          <Head eyebrow="You" title="First, you. The human behind them." />
          <div className="stack" data-rise>
            <Field label="Your name">
              <input value={f.you.name} onChange={(e) => set('you', 'name', e.target.value)} autoComplete="name" maxLength={80} />
            </Field>
            <Field label="Email" hint="Only used for this party, unless you say I can invite you to the next one.">
              <input type="email" value={f.you.email} onChange={(e) => set('you', 'email', e.target.value)} autoComplete="email" inputMode="email" maxLength={200} />
            </Field>
            <Field label="Your Instagram">
              <Handle value={f.you.handle} onChange={(v) => set('you', 'handle', v)} />
            </Field>
          </div>
        </>
      )

    case 'character':
      return (
        <>
          <Head eyebrow="Your character" title="Who’s on the list?" />
          <div className="stack" data-rise>
            <Field label="Their name">
              <input value={f.character.name} onChange={(e) => set('character', 'name', e.target.value)} maxLength={80} />
            </Field>
            <Field label="Their Instagram">
              <Handle value={f.character.handle} onChange={(v) => set('character', 'handle', v)} />
            </Field>
            <Check checked={f.character.isPublic} onChange={(v) => set('character', 'isPublic', v)}>
              Their account is public. (Instagram won’t let private accounts be collaborators.)
            </Check>
            <Field label="One-line bio" count={<Counter value={f.character.bio} max={160} />}>
              <input value={f.character.bio} onChange={(e) => set('character', 'bio', e.target.value)} maxLength={160} placeholder="Gallery girl by day, karaoke menace by night." />
            </Field>
            <div className="two">
              <Field label="Personality in three words">
                <input value={f.character.personality} onChange={(e) => set('character', 'personality', e.target.value)} maxLength={80} placeholder="dry, loyal, chaotic" />
              </Field>
              <Field label="Style in three words">
                <input value={f.character.style} onChange={(e) => set('character', 'style', e.target.value)} maxLength={80} placeholder="vintage, black, silver" />
              </Field>
            </div>
          </div>
        </>
      )

    case 'look':
      return (
        <>
          <Head eyebrow="The look" title="What makes them look like them?" help="The details I need to keep the same in every single shot." />
          <div className="stack" data-rise>
            <Field label="Hair">
              <input value={f.look.hair} onChange={(e) => set('look', 'hair', e.target.value)} maxLength={300} placeholder="Jet black, blunt bob, always sleek" />
            </Field>
            <div className="two">
              <Field label="Eyes">
                <input value={f.look.eyes} onChange={(e) => set('look', 'eyes', e.target.value)} maxLength={200} placeholder="Dark brown, heavy liner" />
              </Field>
              <Field label="Skin">
                <input value={f.look.skin} onChange={(e) => set('look', 'skin', e.target.value)} maxLength={200} placeholder="Deep tan, freckles across the nose" />
              </Field>
            </div>
            <Field label="Signature details" hint="Tattoos, piercings, nails, jewelry. The thing people recognize them by." count={<Counter value={f.look.signature} max={600} />}>
              <textarea rows={3} value={f.look.signature} onChange={(e) => set('look', 'signature', e.target.value)} maxLength={600} placeholder="Tiny star tattoo under the left eye. Always chrome nails." />
            </Field>
          </div>
        </>
      )

    case 'photos':
      return (
        <>
          <Head
            eyebrow="References"
            title="Send the references."
            help={`${LIMITS.refsMin} to ${LIMITS.refsMax} photos of your character. Natural light, no filters, nobody else in the frame, no text or watermarks.`}
          />
          <ul className="ref-guide" data-rise>
            <li>
              <strong>Face, straight on</strong>
              <span>Clear, close, neutral expression</span>
            </li>
            <li>
              <strong>Three-quarter angle</strong>
              <span>So I get the profile right</span>
            </li>
            <li>
              <strong>Full body</strong>
              <span>Height, shape, how they stand</span>
            </li>
          </ul>
          <div data-rise>
            <Drop onFiles={addRefs} disabled={files.refs.length >= LIMITS.refsMax} multiple>
              {files.refs.length >= LIMITS.refsMax ? 'That’s the max. Remove one to swap it.' : 'Drop photos here or tap to choose'}
            </Drop>
            {files.refs.length > 0 && (
              <ul className="thumbs">
                {files.refs.map((r, i) => (
                  <li key={r.id}>
                    <img src={r.url} alt={`Reference ${i + 1}`} />
                    <button type="button" className="thumb-x" onClick={() => removeRef(r.id)} aria-label={`Remove reference ${i + 1}`}>
                      <Icon name="close" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="fine">
              {files.refs.length} of {LIMITS.refsMax} · JPG, PNG or WebP, up to 15 MB each. Photos aren’t saved in your
              draft, so add them again if you refresh.
            </p>
          </div>
        </>
      )

    case 'rules':
      return (
        <>
          <Head eyebrow="House rules" title="Anything I need to get right?" help="Or never, ever do. Skip this if there’s nothing." />
          <div className="stack" data-rise>
            <Field label="They NEVER…" count={<Counter value={f.rules.never} max={800} />}>
              <textarea rows={3} value={f.rules.never} onChange={(e) => set('rules', 'never', e.target.value)} maxLength={800} placeholder="wear pink. smile with teeth. have their hair up." />
            </Field>
            <Field label="They ALWAYS…" count={<Counter value={f.rules.always} max={800} />}>
              <textarea rows={3} value={f.rules.always} onChange={(e) => set('rules', 'always', e.target.value)} maxLength={800} placeholder="have the septum ring in. wear gold, never silver." />
            </Field>
          </div>
        </>
      )

    case 'outfit':
      return (
        <>
          <Head
            eyebrow="Dress code"
            title="What are they wearing?"
            help="Black, silver and one hit of hot pink or cherry red. That’s what makes twenty characters look like one party."
          />
          <div className="stack" data-rise>
            <Choices name="outfit" options={OUTFITS} value={f.outfit.choice} onChange={(v) => set('outfit', 'choice', v)} />
            {f.outfit.choice === 'upload' && (
              <div className="outfit-up">
                {files.outfit ? (
                  <div className="outfit-file">
                    <img src={files.outfit.url} alt="Outfit reference" />
                    <button type="button" className="text-btn" onClick={() => setOutfitFile(null)}>
                      <Icon name="close" /> Remove
                    </button>
                  </div>
                ) : (
                  <Drop onFiles={(list) => setOutfitFile(list?.[0] || null)}>Add one outfit photo</Drop>
                )}
              </div>
            )}
            <Field label="Anything else about the look? (optional)">
              <input value={f.outfit.notes} onChange={(e) => set('outfit', 'notes', e.target.value)} maxLength={400} placeholder="Opera gloves, no matter what." />
            </Field>
          </div>
        </>
      )

    case 'story': {
      const comfort = f.story.comfort
      const toggle = (id) => {
        let nextList
        if (id === 'none') nextList = comfort.includes('none') ? [] : ['none']
        else nextList = comfort.includes(id) ? comfort.filter((c) => c !== id) : [...comfort.filter((c) => c !== 'none'), id]
        set('story', 'comfort', nextList)
      }
      return (
        <>
          <Head eyebrow="The story" title="How do they know Kate?" help="This is what the captions get written from." />
          <div className="stack" data-rise>
            <Choices name="relation" options={RELATIONS} value={f.story.relation} onChange={(v) => set('story', 'relation', v)} columns={3} />
            {f.story.relation === 'other' && (
              <Field label="Go on then">
                <input value={f.story.relationOther} onChange={(e) => set('story', 'relationOther', e.target.value)} maxLength={120} />
              </Field>
            )}
            <Field label="What are they doing at midnight?">
              <input value={f.story.midnight} onChange={(e) => set('story', 'midnight', e.target.value)} maxLength={300} placeholder="Stealing the DJ’s mic. Obviously." />
            </Field>
            <fieldset className="chips-field">
              <legend className="field-label">What are they comfortable with in photos with Kate?</legend>
              <div className="chip-row">
                {COMFORT.map((c) => (
                  <label key={c.id} className={'chip-check' + (comfort.includes(c.id) ? ' on' : '')}>
                    <input type="checkbox" checked={comfort.includes(c.id)} onChange={() => toggle(c.id)} />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </>
      )
    }

    case 'extras':
      return (
        <>
          <Head eyebrow="A few more things" title="Making an arrival reel?" />
          <div className="stack" data-rise>
            <p className="q-help">
              If they get in, you get a venue kit (the building, the door, the wall, the lighting) and a pack of Kate
              cameo clips to cut into your reel, so every arrival looks like the same party. All the reels go up in the
              same window on New Year’s Eve, and the best entrances make Kate’s red carpet roundup.
            </p>
            <Choices name="reel" options={REEL} value={f.extras.reel} onChange={(v) => set('extras', 'reel', v)} columns={3} />
            <div className="stack tight">
              <Check checked={f.extras.futureEvents} onChange={(v) => setForm((x) => ({ ...x, extras: { ...x.extras, futureEvents: v } }))}>
                Invite me to future her.exe events.
              </Check>
              <Check checked={f.extras.sponsoredLooks} onChange={(v) => setForm((x) => ({ ...x, extras: { ...x.extras, sponsoredLooks: v } }))}>
                I’m open to sponsored looks at future events. (Real designers, always labeled as paid. Nothing yet, just
                building the list.)
              </Check>
            </div>
            <Field label="Anything else I should know? (optional)">
              <textarea rows={3} value={f.extras.anythingElse} onChange={(e) => set('extras', 'anythingElse', e.target.value)} maxLength={800} />
            </Field>
          </div>
        </>
      )

    case 'consent': {
      const c = (key) => ({ checked: f.consent[key], onChange: (v) => set('consent', key, v) })
      return (
        <>
          <Head eyebrow="The fine print" title="The boring bit that matters." help="Tick all five to send your RSVP." />
          <div className="stack tight" data-rise>
            <Check {...c('aiOnly')}>My character is AI-generated and isn’t based on a real person’s face or likeness.</Check>
            <Check {...c('rights')}>I created this character, or I have the right to use them.</Check>
            <Check {...c('license')}>
              her.exe can use my reference photos to generate images and video of my character for {EVENT.name}, and
              only for {EVENT.name}.
            </Check>
            <Check {...c('approve')}>I get to approve my slides before they post, and I can ask for them to come down any time.</Check>
            <Check {...c('label')}>Every post is labeled as AI, and I’ll label mine too.</Check>
          </div>
        </>
      )
    }
    default:
      return null
  }
}

function Handle({ value, onChange }) {
  return (
    <span className="handle">
      <span aria-hidden="true">@</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/^@+/, ''))}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={60}
        placeholder="handle"
      />
    </span>
  )
}

function Drop({ onFiles, multiple, disabled, children }) {
  const [over, setOver] = useState(false)
  return (
    <label
      className={'drop' + (over ? ' over' : '') + (disabled ? ' disabled' : '')}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        if (!disabled) onFiles(e.dataTransfer.files)
      }}
    >
      <input
        type="file"
        accept={LIMITS.types.join(',')}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <Icon name="upload" />
      <span>{children}</span>
    </label>
  )
}

// ── Review + done ─────────────────────────────────────────────

function Review({ form: f, files, edit, error, onSend, onBack, live }) {
  const rows = [
    ['you', 'You', `${f.you.name} · ${f.you.email} · @${cleanHandle(f.you.handle)}`],
    ['character', 'Character', `${f.character.name} · @${cleanHandle(f.character.handle)} · ${f.character.bio}`],
    ['look', 'The look', [f.look.hair, f.look.eyes, f.look.skin, f.look.signature].filter(Boolean).join(' · ')],
    ['photos', 'References', `${files.refs.length} photos`],
    ['rules', 'House rules', [f.rules.never && 'Never: ' + f.rules.never, f.rules.always && 'Always: ' + f.rules.always].filter(Boolean).join(' · ') || 'None'],
    ['outfit', 'Outfit', [LABELS.outfit[f.outfit.choice], f.outfit.notes].filter(Boolean).join(' · ')],
    [
      'story',
      'The story',
      [
        f.story.relation === 'other' ? f.story.relationOther : LABELS.relation[f.story.relation],
        f.story.midnight && 'At midnight: ' + f.story.midnight,
        'Photos: ' + f.story.comfort.map((c) => LABELS.comfort[c]).join(', '),
      ]
        .filter(Boolean)
        .join(' · '),
    ],
    ['extras', 'Arrival reel', LABELS.reel[f.extras.reel]],
  ]
  return (
    <section className="q review">
      <Head eyebrow="Last look" title="Check it, then send it." />
      {files.refs.length > 0 && (
        <ul className="thumbs small" data-rise>
          {files.refs.map((r, i) => (
            <li key={r.id}>
              <img src={r.url} alt={`Reference ${i + 1}`} />
            </li>
          ))}
        </ul>
      )}
      <dl className="summary" data-rise>
        {rows.map(([step, label, value]) => (
          <div key={step}>
            <dt>{label}</dt>
            <dd>{value}</dd>
            <button type="button" className="text-btn" onClick={() => edit(step)} aria-label={`Edit ${label}`}>
              <Icon name="edit" /> Edit
            </button>
          </div>
        ))}
      </dl>
      <ErrorLine error={error} />
      <div className="q-nav" data-rise>
        <button type="button" className="text-btn" onClick={onBack}>
          <Icon name="back" /> Back
        </button>
        <Btn tone="hot" icon="arrow" type="button" onClick={onSend}>
          Send my RSVP
        </Btn>
      </div>
      {!live && (
        <p className="fine" data-rise>
          Preview mode: this RSVP stays in your browser and goes nowhere.
        </p>
      )}
    </section>
  )
}

function Done({ sent, live }) {
  const reel = sent.reel === 'yes' || sent.reel === 'maybe'
  return (
    <section className="done">
      <div className="done-copy">
        <p className="eyebrow" data-rise>
          RSVP sent
        </p>
        <h2 className="q-title big" tabIndex={-1} data-rise>
          You’re on the list. <em>(Pending.)</em>
        </h2>
        <p className="q-help" data-rise>
          I read every RSVP myself. You’ll hear from me by {EVENT.pickLabel} either way. If {sent.name} gets in, that
          email has everything:
        </p>
        <ul className="next" data-rise>
          <li>The shot list and which photo ops {sent.name} is in</li>
          {reel && <li>The venue kit and Kate’s cameo pack for your arrival reel</li>}
          {reel && <li>Your reel drop window on New Year’s Eve</li>}
          <li>Your slides to approve on {EVENT.approveLabel}</li>
        </ul>
        {!live && (
          <p className="fine" data-rise>
            Preview mode: nothing was sent. You can see this RSVP on the review page in this browser.
          </p>
        )}
      </div>
      <div className="done-card" data-rise>
        <p className="eyebrow">Tell people you RSVP’d</p>
        <StoryCard characterName={sent.name} />
      </div>
    </section>
  )
}
