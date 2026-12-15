import React, { useEffect, useRef, useState } from 'react'
import { EVENT } from './event'
import { Btn } from './ui'

const W = 1080
const H = 1920
const INK = '#141014'
const ICE = '#f4f7fb'
const HOT = '#ff3ea5'
const SILVER = '#c9ced6'

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

function cover(ctx, img, x, y, w, h, focusY = 0.3) {
  const s = Math.max(w / img.width, h / img.height)
  const sw = w / s
  const sh = h / s
  const sx = (img.width - sw) / 2
  const sy = Math.max(0, Math.min(img.height - sh, (img.height - sh) * focusY))
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

/** Shrinks a font until the text fits the width. */
function fit(ctx, text, font, size, maxWidth) {
  let s = size
  do {
    ctx.font = font.replace('{s}', s)
    if (ctx.measureText(text).width <= maxWidth) break
    s -= 4
  } while (s > 24)
  return s
}

async function draw(canvas, characterName) {
  await Promise.all([
    document.fonts.load('italic 200px "Instrument Serif"'),
    document.fonts.load('400 40px Silkscreen'),
    document.fonts.load('500 40px "DM Sans Variable"'),
  ]).catch(() => {})
  const [photo, sticker] = await Promise.all([loadImage('/kate.webp'), loadImage('/members/kate-sticker.webp')])

  const ctx = canvas.getContext('2d')
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, H)

  // Kate up top, fading into the night
  const photoH = 1060
  cover(ctx, photo, 0, 0, W, photoH, 0.18)
  const fade = ctx.createLinearGradient(0, photoH - 520, 0, photoH)
  fade.addColorStop(0, 'rgba(20,16,20,0)')
  fade.addColorStop(1, INK)
  ctx.fillStyle = fade
  ctx.fillRect(0, photoH - 520, W, 520)

  const left = 84
  ctx.textBaseline = 'alphabetic'

  // Status pill
  ctx.font = '400 30px Silkscreen'
  const pill = 'RSVP SENT · PENDING'
  const pw = ctx.measureText(pill).width + 56
  ctx.fillStyle = HOT
  ctx.beginPath()
  ctx.roundRect(left, 96, pw, 68, 34)
  ctx.fill()
  ctx.fillStyle = INK
  ctx.fillText(pill, left + 28, 141)

  // Event name
  ctx.fillStyle = ICE
  const titleSize = fit(ctx, EVENT.name, 'italic 400 {s}px "Instrument Serif"', 230, W - left * 2)
  ctx.font = `italic 400 ${titleSize}px "Instrument Serif"`
  ctx.fillText(EVENT.name, left - 6, 1150)

  ctx.font = '400 34px Silkscreen'
  ctx.fillStyle = SILVER
  ctx.fillText(`${EVENT.host.toUpperCase()} · NYE 2026`, left, 1232)

  // Who's coming
  ctx.fillStyle = ICE
  const who = characterName || 'My character'
  const whoSize = fit(ctx, who, '400 {s}px "Instrument Serif"', 120, W - left * 2)
  ctx.font = `400 ${whoSize}px "Instrument Serif"`
  ctx.fillText(who, left - 2, 1420)
  ctx.font = '500 46px "DM Sans Variable", "DM Sans", sans-serif'
  ctx.fillStyle = SILVER
  ctx.fillText('just asked to get on the list.', left, 1492)

  // Kate's sticker, slightly tipped
  ctx.save()
  ctx.translate(W - 250, 1590)
  ctx.rotate((-8 * Math.PI) / 180)
  ctx.drawImage(sticker, -170, -191, 340, 382)
  ctx.restore()

  ctx.font = '400 34px Silkscreen'
  ctx.fillStyle = HOT
  ctx.fillText('herexe.com/collab', left, 1726)

  // Checker strip, same as the site
  const sq = 40
  for (let x = 0; x < W; x += sq) {
    for (let r = 0; r < 2; r++) {
      ctx.fillStyle = (x / sq + r) % 2 ? INK : HOT
      ctx.fillRect(x, H - sq * 2 + r * sq, sq, sq)
    }
  }
}

export function StoryCard({ characterName }) {
  const canvas = useRef(null)
  const [state, setState] = useState('drawing')

  useEffect(() => {
    let on = true
    draw(canvas.current, characterName)
      .then(() => on && setState('ready'))
      .catch(() => on && setState('failed'))
    return () => {
      on = false
    }
  }, [characterName])

  const save = () =>
    canvas.current.toBlob(async (blob) => {
      if (!blob) return
      const file = new File([blob], 'the-reboot-rsvp.png', { type: 'image/png' })
      // Phones: straight to the share sheet, so it can go right into a Story
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
          return
        } catch {
          // Cancelled the share sheet. Fall through to a normal download.
        }
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = file.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    }, 'image/png')

  if (state === 'failed') return null
  return (
    <div className="story-card">
      <canvas ref={canvas} width={W} height={H} aria-label={`Story card: ${characterName} RSVP'd to ${EVENT.name}`} />
      <Btn tone="lime" icon="download" onClick={save} disabled={state !== 'ready'}>
        Save the Story card
      </Btn>
    </div>
  )
}
