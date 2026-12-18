// Sales page for UNPOSED (/unposed) and SHE'S THE BOSS (/boss), picked by <body data-product>. Three screens in the right-hand panel. 1) the pack, 2) the add-on offer, 3) Stripe's embedded checkout.
// No JS? The main button falls back to /members.
const $ = (id) => document.getElementById(id)
const panel = document.querySelector('.panel')
const say = (t) => { const m = $('msg'); m.textContent = t; m.hidden = !t }
const money = (c) => '$' + (c / 100).toFixed(c % 100 ? 2 : 0)
const params = new URLSearchParams(location.search)
const PRODUCT = document.body.dataset.product || 'unposed'
const preview = params.has('preview') // shows the offer screen even while the add-on isn't for sale

if (params.get('bought') === '1') $('done').hidden = false

let cfg = null, stripe = null, checkout = null, step = 'info'
const picked = new Set()

const loadConfig = async () => {
  if (cfg) return cfg
  const r = await fetch('/api/unposed-config?product=' + encodeURIComponent(PRODUCT))
  cfg = await r.json()
  if (!r.ok) throw new Error(cfg.error || 'Checkout isn’t switched on yet. Check back soon.')
  return cfg
}
const waitForStripe = () =>
  new Promise((res, rej) => {
    let n = 0
    const t = setInterval(() => {
      if (window.Stripe) { clearInterval(t); res(window.Stripe) }
      else if (++n > 100) { clearInterval(t); rej(new Error('stripe.js')) }
    }, 100)
  })

const show = (name) => {
  step = name
  for (const el of document.querySelectorAll('.step')) el.hidden = el.dataset.step !== name
  panel.classList.toggle('paying', name === 'checkout')
  panel.classList.toggle('offering', name === 'offer')
  panel.scrollTo({ top: 0 })
}
const killCheckout = () => { if (checkout) { try { checkout.destroy() } catch {} checkout = null } }

// The $5 add-on, unless it isn't for sale or they already own it.
const offered = () => (cfg && cfg.addon && (cfg.addon.live || preview) && !cfg.owned.includes(cfg.addon.id) ? cfg.addon : null)


// the flip-through preview: swipe, arrows, or the arrow keys
const buildViewer = (images, title) => {
  const track = $('offer-track'); const viewer = $('offer-viewer')
  track.innerHTML = ''
  viewer.hidden = !images.length
  images.forEach((src, i) => {
    const im = document.createElement('img')
    im.src = src; im.alt = title + ' preview ' + (i + 1) + ' of ' + images.length
    im.width = 864; im.height = 1080; im.decoding = 'async'; if (i > 1) im.loading = 'lazy'
    track.append(im)
  })
  const step = () => (track.children[1] ? track.children[1].offsetLeft - track.children[0].offsetLeft : 0)
  const at = () => (step() ? Math.round(track.scrollLeft / step()) : 0)
  const sync = () => {
    const i = Math.min(images.length - 1, Math.max(0, at()))
    $('v-count').textContent = (i + 1) + ' / ' + images.length
    $('v-prev').disabled = i === 0; $('v-next').disabled = i === images.length - 1
  }
  const go = (d) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: (at() + d) * step(), behavior: reduce ? 'auto' : 'smooth' })
  }
  track.onscroll = sync
  $('v-prev').onclick = () => go(-1)
  $('v-next').onclick = () => go(1)
  track.onkeydown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
  }
  track.scrollLeft = 0; sync()
  if (window.ResizeObserver) new ResizeObserver(sync).observe(track) // the screen starts hidden, so count again when it shows
}

// fill the offer screen from the server's numbers
const fillOffer = (a) => {
  $('offer-title').textContent = a.title
  $('offer-blurb').textContent = a.blurb || ''
  $('offer-now').textContent = money(a.cents)
  $('offer-was').textContent = a.regularCents ? money(a.regularCents) : ''
  $('offer-was').hidden = !a.regularCents
  $('add-yes').textContent = 'ADD ' + a.title + ' FOR ONLY ' + money(a.cents)
  buildViewer(a.images || [], a.title)
  const note = $('offer-note')
  note.hidden = a.live
  note.textContent = a.live ? '' : 'Preview only. This add-on isn’t for sale yet.'
}

async function openCheckout() {
  const c = await loadConfig()
  if (!c.publishableKey) throw new Error('Checkout isn’t switched on yet. Check back soon.')
  const S = await waitForStripe()
  stripe = stripe || S(c.publishableKey)
  killCheckout()
  const add = c.addon && picked.has(c.addon.id) ? c.addon : null
  $('summary').textContent = c.product.title + ' ' + money(c.product.cents) + (add ? ' + ' + add.title + ' ' + money(add.cents) : '')
  show('checkout')
  const fetchClientSecret = async () => {
    const r = await fetch('/api/unposed-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: PRODUCT, addons: [...picked] }),
    })
    const d = await r.json().catch(() => ({}))
    if (r.status === 409) { location.assign('/members'); throw new Error('owned') }
    if (!r.ok || !d.clientSecret) throw new Error(d.error || 'Checkout didn’t open. Try again in a sec.')
    return d.clientSecret
  }
  checkout = await stripe.createEmbeddedCheckoutPage({ fetchClientSecret })
  checkout.mount('#checkout')
}

const fail = (err) => {
  killCheckout()
  show('info')
  if (err.message !== 'owned') say(err.message && err.message !== 'stripe.js' ? err.message : 'Checkout didn’t open. Try again in a sec.')
}

// 1 -> 2 (or straight to 3 when there's nothing to offer)
const buy = $('buy')
buy.addEventListener('click', async (e) => {
  e.preventDefault()
  if (buy.getAttribute('aria-busy') === 'true') return
  if (cfg && cfg.owned.includes(PRODUCT)) return location.assign('/members') // already theirs
  buy.setAttribute('aria-busy', 'true')
  const label = buy.textContent
  buy.textContent = 'ONE SEC…'
  say('')
  picked.clear()
  try {
    await loadConfig()
    const a = offered()
    if (a) { fillOffer(a); show('offer') } else await openCheckout()
  } catch (err) { fail(err) }
  buy.removeAttribute('aria-busy')
  buy.textContent = label
})

// 2 -> 3
$('add-yes').addEventListener('click', async (e) => {
  e.preventDefault()
  const a = offered()
  if (!a || !a.live) return // preview only
  picked.add(a.id)
  try { await openCheckout() } catch (err) { fail(err) }
})
$('add-no').addEventListener('click', async () => {
  picked.clear()
  try { await openCheckout() } catch (err) { fail(err) }
})

$('back').addEventListener('click', () => { killCheckout(); show(offered() ? 'offer' : 'info') })

if (preview) loadConfig().then(() => { const a = offered(); if (a) { fillOffer(a); show('offer') } }).catch(() => {})

// Already signed in and own this pack? Say so instead of selling it again.
loadConfig().then((c) => {
  if (c.owned.includes(PRODUCT)) { buy.textContent = 'YOU OWN THIS. OPEN IT →'; buy.href = '/members' }
}).catch(() => {})
