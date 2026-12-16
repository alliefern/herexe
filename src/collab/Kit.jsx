import React from 'react'
import { EVENT, HERO, KIT, TIMELINE, VENUE } from './content'
import GlassPage from './GlassPage'
import { Footer } from './Apply'

// Unlisted page linked from the acceptance email. Nothing private lives here:
// the kit files are hosted wherever Allie puts them (set the links in content.js).
export default function Kit() {
  const link = (url, label) =>
    url ? <a className="cx-btn" href={url} target="_blank" rel="noreferrer">{label}</a>
        : <span className="cx-btn ghost" aria-disabled="true">{label}: landing 23 December</span>

  return (
    <GlassPage photo="kit" img={HERO.kit} eyebrow="Guest kit · You're in" lines={['Everything for', 'your night']}>
    <main className="cx-shell">
      <section className="cx-card">
        <p className="cx-lede">You're in. Everything for your night is on this page, so keep it handy.</p>

        <h2 className="cx-h2">The arrival reel</h2>
        <p className="cx-lede sm">
          The venue kit has the building, the door, the step and repeat wall, the interior and the lighting, so your reel
          arrives at the same party as everyone else's. The cameo pack has official clips of Kate waving you in,
          air kisses and pulling you into a photo. Splice them in.
        </p>
        <div className="cx-actions">
          {link(KIT.cameoPackUrl, 'Kate cameo pack')}
        </div>

        <h2 className="cx-h2" id="venue">The venue kit</h2>
        <p className="cx-lede sm">Use these as the background or reference for your photos so everyone arrives at the same party. Tap Download for the full-size file.</p>
        <div className="kx-venue">
          {VENUE.map(([name, use, file]) => (
            <figure key={name} className={file ? '' : 'soon'}>
              {file
                ? <a href={`/collab/venue/${file}.png`} target="_blank" rel="noreferrer"><img src={`/collab/venue/${file}.webp`} alt={`After Hours venue: ${name.toLowerCase()}`} loading="lazy" /></a>
                : <span>Coming soon</span>}
              <figcaption>
                <b>{name}</b>
                <span>{use}</span>
                {file && <a className="kx-dl" href={`/collab/venue/${file}.png`} download={`${file}.png`}>Download full size</a>}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="cx-honest">
          <p className="cx-eyebrow">Drop window</p>
          <p>
            {EVENT.dropWindow
              ? `Post your arrival reel ${EVENT.dropWindow}. Everyone posting at once is what makes it look like a moment.`
              : 'The exact window is being set now and will be here before Christmas. All reels go live on New Year\'s Eve inside the same few hours.'}
          </p>
        </div>

        <h2 className="cx-h2">House rules for reels</h2>
        <ul className="cx-rules">
          <li>Use Kate's official clips. Please don't generate Kate yourself.</li>
          <li>Label every reel as AI, and use {EVENT.hashtag}.</li>
          <li>Keep it 18+ characters only.</li>
          <li>Want Kate as a collaborator? Invite @{EVENT.hostIg}. Instagram caps a post at five collaborators.</li>
          <li>Any sound you like.</li>
        </ul>

        <div className="cx-honest">
          <p className="cx-eyebrow">Red carpet roundup</p>
          <p>On New Year's Day Kate posts the best arrivals, plus the superlatives (Best Dressed, Best Entrance and a few you'll have to wait for).</p>
        </div>

        <h2 className="cx-h2">Dates</h2>
        <ol className="cx-timeline">
          {TIMELINE.slice(1).map(([when, what]) => <li key={when}><span>{when}</span>{what}</li>)}
        </ol>
        <p className="cx-fine">Dress code: {EVENT.dressCode}</p>
      </section>
      <Footer />
    </main>
    </GlassPage>
  )
}
