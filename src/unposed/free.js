// FROSTBITE (free pack) page: the two drifting photo rows and the email opt-in.
const $ = (id) => document.getElementById(id)
const PRODUCT = document.body.dataset.product || 'frostbite'

// Drop the finished photos in here (served from /public/frostbite/) and the rows fill themselves, alternating between the two.
// Empty = frosted placeholders, so the page already works while the photos are being made.
const PHOTOS = [] // e.g. ['/frostbite/001.webp', '/frostbite/002.webp', ...]

const items = (list) => (list.length ? list : Array.from({ length: 8 }, () => null))
const tile = (src, i, hidden) => {
  let el
  if (src) {
    el = document.createElement('img')
    el.src = src; el.alt = ''; el.width = 900; el.height = 1200; el.decoding = 'async'; el.loading = 'lazy'
  } else {
    el = document.createElement('div')
    el.innerHTML = '<span>PHOTO SOON</span>'
  }
  el.className = 'tile' + (src ? '' : ' ph')
  if (hidden) el.setAttribute('aria-hidden', 'true')
  return el
}
const fillRow = (row, list) => {
  const track = row.querySelector('.track')
  let half = items(list)
  while (half.length < 12) half = half.concat(items(list)) // each half is wider than any screen, so the loop never shows a gap
  track.replaceChildren(...half.map((s, i) => tile(s, i, false)), ...half.map((s, i) => tile(s, i, true)))
}
fillRow($('row-a'), PHOTOS.filter((_, i) => i % 2 === 0))
fillRow($('row-b'), PHOTOS.filter((_, i) => i % 2 === 1))

const say = (t) => { const m = $('msg'); m.textContent = t; m.hidden = !t }
const form = $('claim'), go = $('go'), email = $('email')

fetch('/api/unposed-config?product=' + encodeURIComponent(PRODUCT))
  .then((r) => r.json())
  .then((c) => {
    if (c.open === false) { form.hidden = true; $('soon').hidden = false } // nothing to hand out yet
    else if (c.owned && c.owned.includes(PRODUCT)) { form.hidden = true; $('sent').hidden = false; $('sent').innerHTML = 'You already have FROSTBITE. <a href="/members"><b>Open it →</b></a>' }
  })
  .catch(() => {})

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (go.disabled) return
  say('')
  if (!email.validity.valid || !email.value.trim()) return say('That email doesn’t look right.')
  go.disabled = true
  const label = go.textContent
  go.textContent = 'SENDING…'
  try {
    const r = await fetch('/api/unposed-free', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product: PRODUCT, email: email.value.trim() }),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'Something went sideways. Try again in a sec.')
    form.hidden = true
    $('sent').hidden = false
  } catch (err) {
    say(err.message)
    go.disabled = false
    go.textContent = label
  }
})
