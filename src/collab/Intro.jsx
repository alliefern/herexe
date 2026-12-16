import React, { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { LOGO_W, LOGO_H, LOGO_PATHS } from './logoPaths'

// First visit of the day (Allie, 16 Dec): the page blurs behind a dim glass veil, the After Hours logo
// traces itself in white, fills in, and the veil lifts. About three seconds; tap, click or Esc to skip.
export const INTRO_KEY = 'ah-intro-day'
export const today = () => new Date().toLocaleDateString('en-CA')

export default function Intro() {
  const root = useRef(null)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(INTRO_KEY, today()) } catch {}
    const el = root.current
    const paths = el.querySelectorAll('path')
    const tl = gsap.timeline({ onComplete: () => setGone(true) })
    gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 })
    tl.to(paths, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: { amount: 0.6 } })
      .to(paths, { fillOpacity: 1, strokeOpacity: 0, duration: 0.5, ease: 'power1.out' }, '-=0.3')
      .to(el.querySelector('svg'), { scale: 1.04, duration: 0.6, ease: 'power2.in' }, '+=0.25')
      .to(el, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' }, '<')
    const skip = () => tl.progress(1)
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip() }
    el.addEventListener('pointerdown', skip)
    addEventListener('keydown', onKey)
    return () => { tl.kill(); removeEventListener('keydown', onKey) }
  }, [])

  if (gone) return null
  return (
    <div className="ah-intro" ref={root} role="presentation">
      <svg viewBox={`0 0 ${LOGO_W} ${LOGO_H}`} aria-label="After Hours, a her.exe event" role="img">
        {LOGO_PATHS.map((d, i) => <path key={i} d={d} pathLength="1" />)}
      </svg>
      <button className="ah-intro-skip" type="button">Skip</button>
    </div>
  )
}
