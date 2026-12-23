import React from 'react'
import { HERO } from './content'
import GlassPage from './GlassPage'

// Shown on every guest-facing /collab page once EVENT.cancelled is true (see main.jsx).
export default function Cancelled() {
  return (
    <GlassPage photo="rsvp" img={HERO.rsvp} eyebrow="Event update" lines={['After Hours: 2027', 'is cancelled']}>
      <main className="cx-shell kx">
        <p className="cx-lede kx-intro">The party isn’t going ahead, so RSVPs and the guest lounge are closed. If you’d already RSVP’d, thank you, and sorry to call it off.</p>
      </main>
    </GlassPage>
  )
}
