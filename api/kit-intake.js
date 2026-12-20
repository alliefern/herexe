// POST /api/kit-intake — post-purchase brief for the Done-For-You AI Character Starter Kit.
// Validates the required fields, emails Allie through Resend, and returns JSON so the page can confirm.
import { json } from './_lib/clients.js'
import { sameOrigin, normEmail } from './_lib/unposed.js'
import { sendKitIntakeEmail, sendReady } from './_lib/character-kit.js'

const text = (v, max) => String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
const notes = (v, max) => String(v || '').replace(/\u0000/g, '').trim().slice(0, max)

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Something went sideways. Refresh and try again.' }, 403)
  if (!sendReady()) return json({ error: 'The intake form isn’t switched on yet. Email allie@alliefern.com and I’ll sort it.' }, 503)

  const b = await request.json().catch(() => ({}))
  if (b.website) return json({ ok: true }) // honeypot

  const fields = {
    name: text(b.name, 80),
    email: normEmail(b.email),
    characterName: b.helpName ? 'help me name her' : text(b.characterName, 80),
    ageRange: text(b.ageRange, 40),
    hair: text(b.hair, 120),
    eyes: text(b.eyes, 80),
    skin: text(b.skin, 80),
    style: text(b.style, 200),
    inspo: notes(b.inspo, 1200),
    platforms: text(b.platforms, 200),
    rules: notes(b.rules, 1200),
    sessionId: text(b.sessionId, 120),
  }

  if (!fields.name) return json({ error: 'I need your name.' }, 400)
  if (!fields.email) return json({ error: 'That email doesn’t look right.' }, 400)
  if (!fields.characterName) return json({ error: 'Give her a name, or tick help me name her.' }, 400)

  const sent = await sendKitIntakeEmail(fields)
  if (!sent) return json({ error: 'I couldn’t send that just now. Try again in a minute.' }, 502)
  return json({ ok: true })
}
