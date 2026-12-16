// Draws a 1080x1920 "I RSVP'd" Story graphic in the browser and hands it to the share sheet
// (phones) or downloads it (desktop). Nothing is uploaded.
import { EVENT } from './content'

export async function downloadStoryCard(characterName = '') {
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
  const venue = await load('/collab/venue/after-hours-arrival.png')
  await Promise.all([
    document.fonts.load('600 40px "DM Sans Variable"'),
    document.fonts.load('400 40px "DM Sans Variable"'),
  ]).catch(() => {})

  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')

  // Black, with the venue at night across the top fading into it (Allie, 16 Dec: glass look, no red).
  g.fillStyle = '#050505'
  g.fillRect(0, 0, W, H)
  if (venue) {
    const vh = 1240, vw = (venue.width / venue.height) * vh
    g.drawImage(venue, W / 2 - vw / 2, 0, vw, vh)
    g.fillStyle = 'rgba(5,5,5,0.4)' // darken without ctx.filter, which older Safari ignores
    g.fillRect(0, 0, W, vh)
  }
  const fade = g.createLinearGradient(0, 0, 0, 1300)
  fade.addColorStop(0, 'rgba(5,5,5,0.55)')
  fade.addColorStop(0.35, 'rgba(5,5,5,0.25)')
  fade.addColorStop(0.75, 'rgba(5,5,5,0.85)')
  fade.addColorStop(1, '#050505')
  g.fillStyle = fade
  g.fillRect(0, 0, W, 1300)

  g.textAlign = 'center'
  const text = (t, y, size, color, weight = 500, spacing = 0, upper = false) => {
    g.fillStyle = color
    g.font = `${weight} ${size}px "DM Sans Variable", "DM Sans", sans-serif`
    if ('letterSpacing' in g) g.letterSpacing = `${size * spacing}px`
    g.fillText(upper ? t.toUpperCase() : t, W / 2, y)
    if ('letterSpacing' in g) g.letterSpacing = '0px'
  }
  const pill = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

  // a glass card for the details
  pill(90, 860, W - 180, 760, 48)
  g.fillStyle = 'rgba(255,255,255,0.06)'; g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2; g.stroke()

  // the wordmark, set in type
  text('AFTER HOURS: 2027', 470, 76, '#f3f3f1', 700, 0.12)
  text('A HER.EXE EVENT', 540, 26, 'rgba(243,243,241,0.7)', 500, 0.42)

  // a single chartreuse dot, the only colour on the card
  g.fillStyle = '#c8f542'
  g.beginPath(); g.arc(W / 2, 960, 9, 0, Math.PI * 2); g.fill()
  text("I've RSVP'd", 1050, 30, 'rgba(243,243,241,0.75)', 600, 0.3, true)
  text('The AI Influencer', 1170, 78, '#f3f3f1', 600, -0.03)
  text('Event of the Season', 1260, 78, 'rgba(243,243,241,0.7)', 400, -0.03)

  if (characterName) text(`${characterName.slice(0, 32)}, plus one`, 1370, 44, '#f3f3f1', 500)

  g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 1.5
  g.beginPath(); g.moveTo(W / 2 - 110, 1440); g.lineTo(W / 2 + 110, 1440); g.stroke()
  text(`31 December 2026 · Black tie · ${EVENT.theme}`, 1520, 24, 'rgba(243,243,241,0.8)', 500, 0.12, true)

  text(EVENT.hashtag, 1720, 32, '#f3f3f1', 600, 0.02)
  text('herexe.com/collab', 1785, 24, 'rgba(243,243,241,0.6)', 500, 0.3, true)
  text('AI characters only. Made with AI.', 1840, 24, 'rgba(243,243,241,0.45)', 500)

  const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
  const file = new File([blob], 'after-hours-2027-invitation.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

