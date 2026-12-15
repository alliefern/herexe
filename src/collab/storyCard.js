// Draws a 1080x1920 "I RSVP'd" Story graphic in the browser and hands it to the share sheet
// (phones) or downloads it (desktop). Nothing is uploaded.
import { EVENT } from './content'

export async function downloadStoryCard(characterName = '') {
  await Promise.all([
    document.fonts.load('200px "Thornfield Serif"'),
    document.fonts.load('italic 200px "Instrument Serif"'),
    document.fonts.load('600 40px "DM Sans Variable"'),
  ]).catch(() => {})

  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')

  g.fillStyle = '#0b0a0a'
  g.fillRect(0, 0, W, H)
  // a soft spotlight, nothing louder
  const glow = g.createRadialGradient(W / 2, 820, 40, W / 2, 820, 900)
  glow.addColorStop(0, 'rgba(232,224,208,0.16)')
  glow.addColorStop(1, 'rgba(11,10,10,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)
  // thin double frame, like an engraved invitation
  g.strokeStyle = 'rgba(232,224,208,0.55)'
  g.lineWidth = 2
  g.strokeRect(60, 60, W - 120, H - 120)
  g.strokeRect(76, 76, W - 152, H - 152)

  g.textAlign = 'center'
  const spaced = (text, y, size, color, weight = 500, spacing = 0.3, upper = true) => {
    g.fillStyle = color
    g.font = `${weight} ${size}px "DM Sans Variable", sans-serif`
    if ('letterSpacing' in g) g.letterSpacing = `${size * spacing}px`
    g.fillText(upper ? text.toUpperCase() : text, W / 2, y)
    if ('letterSpacing' in g) g.letterSpacing = '0px'
  }

  // AH wax seal
  const seal = g.createRadialGradient(W / 2 - 20, 400, 10, W / 2, 420, 90)
  seal.addColorStop(0, '#c43a46'); seal.addColorStop(0.55, '#9e1b25'); seal.addColorStop(1, '#5e0f16')
  g.fillStyle = seal
  g.beginPath(); g.arc(W / 2, 420, 82, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f1d9d9'
  g.font = 'italic 76px "Instrument Serif", serif'
  g.fillText(EVENT.monogram, W / 2, 446)

  spaced("I've RSVP'd to", 600, 34, 'rgba(232,224,208,0.8)')

  // the event name, split over two lines if it's long
  g.fillStyle = '#f4efe6'
  const words = EVENT.name.toUpperCase().split(' ')
  const half = Math.ceil(words.length / 2)
  const lines = words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [EVENT.name]
  let size = 200
  g.font = `${size}px "Thornfield Serif", "Instrument Serif", serif`
  while (Math.max(...lines.map((l) => g.measureText(l).width)) > W - 220 && size > 80) {
    size -= 8
    g.font = `${size}px "Thornfield Serif", "Instrument Serif", serif`
  }
  lines.forEach((l, i) => g.fillText(l, W / 2, 820 + i * size * 0.95))

  spaced(EVENT.presenter, 1150, 30, 'rgba(232,224,208,0.85)', 600)

  if (characterName) {
    g.fillStyle = '#f4efe6'
    g.font = 'italic 54px "Instrument Serif", serif'
    g.fillText(`${characterName.slice(0, 32)}, plus one`, W / 2, 1260)
  }

  g.strokeStyle = 'rgba(232,224,208,0.6)'
  g.lineWidth = 1.5
  g.beginPath(); g.moveTo(W / 2 - 120, 1380); g.lineTo(W / 2 + 120, 1380); g.stroke()
  spaced('31 December 2026 · Black tie', 1450, 28, 'rgba(232,224,208,0.85)')

  spaced(EVENT.hashtag, 1620, 30, 'rgba(232,224,208,0.85)', 600, 0.04, false)
  spaced('herexe.com/collab', 1700, 24, 'rgba(232,224,208,0.6)')
  g.fillStyle = 'rgba(232,224,208,0.5)'
  g.font = '500 24px "DM Sans Variable", sans-serif'
  g.fillText('AI characters only. Made with AI.', W / 2, 1750)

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

