const $ = (id) => document.getElementById(id)
const form = $('intake')
const say = (t) => {
  const m = $('msg')
  m.textContent = t
  m.hidden = !t
}

const params = new URLSearchParams(location.search)
$('session_id').value = params.get('session_id') || ''

const help = $('help_name')
const character = $('character_name')
const random = $('full_random')
const details = $('details')

const syncName = () => {
  character.disabled = help.checked || random.checked
  if (help.checked) character.value = ''
}

const syncRandom = () => {
  const on = random.checked
  details.hidden = on
  details.querySelectorAll('input, textarea').forEach((el) => {
    el.disabled = on
  })
  form.classList.toggle('random-on', on)
  if (on) {
    help.checked = false
    character.value = ''
  }
  syncName()
}

help.addEventListener('change', syncName)
random.addEventListener('change', syncRandom)
syncRandom()

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  say('')
  const go = $('go')
  if (go.getAttribute('aria-busy') === 'true') return
  go.setAttribute('aria-busy', 'true')
  const label = go.textContent
  go.textContent = 'ONE SEC…'

  const body = {
    name: $('name').value,
    email: $('email').value,
    fullRandom: random.checked,
    characterName: character.value,
    helpName: help.checked,
    ageRange: $('age_range').value,
    hair: $('hair').value,
    eyes: $('eyes').value,
    skin: $('skin').value,
    style: $('style').value,
    inspo: $('inspo').value,
    platforms: $('platforms').value,
    rules: $('rules').value,
    sessionId: $('session_id').value,
    website: $('website').value,
  }

  if (!body.name.trim()) {
    say('I need your name.')
    go.removeAttribute('aria-busy')
    go.textContent = label
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    say('That email doesn’t look right.')
    go.removeAttribute('aria-busy')
    go.textContent = label
    return
  }
  if (!body.fullRandom && !body.helpName && !body.characterName.trim()) {
    say('Give her a name, or tick help me name her.')
    go.removeAttribute('aria-busy')
    go.textContent = label
    return
  }

  try {
    const r = await fetch('/api/kit-intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok || !d.ok) throw new Error(d.error || 'I couldn’t send that just now. Try again in a minute.')
    form.hidden = true
    $('done').hidden = false
  } catch (err) {
    say(err.message || 'I couldn’t send that just now. Try again in a minute.')
  }
  go.removeAttribute('aria-busy')
  go.textContent = label
})
