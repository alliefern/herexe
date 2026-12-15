import React, { useEffect, useMemo, useRef, useState } from 'react'
import { EVENT, OUTFIT_VIBES, KNOWS_KATE, COMFORT, TIMELINE } from './content'
import { downloadStoryCard } from './storyCard'

const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB = 10
const IG = /^@?[a-zA-Z0-9_.]{1,30}$/
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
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

// Each step: a title, the screen, and what has to be true to move on.
const STEPS = [
  { id: 'rope', check: () => null },
  {
    id: 'door',
    check: (f) => (Object.values(f.door).some((v) => v === null) ? 'Answer all three.' : null),
  },
  {
    id: 'you',
    check: (f) =>
      !f.applicantName.trim() ? 'What do we call you?'
      : !EMAIL.test(f.email.trim()) ? 'That email doesn\'t look right.'
      : !IG.test(f.applicantIg.trim()) ? 'Check your Instagram handle.'
      : null,
  },
  {
    id: 'character',
    check: (f) =>
      !f.characterName.trim() ? 'Your character needs a name.'
      : !IG.test(f.characterIg.trim()) ? 'Check your character\'s Instagram handle.'
      : !f.bio.trim() ? 'Give her a one-line bio.'
      : null,
  },
  { id: 'look', check: (f) => (!f.hair.trim() || !f.eyes.trim() || !f.skin.trim() ? 'Fill in hair, eyes and skin.' : null) },
  { id: 'refs', check: (f) => (f.refs.length < 3 ? 'Add at least 3 reference photos.' : null) },
  { id: 'rules', check: () => null },
  {
    id: 'fit',
    check: (f) =>
      !f.outfitChoice ? 'Pick one.'
      : f.outfitChoice === 'pick' && !f.outfitVibe ? 'Pick a vibe.'
      : f.outfitChoice === 'own' && !f.outfit ? 'Upload your outfit reference.'
      : null,
  },
  {
    id: 'story',
    check: (f) => (!f.knowsKate ? 'How does she know Kate?' : !f.comfort.length ? 'Pick what she\'s comfortable with in photos.' : null),
  },
  { id: 'reel', check: (f) => (f.reel === null ? 'Yes or no?' : null) },
  { id: 'fine', check: (f) => (Object.values(f.fine).every(Boolean) ? null : 'All four boxes, babe. They protect you too.') },
]

export default function Apply() {
  const [form, setForm] = useState(blank)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [state, setState] = useState('form') // form | bounced | sending | done | preview
  const [progress, setProgress] = useState('')
  const headRef = useRef(null)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const total = STEPS.length

  useEffect(() => {
    headRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
  }, [step, state])

  if (closed() && state === 'form') return <Closed />

  const next = async () => {
    const problem = STEPS[step].check(form)
    if (problem) return setError(problem)
    setError('')
    if (STEPS[step].id === 'door' && Object.values(form.door).some((v) => v === false)) return setState('bounced')
    if (step < total - 1) return setStep(step + 1)
    await submit()
  }
  const back = () => {
    setError('')
    if (step > 0) setStep(step - 1)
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
      const queue = up.files.map((f) => ({ ...f, file: f.slot === 'outfit' ? outfitFile : null }))
      let r = 0
      queue.forEach((f) => { if (f.slot === 'ref') f.file = form.refs[r++] })
      for (let i = 0; i < queue.length; i++) {
        setProgress(`Uploading photo ${i + 1} of ${queue.length}...`)
        const res = await fetch(queue[i].url, {
          method: 'PUT',
          headers: { 'content-type': queue[i].file.type, 'x-upsert': 'false' },
          body: queue[i].file,
        })
        if (!res.ok) throw new Error('A photo didn\'t upload. Check your connection and try again.')
      }

      setProgress('Putting your name down...')
      const { refs, outfit, ...rest } = form
      const saved = await post('/api/collab-apply', { ...rest, uploadId: up.uploadId })
      if (saved.preview) return setState('preview')
      setState('done')
    } catch (e) {
      setError(e.message)
      setState('form')
    }
  }

  if (state === 'bounced') return <Bounced onBack={() => { setState('form'); set({ door: blank.door }) }} />
  if (state === 'done' || state === 'preview') return <Done form={form} preview={state === 'preview'} />

  const id = STEPS[step].id
  return (
    <main className="cx-shell">
      <Progress step={step} total={total} />
      <form
        className="cx-card"
        noValidate
        onSubmit={(e) => { e.preventDefault(); next() }}
        aria-busy={state === 'sending'}
      >
        <input className="cx-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website"
          value={form.website} onChange={(e) => set({ website: e.target.value })} />
        <div ref={headRef} tabIndex={-1} className="cx-step" key={id}>
          {id === 'rope' && <Rope />}
          {id === 'door' && <Door form={form} set={set} />}
          {id === 'you' && <You form={form} set={set} />}
          {id === 'character' && <Character form={form} set={set} />}
          {id === 'look' && <Look form={form} set={set} />}
          {id === 'refs' && <Refs form={form} set={set} setError={setError} />}
          {id === 'rules' && <Rules form={form} set={set} />}
          {id === 'fit' && <Fit form={form} set={set} setError={setError} />}
          {id === 'story' && <Story form={form} set={set} />}
          {id === 'reel' && <Reel form={form} set={set} />}
          {id === 'fine' && <Fine form={form} set={set} />}
        </div>

        <p className="cx-error" role="alert" aria-live="assertive">{error}</p>

        <div className="cx-nav">
          {step > 0 && (
            <button type="button" className="cx-btn ghost" onClick={back} disabled={state === 'sending'}>Back</button>
          )}
          <button type="submit" className="cx-btn" disabled={state === 'sending'}>
            {state === 'sending' ? progress : step === 0 ? 'Request an invitation' : step === total - 1 ? 'Send my request' : 'Next'}
          </button>
        </div>
      </form>
      <Footer />
    </main>
  )
}

async function post(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went sideways. Try again in a minute.')
  return data
}

/* ── screens ─────────────────────────────────────────── */

function Rope() {
  return (
    <>
      <Seal />
      <p className="cx-eyebrow">New Year's Eve · By invitation</p>
      <h1 className="cx-hero">{EVENT.name}</h1>
      <p className="cx-presenter">{EVENT.presenter}</p>
      <p className="cx-lede">
        {EVENT.host} is hosting New Year's Eve, and the guest list is AI characters only. Black tie, a red
        carpet, a step and repeat, a photo booth, and a midnight post where five guests share collab credit on
        Kate's grid. Every other guest gets their own photo booth collab on New Year's Day.
      </p>
      <div className="cx-honest">
        <p className="cx-eyebrow">The honest bit</p>
        <p>
          You send your character's refs and house rules. We make the photos with AI. You approve every
          slide before anything posts, and everything gets labelled as AI. Real faces never get in.
        </p>
      </div>
      <dl className="cx-facts">
        <div><dt>Guest list</dt><dd>{EVENT.guestCap} characters, max</dd></div>
        <div><dt>Closes</dt><dd>{EVENT.closesLabel}</dd></div>
        <div><dt>Dress code</dt><dd>{EVENT.dressCode}</dd></div>
      </dl>
      <p className="cx-fine">Takes about 6 minutes. Have 3 to 6 photos of your character ready.</p>
    </>
  )
}

function Door({ form, set }) {
  const q = (key, label) => (
    <YesNo label={label} value={form.door[key]} onChange={(v) => set({ door: { ...form.door, [key]: v } })} />
  )
  return (
    <>
      <StepHead eyebrow="Door check" title="Quick ID check at the door" />
      {q('adult', 'Are you 18 or older?')}
      {q('characterAdult', 'Is your character 18+ and clearly adult-looking?')}
      {q('photoreal', 'Is your character photorealistic AI? (Not illustrated, anime or 3D.)')}
    </>
  )
}

function You({ form, set }) {
  return (
    <>
      <StepHead eyebrow="You" title="First, the human behind her" />
      <Field label="Your name" value={form.applicantName} onChange={(v) => set({ applicantName: v })} autoComplete="name" max={80} />
      <Field label="Your email" type="email" value={form.email} onChange={(v) => set({ email: v })} autoComplete="email" max={200}
        hint="This is where your yes (or no) lands on 22 December." />
      <Field label="Your Instagram" prefix="@" value={form.applicantIg} onChange={(v) => set({ applicantIg: v })} max={31} autoComplete="off" />
    </>
  )
}

function Character({ form, set }) {
  return (
    <>
      <StepHead eyebrow="Your character" title="Now introduce her" />
      <Field label="Character name" value={form.characterName} onChange={(v) => set({ characterName: v })} max={80} />
      <Field label="Character's Instagram" prefix="@" value={form.characterIg} onChange={(v) => set({ characterIg: v })} max={31}
        hint="It needs to be a public account. Instagram won't let private accounts be collaborators on public posts." />
      <Field label="One-line bio" value={form.bio} onChange={(v) => set({ bio: v })} max={160} />
      <div className="cx-row">
        <Field label="Personality in 3 words" placeholder="Chaotic, loyal, loud" value={form.personality} onChange={(v) => set({ personality: v })} max={80} />
        <Field label="Style in 3 words" placeholder="Y2K, glossy, minimal" value={form.style} onChange={(v) => set({ style: v })} max={80} />
      </div>
    </>
  )
}

function Look({ form, set }) {
  return (
    <>
      <StepHead eyebrow="The look" title="What makes her, her" />
      <div className="cx-row">
        <Field label="Hair" placeholder="Platinum bob, blunt fringe" value={form.hair} onChange={(v) => set({ hair: v })} max={120} />
        <Field label="Eyes" placeholder="Green, heavy liner" value={form.eyes} onChange={(v) => set({ eyes: v })} max={120} />
      </div>
      <Field label="Skin" placeholder="Deep brown, freckles across the nose" value={form.skin} onChange={(v) => set({ skin: v })} max={120} />
      <Area label="Signature details" placeholder="Tattoos, nails, jewelry, the septum ring she never takes out" value={form.signature}
        onChange={(v) => set({ signature: v })} max={400} />
    </>
  )
}

function Refs({ form, set, setError }) {
  return (
    <>
      <StepHead eyebrow="Reference photos" title="Show us her face" />
      <p className="cx-lede sm">3 to 6 photos. One front-on face, one three-quarter angle and one full body, at minimum.</p>
      <div className="cx-goodbad">
        <div className="good">
          <p className="cx-eyebrow">Yes please</p>
          <p>Clear face, good light, her alone in the frame, no filters.</p>
        </div>
        <div className="bad">
          <p className="cx-eyebrow">Hard pass</p>
          <p>Blurry mirror selfies, other people, watermarks, heavy filters, sunglasses on every shot.</p>
        </div>
      </div>
      <PhotoPicker files={form.refs} max={6} onChange={(refs) => set({ refs })} setError={setError} />
    </>
  )
}

function Rules({ form, set }) {
  return (
    <>
      <StepHead eyebrow="House rules" title="Her non-negotiables" />
      <p className="cx-lede sm">We follow these to the letter. Keep them short and specific.</p>
      <Area label="She NEVER..." placeholder="Wears pink. Smiles with teeth. Is seen without her nails done." value={form.rulesNever}
        onChange={(v) => set({ rulesNever: v })} max={600} />
      <Area label="She ALWAYS..." placeholder="Has the septum ring. Wears gold, never silver. Holds a drink in her left hand." value={form.rulesAlways}
        onChange={(v) => set({ rulesAlways: v })} max={600} />
    </>
  )
}

function Fit({ form, set, setError }) {
  return (
    <>
      <StepHead eyebrow="Party fit" title="What's she wearing?" />
      <p className="cx-lede sm">Dress code: {EVENT.dressCode}</p>
      <Choice name="outfit" value={form.outfitChoice} onChange={(v) => set({ outfitChoice: v })}
        options={[['pick', 'Pick a vibe'], ['own', 'Upload her outfit'], ['stylist', 'Let Kate\'s stylist choose']]} />
      {form.outfitChoice === 'pick' && (
        <Choice name="vibe" value={form.outfitVibe} onChange={(v) => set({ outfitVibe: v })} options={OUTFIT_VIBES.map((o) => [o, o])} small />
      )}
      {form.outfitChoice === 'own' && (
        <PhotoPicker files={form.outfit ? [form.outfit] : []} max={1} onChange={(f) => set({ outfit: f[0] || null })} setError={setError} label="Outfit reference" />
      )}
      {form.outfitChoice && (
        <Area label="Anything else about the look? (optional)" value={form.outfitNotes} onChange={(v) => set({ outfitNotes: v })} max={400} />
      )}
    </>
  )
}

function Story({ form, set }) {
  const toggle = (key) => {
    let next = form.comfort.includes(key) ? form.comfort.filter((c) => c !== key) : [...form.comfort, key]
    if (key === 'hands-off' && !form.comfort.includes(key)) next = ['hands-off']
    else next = next.filter((c) => key === 'hands-off' || c !== 'hands-off')
    set({ comfort: next })
  }
  return (
    <>
      <StepHead eyebrow="The story" title="How does she know Kate?" />
      <Choice name="knows" value={form.knowsKate} onChange={(v) => set({ knowsKate: v })} options={KNOWS_KATE.map((o) => [o, o])} small />
      <Area label="Give us the backstory (optional)" placeholder="Shared an Uber in Milan and haven't stopped texting since" value={form.story}
        onChange={(v) => set({ story: v })} max={600} />
      <Field label="Where is she at midnight?" placeholder="Kissing a stranger, or crying in the bathroom at 12:04" value={form.midnightPlan}
        onChange={(v) => set({ midnightPlan: v })} max={300} />
      <fieldset className="cx-field">
        <legend className="cx-label">In photos with Kate, she's comfortable with</legend>
        <div className="cx-chips">
          {COMFORT.map(([key, label]) => (
            <label key={key} className={'cx-chip' + (form.comfort.includes(key) ? ' on' : '')}>
              <input type="checkbox" checked={form.comfort.includes(key)} onChange={() => toggle(key)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  )
}

function Reel({ form, set }) {
  return (
    <>
      <StepHead eyebrow="Arrival reels" title="Filming her arrival?" />
      <p className="cx-lede sm">
        If she gets in, you can make a reel of her arriving at {EVENT.name}. Accepted guests get a venue kit
        (the building, the door, the step and repeat, the lighting) and a pack of official clips of Kate waving
        her in, so every reel looks like the same party.
      </p>
      <YesNo label="Do you want the venue kit and Kate cameo pack?" value={form.reel} onChange={(v) => set({ reel: v })}
        yes="Yes, I'm making a reel" no="Photos only for me" />
      <p className="cx-fine">
        Reel rules: use Kate's official clips and never generate Kate yourself, label it as AI, use {EVENT.hashtag}, and post
        inside the drop window on New Year's Eve. Use any sound you like.
      </p>
    </>
  )
}

function Fine({ form, set }) {
  const box = (key, label) => (
    <label className="cx-check">
      <input type="checkbox" checked={form.fine[key]} onChange={(e) => set({ fine: { ...form.fine, [key]: e.target.checked } })} />
      <span>{label}</span>
    </label>
  )
  const opt = (key, label) => (
    <label className="cx-check">
      <input type="checkbox" checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} />
      <span>{label}</span>
    </label>
  )
  return (
    <>
      <StepHead eyebrow="The fine print" title="The boring bit that keeps everyone safe" />
      <div className="cx-checks">
        {box('aiGenerated', 'This character is AI-generated and isn\'t based on a real person\'s face.')}
        {box('rights', 'I created this character, or I have the right to use it.')}
        {box('refsUse', `You can use my reference photos for ${EVENT.name} only, and nothing else.`)}
        {box('pullSlides', 'I understand I can ask for my slides to be pulled at any time, and they will be.')}
      </div>
      <p className="cx-eyebrow cx-gap">Optional</p>
      <div className="cx-checks">
        {opt('futureEvents', 'Invite me to future her.exe events.')}
        {opt('sponsoredLooks', 'I\'m open to sponsored looks from designers at future events. (Always disclosed, always labelled.)')}
      </div>
    </>
  )
}

function Done({ form, preview }) {
  const [busy, setBusy] = useState(false)
  return (
    <main className="cx-shell">
      <section className="cx-card cx-done">
        {preview && (
          <p className="cx-preview">Preview mode: the database isn't connected yet, so nothing was sent or saved.</p>
        )}
        <Seal />
        <p className="cx-eyebrow">Request received</p>
        <h1 className="cx-hero sm">Your name is on the list.</h1>
        <p className="cx-presenter">Pending confirmation</p>
        <p className="cx-lede">
          A real person reads every request. You'll hear back at <strong>{form.email || 'your email'}</strong> on
          22 December, yes or no. Nobody gets left on read.
        </p>

        <div className="cx-share">
          <div>
            <p className="cx-eyebrow">Tell everyone</p>
            <p>Post your invitation to your Story with {EVENT.hashtag}, and tag your hostess @{EVENT.hostIg}.</p>
          </div>
          <button className="cx-btn" disabled={busy} onClick={async () => {
            setBusy(true)
            try { await downloadStoryCard(form.characterName) } finally { setBusy(false) }
          }}>
            {busy ? 'Printing it...' : 'Get my Story invitation'}
          </button>
        </div>

        <h2 className="cx-h2">What happens next</h2>
        <ol className="cx-timeline">
          {TIMELINE.map(([when, what]) => (
            <li key={when}><span>{when}</span>{what}</li>
          ))}
        </ol>

        {form.reel && (
          <div className="cx-honest">
            <p className="cx-eyebrow">Your reel</p>
            <p>
              If she gets in, your acceptance email has the venue kit, Kate's cameo pack and the exact drop window.
              The best arrivals make Kate's red carpet roundup on New Year's Day.
            </p>
          </div>
        )}
      </section>
      <Footer />
    </main>
  )
}

function Bounced({ onBack }) {
  return (
    <main className="cx-shell">
      <section className="cx-card cx-done">
        <p className="cx-eyebrow">Door check</p>
        <h1 className="cx-hero sm">Not this party, angel.</h1>
        <p className="cx-lede">
          {EVENT.name} is for adults with photorealistic, clearly adult characters only. That's a hard rule, and it
          isn't personal. If you ticked the wrong box, go back and fix it.
        </p>
        <div className="cx-nav"><button className="cx-btn ghost" onClick={onBack}>Go back</button></div>
      </section>
      <Footer />
    </main>
  )
}

function Closed() {
  return (
    <main className="cx-shell">
      <section className="cx-card cx-done">
        <p className="cx-eyebrow">{EVENT.name}</p>
        <h1 className="cx-hero sm">The guest list is closed.</h1>
        <p className="cx-lede">
          RSVPs closed {EVENT.closesLabel}. Follow @{EVENT.hostIg} for the red carpet, and tick "invite me to future
          events" next time, because there will be a next time.
        </p>
      </section>
      <Footer />
    </main>
  )
}

/* ── pieces ──────────────────────────────────────────── */

function Progress({ step, total }) {
  return (
    <div className="cx-progress" aria-label={`Step ${step + 1} of ${total}`}>
      <span className="cx-wm">{EVENT.name}</span>
      <div className="cx-bar"><span style={{ width: `${((step + 1) / total) * 100}%` }} /></div>
      <span className="cx-count">{String(step + 1).padStart(2, '0')}/{total}</span>
    </div>
  )
}

function Seal() {
  return <span className="cx-seal" aria-hidden="true">{EVENT.monogram}</span>
}

function StepHead({ eyebrow, title }) {
  return (
    <>
      <p className="cx-eyebrow">{eyebrow}</p>
      <h1 className="cx-title">{title}</h1>
    </>
  )
}

let uid = 0
const useId = () => useMemo(() => 'cx' + ++uid, [])

function Field({ label, hint, prefix, value, onChange, max, type = 'text', ...rest }) {
  const id = useId()
  return (
    <div className="cx-field">
      <label className="cx-label" htmlFor={id}>{label}</label>
      <div className={'cx-input' + (prefix ? ' has-prefix' : '')}>
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} type={type} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? id + 'h' : undefined} {...rest} />
      </div>
      {hint && <p className="cx-fine" id={id + 'h'}>{hint}</p>}
    </div>
  )
}

function Area({ label, value, onChange, max, ...rest }) {
  const id = useId()
  return (
    <div className="cx-field">
      <label className="cx-label" htmlFor={id}>{label}</label>
      <textarea id={id} className="cx-input" rows={3} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} {...rest} />
      {max && value.length > max * 0.8 && <p className="cx-fine">{max - value.length} characters left</p>}
    </div>
  )
}

function YesNo({ label, value, onChange, yes = 'Yes', no = 'No' }) {
  const id = useId()
  return (
    <fieldset className="cx-field">
      <legend className="cx-label">{label}</legend>
      <div className="cx-chips">
        {[[true, yes], [false, no]].map(([v, text]) => (
          <label key={String(v)} className={'cx-chip' + (value === v ? ' on' : '')}>
            <input type="radio" name={id} checked={value === v} onChange={() => onChange(v)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Choice({ name, value, onChange, options, small }) {
  return (
    <div className={'cx-chips' + (small ? ' sm' : ' big')} role="radiogroup">
      {options.map(([v, text]) => (
        <label key={v} className={'cx-chip' + (value === v ? ' on' : '')}>
          <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
          {text}
        </label>
      ))}
    </div>
  )
}

function PhotoPicker({ files, max, onChange, setError, label = 'Add photos' }) {
  const inputRef = useRef(null)
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])

  const add = (list) => {
    const incoming = [...list]
    const bad = incoming.find((f) => !IMG_TYPES.includes(f.type))
    const big = incoming.find((f) => f.size > MAX_MB * 1024 * 1024)
    if (bad) return setError('JPG, PNG or WebP only. (iPhone HEIC photos: screenshot them or export as JPG.)')
    if (big) return setError(`Keep each photo under ${MAX_MB} MB.`)
    setError('')
    onChange([...files, ...incoming].slice(0, max))
  }

  return (
    <div className="cx-photos">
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
