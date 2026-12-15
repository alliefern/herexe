// Draws a 1080x1920 "I RSVP'd" Story graphic in the browser and hands it to the share sheet
// (phones) or downloads it (desktop). Nothing is uploaded.
import { EVENT } from './content'

export async function downloadStoryCard(characterName = '') {
  await Promise.all([
    document.fonts.load('italic 200px "Instrument Serif"'),
    document.fonts.load('60px Silkscreen'),
    document.fonts.load('600 40px "DM Sans Variable"'),
  ]).catch(() => {})

  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')

  g.fillStyle = '#141014'
  g.fillRect(0, 0, W, H)
  // flashbulb glow
  const glow = g.createRadialGradient(W / 2, 760, 40, W / 2, 760, 900)
  glow.addColorStop(0, 'rgba(255,62,165,0.55)')
  glow.addColorStop(1, 'rgba(20,16,20,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)

  g.textAlign = 'center'
  g.fillStyle = '#c8f542'
  g.font = '44px Silkscreen, monospace'
  g.fillText("I RSVP'D TO", W / 2, 560)

  g.fillStyle = '#ffffff'
  g.font = 'italic 230px "Instrument Serif", serif'
  g.fillText('The', W / 2, 800)
  g.fillText('Reboot', W / 2, 1010)

  g.fillStyle = '#ffc2e2'
  g.font = '600 46px "DM Sans Variable", sans-serif'
  g.fillText(`${EVENT.host}'s NYE party`, W / 2, 1130)

  if (characterName) {
    g.fillStyle = '#ffffff'
    g.font = '600 40px "DM Sans Variable", sans-serif'
    g.fillText(`Guest: ${characterName.slice(0, 32)} (pending)`, W / 2, 1220)
  }

  g.strokeStyle = '#ff3ea5'
  g.lineWidth = 4
  roundRect(g, W / 2 - 300, 1340, 600, 110, 55)
  g.stroke()
  g.fillStyle = '#ff3ea5'
  g.font = '40px Silkscreen, monospace'
  g.fillText('31.12.26', W / 2, 1412)

  g.fillStyle = 'rgba(255,255,255,0.7)'
  g.font = '34px Silkscreen, monospace'
  g.fillText('HEREXE.COM/COLLAB', W / 2, 1640)
  g.font = '500 28px "DM Sans Variable", sans-serif'
  g.fillText('AI characters only. Made with AI.', W / 2, 1700)

  const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
  const file = new File([blob], 'the-reboot-rsvp.png', { type: 'image/png' })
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

function roundRect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
