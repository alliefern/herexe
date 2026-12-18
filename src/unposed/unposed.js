// Sales page: the button opens Stripe Checkout (works signed in or out). No JS? It falls back to /members.
const btn = document.getElementById('buy')
const msg = document.getElementById('msg')
const say = (t) => { msg.textContent = t; msg.hidden = !t }

if (new URLSearchParams(location.search).get('bought') === '1') {
  const done = document.getElementById('done')
  done.hidden = false
}

btn.addEventListener('click', async (e) => {
  e.preventDefault()
  if (btn.getAttribute('aria-busy') === 'true') return
  btn.setAttribute('aria-busy', 'true')
  const label = btn.textContent
  btn.textContent = 'OPENING CHECKOUT…'
  say('')
  try {
    const r = await fetch('/api/unposed-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 'unposed' }),
    })
    const d = await r.json().catch(() => ({}))
    if (r.ok && d.url) return void location.assign(d.url)
    if (r.status === 409) return void location.assign('/members')
    say(d.error || 'Checkout didn’t open. Try again in a sec.')
  } catch {
    say('Checkout didn’t open. Try again in a sec.')
  }
  btn.removeAttribute('aria-busy')
  btn.textContent = label
})
