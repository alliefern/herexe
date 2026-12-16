import React, { useRef } from 'react'
import { useGlassMotion } from './lounge/motion'

// The glass page shell (Allie, 16 Dec): a floating glass bar, a venue photo fading into black,
// a two-line headline, and the page sitting in a glass frame lifted over the fade.
export default function GlassPage({ img, photo, eyebrow, lines, nav = null, right = null, demo = false, motionKey = 'page', small = true, children }) {
  const root = useRef(null)
  useGlassMotion(root, motionKey, true)
  return (
    <div className="lx glass gx-page" ref={root}>
      {demo && <p className="lx-demo">Preview with sample guests. Nothing here is real or saved.</p>}
      <header className="gx-bar">
        <a className="gx-brand" href="/collab" aria-label="After Hours: 2027, a her.exe event">
          <b>AFTER HOURS: 2027</b>
          <small>A HER.EXE EVENT</small>
        </a>
        <nav className="gx-tabs" aria-label="Sections">{nav}</nav>
        {right && <span className="gx-me">{right}</span>}
      </header>
      <section className={'gx-hero' + (small ? ' sm' : '')} data-photo={photo}>
        <div className="gx-hero-img" aria-hidden="true"><img src={img} alt="" fetchpriority="high" /></div>
        <div className="gx-hero-copy">
          {eyebrow && <p className="gx-eyebrow"><i aria-hidden="true" /> {eyebrow}</p>}
          {lines && (
            <h1 className="gx-h1">
              {lines.map((l) => <span key={l} className="gx-line"><span>{l}</span></span>)}
            </h1>
          )}
        </div>
      </section>
      <div className="gx-frame">{children}</div>
    </div>
  )
}
