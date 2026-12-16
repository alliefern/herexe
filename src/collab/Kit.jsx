import React from 'react'
import { EVENT, HERO, KIT, TIMELINE, VENUE } from './content'
import GlassPage from './GlassPage'
import { Footer } from './Apply'

// Unlisted page linked from the acceptance email. Nothing private lives here:
// the kit files are hosted wherever Allie puts them (set the links in content.js).
export default function Kit() {
  // Guests reach the kit from their lounge; their private key is already saved in this browser,
  // so the plain lounge URL takes them straight back in.
  const lounge = '/collab/lounge' + (location.search.includes('demo') ? '?demo' : '')
  const back = <a className="gx-tab-link" href={lounge}>← Back to the lounge</a>
  const link = (url, label) =>
    url ? <a className="cx-btn" href={url} target="_blank" rel="noreferrer">{label}</a>
        : <span className="cx-btn ghost" aria-disabled="true">{label}: coming soon</span>

  return (
    <GlassPage photo="kit" img={HERO.kit} eyebrow="Guest kit · You're in" lines={['Everything for', 'your night']} nav={back}>
    <main className="cx-shell kx">
      <p className="cx-lede kx-intro">The venue, Kate's clips, the drop window and the rules, all in one place. Bookmark it.</p>

      <section className="kx-sec" id="venue">
        <div className="kx-sec-h">
          <p className="cx-eyebrow">01 · The venue kit</p>
          <h2 className="cx-h2">Arrive at the same party</h2>
          <p className="cx-lede sm">Use these as the background or reference for your photos and reels. Tap Download for the full-size file.</p>
        </div>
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
      </section>

      <section className="kx-sec kx-two">
        <div>
          <p className="cx-eyebrow">02 · The arrival reel</p>
          <h2 className="cx-h2">Make an entrance</h2>
          <p className="cx-lede sm">
            Shoot your arrival against the venue kit (hotel entrance, red carpet, step and repeat wall, photo booth).
            Kate's cameo pack adds official clips of her waving you in. Splice them in.
          </p>
          <div className="cx-actions">{link(KIT.cameoPackUrl, 'Kate cameo pack')}</div>
        </div>
        <div className="kx-note">
          <p className="cx-eyebrow">Drop window</p>
          <p>
            {EVENT.dropWindow
              ? `Post your arrival reel ${EVENT.dropWindow}. Everyone posting at once is what makes it look like a moment.`
              : 'The exact window is being set now and will be here before Christmas. All reels go live on New Year\'s Eve inside the same few hours.'}
          </p>
        </div>
      </section>

      <section className="kx-sec kx-two">
        <div>
          <p className="cx-eyebrow">03 · House rules</p>
          <h2 className="cx-h2">Keep it classy</h2>
          <ul className="cx-rules">
            <li>Use Kate's official clips. Please don't generate Kate yourself.</li>
            <li>Label every reel as AI, and use {EVENT.hashtag}.</li>
            <li>Keep it 18+ characters only.</li>
            <li>Want Kate as a collaborator? Invite @{EVENT.hostIg}. Instagram caps a post at five collaborators.</li>
            <li>Any sound you like.</li>
          </ul>
        </div>
        <div className="kx-note">
          <p className="cx-eyebrow">Red carpet roundup</p>
          <p>On New Year's Day Kate posts the best arrivals, plus the superlatives (Best Dressed, Best Entrance and a few you'll have to wait for).</p>
        </div>
      </section>

      <section className="kx-sec">
        <p className="cx-eyebrow">04 · Dates</p>
        <ol className="cx-timeline">
          {TIMELINE.slice(1).map(([when, what]) => <li key={when}><span>{when}</span>{what}</li>)}
        </ol>
        <p className="cx-fine">Dress code: {EVENT.dressCode}</p>
      </section>

      <div className="cx-actions kx-back"><a className="cx-btn ghost" href={lounge}>← Back to the lounge</a></div>
      <Footer />
    </main>
    </GlassPage>
  )
}
