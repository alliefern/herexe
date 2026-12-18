// UNPOSED sales page: three screens in the right-hand panel. 1) the pack, 2) the add-on offer, 3) Stripe's embedded checkout.
// No JS? The main button falls back to /members.
const $ = (id) => document.getElementById(id)
const panel = document.querySelector('.panel')
const say = (t) => { const m = $('msg'); m.textContent = t; m.hidden = !t }
const money = (c) => '$' + (c / 100).toFixed(c % 100 ? 2 : 0)
const params = new URLSearchParams(location.search)
const preview = params.has('preview') // shows the offer screen even while the add-on isn't for sale

if (params.get('bought') === '1') $('done').hidden = false

let cfg = null, stripe = null, checkout = null, step = 'info'
const picked = new Set()

const loadConfig = async () => {
  if (cfg) return cfg
  const r = await fetch('/api/unposed-config')
  cfg = await r.json()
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
  panel.scrollTo({ top: 0 })
}
const killCheckout = () => { if (checkout) { try { checkout.destroy() } catch {} checkout = null } }

const offered = () => (cfg ? cfg.addons.find((a) => a.live || preview) : null)

// fill the offer screen from the server's numbers
const fillOffer = (a) => {
  $('offer-title').textContent = a.title
  $('offer-blurb').textContent = a.blurb || ''
  $('offer-now').textContent = money(a.cents)
  $('offer-was').textContent = a.regularCents ? money(a.regularCents) : ''
  $('offer-was').hidden = !a.regularCents
  $('add-yes').textContent = 'ADD ' + a.title + ' FOR ONLY ' + money(a.cents)
  if (a.images && a.images.length) {
    const box = $('offer-imgs'); box.innerHTML = ''
    for (const src of a.images.slice(0, 3)) {
      const im = document.createElement('img'); im.src = src; im.alt = ''; im.width = 300; im.height = 400
      box.append(im)
    }
  }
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
  const add = c.addons.find((a) => picked.has(a.id))
  $('summary').textContent = 'UNPOSED $10' + (add ? ' + ' + add.title + ' ' + money(add.cents) : '')
  show('checkout')
  const fetchClientSecret = async () => {
    const r = await fetch('/api/unposed-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 'unposed', addons: [...picked] }),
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
