// Sales page: SHOW ME THE PROMPTS! opens Stripe's embedded checkout right here in the panel.
// No JS? The button falls back to /members.
const $ = (id) => document.getElementById(id)
const btn = $('buy'), msg = $('msg'), panel = document.querySelector('.panel')
const say = (t) => { msg.textContent = t; msg.hidden = !t }
const money = (c) => '$' + (c / 100).toFixed(c % 100 ? 2 : 0)

if (new URLSearchParams(location.search).get('bought') === '1') $('done').hidden = false

let cfg = null // { publishableKey, addons }
let stripe = null
let checkout = null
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

// "Add to this sale" row(s) come from the server; the Coming soon placeholder stays until one exists.
loadConfig().then((c) => {
  if (!c.addons.length) return
  const list = $('addon-list')
  list.innerHTML = ''
  for (const a of c.addons) {
    const row = document.createElement('label')
    row.className = 'add'
    const top = document.createElement('div'); top.className = 'add-top'
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.addEventListener('change', () => {
      box.checked ? picked.add(a.id) : picked.delete(a.id)
      if (checkout) openCheckout() // rebuild the session with the new total
    })
    const name = document.createElement('span'); name.className = 'add-name'; name.textContent = 'Add ' + a.title + ' to this sale'
    const note = document.createElement('span'); note.className = 'add-note'; note.textContent = '+' + money(a.cents)
    top.append(box, name, note)
    row.append(top)
    if (a.blurb) { const b = document.createElement('p'); b.className = 'add-blurb'; b.textContent = a.blurb; row.append(b) }
    if (a.images && a.images.length) {
      const strip = document.createElement('div'); strip.className = 'add-imgs'
      for (const src of a.images.slice(0, 3)) {
        const im = document.createElement('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; im.width = 300; im.height = 400
        strip.append(im)
      }
      row.append(strip)
    }
    list.append(row)
  }
}).catch(() => {})

const closeCheckout = () => {
  if (checkout) { try { checkout.destroy() } catch {} checkout = null }
  $('co').hidden = true
  $('buy-box').hidden = false
  panel.classList.remove('paying')
}

async function openCheckout() {
  say('')
  const c = await loadConfig()
  if (!c.publishableKey) throw new Error('Checkout isn’t switched on yet. Check back soon.')
  const S = await waitForStripe()
  stripe = stripe || S(c.publishableKey)
  if (checkout) { try { checkout.destroy() } catch {} checkout = null }
  $('buy-box').hidden = true
  $('co').hidden = false
  panel.classList.add('paying')
  panel.scrollTo({ top: 0 })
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

btn.addEventListener('click', async (e) => {
  e.preventDefault()
  if (btn.getAttribute('aria-busy') === 'true') return
  btn.setAttribute('aria-busy', 'true')
  const label = btn.textContent
  btn.textContent = 'OPENING CHECKOUT…'
  try {
    await openCheckout()
  } catch (err) {
    closeCheckout()
    if (err.message !== 'owned') say(err.message && err.message !== 'stripe.js' ? err.message : 'Checkout didn’t open. Try again in a sec.')
  }
  btn.removeAttribute('aria-busy')
  btn.textContent = label
})

$('back').addEventListener('click', closeCheckout)
