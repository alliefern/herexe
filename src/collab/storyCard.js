// Draws a 1080x1920 "I RSVP'd" Story graphic in the browser and hands it to the share sheet
// (phones) or downloads it (desktop). Nothing is uploaded.
import { EVENT } from './content'

export async function downloadStoryCard(characterName = '') {
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
  const [wordmark, monogram] = await Promise.all([load(EVENT.brand.wordmarkPng), load(EVENT.brand.sealPng)])
  await Promise.all([
    document.fonts.load('italic 200px "Instrument Serif"'),
    document.fonts.load('600 40px "DM Sans Variable"'),
  ]).catch(() => {})

  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')

  g.fillStyle = '#0c0b0a'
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

  // AH seal: the brand monogram on oxblood
  g.fillStyle = '#3b0a12'
  g.beginPath(); g.arc(W / 2, 420, 86, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(246,241,232,0.22)'; g.lineWidth = 2
  g.beginPath(); g.arc(W / 2, 420, 78, 0, Math.PI * 2); g.stroke()
  if (monogram) {
    const mw = 128, mh = (monogram.height / monogram.width) * mw
    g.drawImage(monogram, W / 2 - mw / 2 - 4, 420 - mh / 2, mw, mh)
  } else {
    g.fillStyle = '#f6f1e8'; g.font = 'italic 76px "Instrument Serif", serif'; g.fillText(EVENT.monogram, W / 2, 446)
  }

  spaced("I've RSVP'd to", 600, 34, 'rgba(232,224,208,0.8)')

  // the After Hours wordmark (it carries "A her.exe event" itself)
  if (wordmark) {
    const ww = 820, wh = (wordmark.height / wordmark.width) * ww
    g.drawImage(wordmark, W / 2 - ww / 2, 680, ww, wh)
  } else {
    g.fillStyle = '#f6f1e8'; g.font = '150px "Instrument Serif", serif'; g.fillText(EVENT.name, W / 2, 900)
  }
  g.fillStyle = '#f6f1e8'
  g.font = 'italic 64px "Instrument Serif", serif'
  g.fillText('2027', W / 2, 1175)

  if (characterName) {
    g.fillStyle = '#f4efe6'
    g.font = 'italic 54px "Instrument Serif", serif'
    g.fillText(`${characterName.slice(0, 32)}, plus one`, W / 2, 1260)
  }

  g.strokeStyle = 'rgba(232,224,208,0.6)'
  g.lineWidth = 1.5
  g.beginPath(); g.moveTo(W / 2 - 120, 1380); g.lineTo(W / 2 + 120, 1380); g.stroke()
  spaced(`31 December 2026 · Black tie · ${EVENT.theme}`, 1450, 22, 'rgba(232,224,208,0.85)', 500, 0.14)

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

