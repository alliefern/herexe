// Prompt library + group prompt generator (Allie, 16 Dec).
// Guests keep face refs (and optional body refs) plus a written description of their character.
// The generator turns a library prompt into a copy-ready prompt with the reference order spelled out,
// pulling in the refs and description of anyone they've both said yes to in Find friends (data.crew,
// which the server only fills for consented, still-opted-in partners, and never with Kate).
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Modal } from './Lounge'
import { CATEGORIES, CAMERAS, MAX_PEOPLE, REELS, buildPrompt, isKate, venueImg, venuePng } from './prompts'

export default function PromptLibrary({ data, act, client, say, go }) {
  const [cat, setCat] = useState(CATEGORIES[0].key)
  const [open, setOpen] = useState(null) // { category, prompt }
  const category = CATEGORIES.find((c) => c.key === cat)

  return (
    <>
      <section>
        <p className="lx-gold">Prompt library</p>
        <h1 className="lx-h1 md">Steal these. Make them yours.</h1>
        <p className="lx-sub">Pick a moment, add who’s in it, copy. Optional, obviously.</p>
      </section>

      <Refs me={data.me} act={act} client={client} say={say} />

      <section className="lx-block">
        <div className="pl-cats" role="tablist" aria-label="Prompt categories">
          {CATEGORIES.map((c) => (
            <button key={c.key} role="tab" aria-selected={cat === c.key} className={cat === c.key ? 'on' : ''} onClick={() => setCat(c.key)}>{c.name}</button>
          ))}
        </div>
        {category.chaos && <p className="cx-fine pl-note">Messy, fun and tasteful. Nothing explicit, nobody hurt.</p>}
        {category.series && <p className="cx-fine pl-note">Carousels: one prompt per slide, same people, same outfits.</p>}
        <div className="pl-grid">
          {category.prompts.map((p) => {
            const venue = p.venue || p.slides?.find((s) => s.venue)?.venue
            return (
              <button key={p.key} className="pl-card" onClick={() => setOpen({ category, prompt: p })}>
                <span className={'pl-pic ' + category.key}>{venue && <img src={venueImg(venue)} alt="" loading="lazy" />}</span>
                <span className="pl-t">{p.title}</span>
                <span className="pl-tags">
                  {p.slides ? <i>{p.slides.length} slides</i> : <i>{p.type === 'selfie' ? 'Selfie' : 'Photo'}</i>}
                  {venue && <i className="g">Venue match</i>}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <Reels onOpen={(ep) => setOpen({ category: { key: 'reels', name: `Reels series · Episode ${ep.ep}`, chaos: ep.chaos }, prompt: ep })} />

      {open && <Builder {...open} data={data} say={say} go={go} onClose={() => setOpen(null)} />}
    </>
  )
}

// ─────────────────────────────────────────────────────────────
// Your refs: face (up to 3), body (optional, up to 2), and a description for the AI.
// ─────────────────────────────────────────────────────────────
function Refs({ me, act, client, say }) {
  const [look, setLook] = useState(me.look || '')
  const [fit, setFit] = useState(me.outfit_desc || '')
  const [file, setFile] = useState(null) // { kind, file }
  const [attest, setAttest] = useState(false)
  const [busy, setBusy] = useState(false)
  const pick = useRef()
  const kindRef = useRef('face')
  const preview = useMemo(() => (file ? URL.createObjectURL(file.file) : null), [file])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])
  const changed = look !== (me.look || '') || fit !== (me.outfit_desc || '')

  async function save() {
    setBusy(true)
    try {
      const path = await client.upload(file.kind, file.file)
      if (await act('profile', { ref: { kind: file.kind, path }, attest }, file.kind === 'face' ? 'Face ref added.' : 'Body ref added.')) { setFile(null); setAttest(false) }
    } catch (e) { say(e.message) }
    setBusy(false)
  }
  const add = (kind) => { kindRef.current = kind; pick.current.click() }

  const row = (kind, label, max, hint) => (
    <div className="pl-refrow">
      <span className="pl-refl">{label}<small>{hint}</small></span>
      <div className="pl-refs">
        {me.refs[kind].map((r, i) => (
          <figure key={r.path} className="pl-ref">
            {r.url ? <img src={r.url} alt={`${label} ${i + 1}`} /> : <span>?</span>}
            <button aria-label={`Remove ${label.toLowerCase()} ${i + 1}`} onClick={() => act('profile', { ref: { kind, remove: r.path } }, 'Removed.')}>×</button>
          </figure>
        ))}
        {file?.kind === kind && <figure className="pl-ref new"><img src={preview} alt="" /></figure>}
        {me.refs[kind].length + (file?.kind === kind ? 1 : 0) < max && !me.muted && (
          <button className="pl-ref add" onClick={() => add(kind)} aria-label={`Add a ${label.toLowerCase()}`}>+</button>
        )}
      </div>
    </div>
  )

  return (
    <section className="lx-block pl-mine">
      <div className="lx-row pl-mine-h">
        <p className="lx-gold">Your refs</p>
        <span className="cx-fine">Only guests you’ve both said yes to can use these.</span>
      </div>
      {row('face', 'Face', 3, 'Up to 3, clear and front-on')}
      {row('body', 'Body', 2, 'Optional, full length')}
      <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" hidden
        onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) { setFile({ kind: kindRef.current, file: f }); setAttest(false) } }} />
      {file && (
        <div className="lx-attest">
          <label className="cx-check sm">
            <input type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} />
            <span>My photorealistic AI character (or one I have rights to), clearly 18+, no real person’s face, not Kate.</span>
          </label>
          <div className="lx-row">
            <button className="cx-btn xs" disabled={!attest || busy} onClick={save}>{busy ? 'Uploading…' : 'Use it'}</button>
            <button className="lx-link" onClick={() => setFile(null)}>Cancel</button>
          </div>
        </div>
      )}
      <div className="pl-words">
        <label>
          <span className="cx-label">Describe {me.character_name} for the AI</span>
          <textarea className="cx-input" rows={2} maxLength={400} value={look} onChange={(e) => setLook(e.target.value)}
            placeholder="Late 20s, sleek black bob, green eyes, olive skin, beauty mark above the lip, tall and curvy" />
        </label>
        <label>
          <span className="cx-label">Your outfit, in words</span>
          <textarea className="cx-input" rows={2} maxLength={300} value={fit} onChange={(e) => setFit(e.target.value)}
            placeholder="Strapless silver satin column gown, opera gloves, diamond drop earrings" />
        </label>
      </div>
      <div className="lx-row">
        <span className="cx-fine">Goes into every prompt, so the AI gets the words and the pictures.</span>
        <button className="cx-btn sm ghost" disabled={!changed} onClick={() => act('profile', { look, outfit_desc: fit }, 'Saved.')}>Save</button>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────
// The generator: who's in it, camera, then the prompt and the order to attach things.
// ─────────────────────────────────────────────────────────────
const blankOther = () => ({ id: 'other', name: '', look: '', count: 1 })

function Builder({ category, prompt, data, say, go, onClose }) {
  const me = data.me
  const crew = data.crew || []
  const slides = prompt.slides || [prompt]
  const [slide, setSlide] = useState(0)
  const [count, setCount] = useState(1)
  const [slots, setSlots] = useState([]) // people 2..n: { id } from crew, or an 'other'
  const [perFace, setPerFace] = useState(3)
  const [withBody, setWithBody] = useState(true)
  const [cams, setCams] = useState(() => slides.map((s) => s.camera || prompt.camera))
  const [withVenue, setWithVenue] = useState(true)
  const [variant, setVariant] = useState(0)
  const v = prompt.variants?.[variant]
  // A Reels twist variant can swap the scene. Its pose and solo/group text win over the episode's.
  const s = v ? { ...slides[slide], ...v, pose: v.pose || slides[slide].pose } : slides[slide]
  const venue = withVenue ? s.venue || null : null
  // A co-star twist ("same dress as a friend") needs a consented Find friends partner: no solo,
  // no typed-in names, never Kate. Nobody gets cast in your drama without saying yes first.
  const costar = Boolean(v?.costar)
  const minCount = costar ? 2 : 1
  useEffect(() => { if (count < minCount) setCount(minCount) }, [minCount])

  // Keep the slots list the same length as the slider.
  useEffect(() => {
    setSlots((old) => Array.from({ length: count - 1 }, (_, i) => old[i] || { id: '' }))
  }, [count])
  const taken = slots.map((x) => x.id)
  const setSlot = (i, v) => setSlots((old) => old.map((x, j) => (j === i ? v : x)))

  const people = [
    { name: me.character_name, look: me.look, outfit: me.outfit_desc,
      face: Math.min(perFace, me.refs.face.length), body: withBody ? me.refs.body.length : 0,
      faceSrc: me.refs.face.map((r) => r.url), bodySrc: me.refs.body.map((r) => r.url) },
    ...slots.map((x) => {
      if (x.id === 'other') return { name: x.name.trim() || 'Guest', look: x.look, outfit: '', face: x.count, body: 0, other: true }
      const c = crew.find((g) => g.id === x.id)
      if (!c) return null
      return { name: c.character_name, look: c.look, outfit: c.outfit_desc, face: Math.min(perFace, c.face.length), body: withBody ? c.body.length : 0, faceSrc: c.face, bodySrc: c.body }
    }),
  ]
  const missing = people.some((p) => p === null) || (costar && people.some((p) => p?.other))
  const kate = people.some((p) => p?.other && isKate(p.name))
  const ready = !missing && !kate && people.length === count && Boolean(count === 1 ? s.solo : s.group)
  const out = ready ? buildPrompt({ shot: s, people, camera: cams[slide], venue, chaos: category.chaos || s.chaos }) : null

  async function copy() {
    try { await navigator.clipboard.writeText(out.text); say('Copied. Go make something gorgeous.') }
    catch { say('Couldn’t copy. Select the text and copy it yourself.') }
  }

  return (
    <Modal onClose={onClose} label={prompt.title}>
      <p className="lx-gold">{category.name}</p>
      <h2 className="lx-h2">{prompt.title}</h2>

      {prompt.hook && (
        <div className="pl-ep">
          <p className="pl-ep-date">{prompt.date}</p>
          <p className="pl-hook">{prompt.hook}</p>
          <ol className="pl-beats">{prompt.beats.map((b) => <li key={b}>{b}</li>)}</ol>
        </div>
      )}
      {prompt.variants && (
        <div className="pl-slides" role="tablist" aria-label="Pick your twist">
          {prompt.variants.map((x, i) => <button key={x.key} role="tab" aria-selected={variant === i} className={variant === i ? 'on' : ''} onClick={() => setVariant(i)}>{x.label}</button>)}
        </div>
      )}
      {costar && <p className="pl-warn">Co-stars come from Find friends only, so they’ve already said yes. Keep it a friendly rivalry, nobody’s the villain, and check they’re happy with it before it posts.</p>}

      {slides.length > 1 && (
        <div className="pl-slides" role="tablist" aria-label="Slides">
          {slides.map((x, i) => <button key={x.label} role="tab" aria-selected={slide === i} className={slide === i ? 'on' : ''} onClick={() => setSlide(i)}>{i + 1}. {x.label}</button>)}
        </div>
      )}

      <div className="pl-step">
        <label className="pl-count">
          <span className="cx-label">People in the photo <b>{count}</b></span>
          <input type="range" min={minCount} max={MAX_PEOPLE} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-valuetext={`${count} ${count === 1 ? 'person' : 'people'}`} />
        </label>
        <ol className="pl-who">
          <li><span className="pl-n">1</span><b>{me.character_name}</b><span className="cx-fine">You</span></li>
          {slots.map((x, i) => (
            <li key={i}>
              <span className="pl-n">{i + 2}</span>
              <div className="lx-grow">
                <select className="cx-input pl-sel" value={x.id} onChange={(e) => setSlot(i, e.target.value === 'other' ? blankOther() : { id: e.target.value })} aria-label={`Person ${i + 2}`}>
                  <option value="" disabled>Who’s this?</option>
                  {crew.map((g) => <option key={g.id} value={g.id} disabled={taken.includes(g.id) && x.id !== g.id}>{g.character_name}</option>)}
                  {!costar && <option value="other">Someone else (type it)</option>}
                </select>
                {x.id === 'other' && (
                  <div className="pl-other">
                    <input className="cx-input" maxLength={60} placeholder="Name" value={x.name} onChange={(e) => setSlot(i, { ...x, name: e.target.value })} />
                    <input className="cx-input" maxLength={300} placeholder="What they look like" value={x.look} onChange={(e) => setSlot(i, { ...x, look: e.target.value })} />
                    <select className="cx-input" value={x.count} onChange={(e) => setSlot(i, { ...x, count: Number(e.target.value) })} aria-label="Reference images you’ll attach">
                      {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n} ref{n === 1 ? '' : 's'}</option>)}
                    </select>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
        {count > 1 && !crew.length && costar && <p className="pl-warn">This twist needs a friend who’s said yes to a shoot with you. Pick another twist, or ask someone in Find friends first.</p>}
        {count > 1 && !crew.length && (
          <p className="cx-fine">Friends show up here once you’ve both said yes in <button className="lx-link" onClick={() => { onClose(); go('friends') }}>Find friends</button>.</p>
        )}
        {kate && <p className="pl-warn">Kate isn’t on the menu. Use her official cameo pack from the guest kit.</p>}
      </div>

      <div className="pl-step pl-opts">
        <div>
          <span className="cx-label">Camera</span>
          <div className="pl-chips">
            {CAMERAS.map(([k, n]) => <button key={k} className={cams[slide] === k ? 'on' : ''} aria-pressed={cams[slide] === k} onClick={() => setCams((c) => c.map((v, i) => (i === slide ? k : v)))}>{n}</button>)}
          </div>
        </div>
        <div className="pl-toggles">
          <label className="pl-mini">Face refs each
            <select className="cx-input" value={perFace} onChange={(e) => setPerFace(Number(e.target.value))}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <label className={'lx-optin sm' + (withBody ? ' on' : '')}><input type="checkbox" checked={withBody} onChange={(e) => setWithBody(e.target.checked)} /><span className="lx-switch" aria-hidden="true" /><span>Body refs</span></label>
          {s.venue && <label className={'lx-optin sm' + (withVenue ? ' on' : '')}><input type="checkbox" checked={withVenue} onChange={(e) => setWithVenue(e.target.checked)} /><span className="lx-switch" aria-hidden="true" /><span>Venue image</span></label>}
        </div>
      </div>

      {out && (
        <div className="pl-out">
          <div className="lx-row pl-out-h">
            <p className="lx-gold">Attach in this order <span className="pl-total">{out.refs.length} image{out.refs.length === 1 ? '' : 's'}</span></p>
            <button className="cx-btn sm" onClick={copy}>Copy prompt</button>
          </div>
          {out.refs.length ? (
            <ol className="pl-order">
              {out.refs.map((r) => (
                <li key={r.n}>
                  {r.venue ? <a href={venuePng(r.venue)} download title="Download the venue image"><img src={venueImg(r.venue)} alt="" /></a>
                    : r.src ? <a href={r.src} target="_blank" rel="noreferrer"><img src={r.src} alt="" /></a> : <span className="pl-ph" />}
                  <span><b>Image {r.n}</b>{r.who === 'Venue' ? `Venue: ${r.what}` : `${r.who} · ${r.what}`}</span>
                </li>
              ))}
            </ol>
          ) : <p className="cx-fine">No images yet. Add your face refs above for a much closer likeness.</p>}
          {!me.refs.face.length && out.refs.length > 0 && <p className="pl-warn">You haven’t added your face refs yet, so you’re going on words alone.</p>}
          <textarea className="cx-input pl-text" readOnly value={out.text} rows={10} onFocus={(e) => e.target.select()} aria-label="Your prompt" />
          {venue && <div className="cx-actions"><a className="cx-btn sm ghost" href={venuePng(venue)} download>Download venue image</a></div>}
          <p className="cx-fine">Label it as AI when you post. Want Kate in it? Cameo pack only, never generate her.</p>
        </div>
      )}
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────
// Make it a Reels series: nine episodes from the invite to the walk home, dated so they land before the night.
// ─────────────────────────────────────────────────────────────
function Reels({ onOpen }) {
  return (
    <section className="lx-block pl-reels">
      <div className="lx-block-h">
        <p className="lx-gold">Make it a Reels series</p>
        <h2 className="lx-h2">Nine episodes. One very good night.</h2>
        <p className="lx-sub">Post the lead-up so your followers are invested by the time you hit the carpet. Each episode comes with a hook, the beats and a prompt for the key frame. Label every one as AI.</p>
      </div>
      <ol className="pl-eps">
        {REELS.map((ep) => (
          <li key={ep.key}>
            <button className={'pl-epi' + (ep.twist ? ' twist' : '')} onClick={() => onOpen(ep)}>
              <span className="pl-epn">{ep.ep}</span>
              <span className="lx-grow">
                <span className="pl-ept">{ep.title}</span>
                <span className="pl-eph">{ep.hook}</span>
              </span>
              <span className="pl-epd">{ep.date}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
