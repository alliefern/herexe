import React, { useEffect, useRef, useState } from 'react'
import { EVENT } from './content'
import './story.css'

// Allie's "I'm attending" Story image (16 Dec). The first thing a guest sees after RSVPing,
// again on their first visit to the lounge, and a to-do line until they say they've posted it.
export const STORY_IMG = '/collab/story/im-attending-after-hours.jpg'
const STORY_PREVIEW = '/collab/story/im-attending-after-hours.webp'
const FILE = 'im-attending-after-hours.jpg'
const KEY = 'ah-story'

// '' (never seen), 'later' (skipped for now) or 'posted'. Kept per browser.
export function storyState() {
  try { return localStorage.getItem(KEY) || '' } catch { return '' }
}
export function setStoryState(v) {
  try { localStorage.setItem(KEY, v) } catch { /* private mode: the to-do just stays */ }
}

// Phones: open the share sheet with the image, so it goes straight into Instagram.
// Desktop (or no file sharing): download the file.
async function saveImage() {
  try {
    const blob = await (await fetch(STORY_IMG)).blob()
    const file = new File([blob], FILE, { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ files: [file] })
      return
    }
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href: url, download: FILE })
    document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
  } catch (e) {
    if (e?.name !== 'AbortError') window.open(STORY_IMG, '_blank', 'noopener')
  }
}

export default function StoryInvite({ onClose }) {
  const ref = useRef(null)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    const d = ref.current
    d.showModal?.()
    const esc = (e) => { e.preventDefault(); later() }
    d.addEventListener('cancel', esc)
    return () => d.removeEventListener('cancel', esc)
  }, [])
  const later = () => { if (storyState() !== 'posted') setStoryState('later'); onClose?.('later') }
  const posted = () => { setStoryState('posted'); onClose?.('posted') }
  const ig = EVENT.hostIg

  return (
    <dialog ref={ref} className="sx" aria-labelledby="sx-h">
      <div className="sx-in">
        <figure className="sx-pic">
          <img src={STORY_PREVIEW} width="540" height="959" alt={`I'm attending the AI influencer event of the season, hosted by @${ig}`} />
        </figure>
        <div className="sx-copy">
          <p className="gx-eyebrow"><i aria-hidden="true" /> You're on the list</p>
          <h2 id="sx-h" className="sx-h">You're in, pack your bags, you're going to NYC!</h2>
          <p className="sx-cta">Post this to your Story &amp; tag @{ig.toUpperCase()} so we can celebrate!</p>
          <p className="sx-small">Add {EVENT.hashtag} and turn on Instagram's AI label when you post.</p>
          <div className="sx-actions">
            <button className="cx-btn" onClick={async () => { await saveImage(); setSaved(true) }}>
              {saved ? 'Save it again' : 'Save for my Story'}
            </button>
            <button className="cx-btn ghost" onClick={later}>I'll do this later</button>
          </div>
          {saved && <button className="sx-link" onClick={posted}>Posted it? Tick it off ✓</button>}
        </div>
      </div>
    </dialog>
  )
}
