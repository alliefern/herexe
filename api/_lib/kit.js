// Server-only. Adds confirmed free-pack signups to Kit (the "Prompts list" tag, plus a tag for the pack they claimed).
// Needs KIT_API_KEY in Vercel (a Kit v4 API key). Without it, nothing is sent and signups simply stay pending:
// unposed_free_signups.kit_synced_at stays null, so they can be synced later. Never throws.
// Only addresses that opened their emailed sign-in link are ever sent to Kit, so nobody can be added by someone else typing their email.
import { db } from './collab.js'

const KIT = 'https://api.kit.com/v4'
const num = (v, d) => (Number(v) > 0 ? Number(v) : d)
export const KIT_TAGS = {
  list: num(process.env.KIT_PROMPTS_TAG_ID, 27588089), // "Prompts list"
  frostbite: num(process.env.KIT_FROSTBITE_TAG_ID, 27588090), // "FROSTBITE free pack"
}
export const kitReady = () => Boolean(process.env.KIT_API_KEY)

async function kit(path, body) {
  const res = await fetch(KIT + path, {
    method: 'POST',
    headers: { 'X-Kit-Api-Key': process.env.KIT_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  })
  return res.ok
}

export async function addToKit(email, productId) {
  if (!kitReady()) return false
  try {
    if (!(await kit('/subscribers', { email_address: email }))) return false
    const tags = [KIT_TAGS.list, KIT_TAGS[productId]].filter(Boolean)
    const results = await Promise.all(tags.map((id) => kit(`/tags/${id}/subscribers`, { email_address: email })))
    return results.every(Boolean)
  } catch {
    return false
  }
}

// Called when someone opens a sign-in link: marks their free signups confirmed, then syncs any confirmed ones to Kit.
export async function confirmFreeSignups(email) {
  try {
    const d = db()
    const now = new Date().toISOString()
    await d.from('unposed_free_signups').update({ confirmed_at: now }).eq('email', email).is('confirmed_at', null)
    if (!kitReady()) return
    const { data } = await d.from('unposed_free_signups').select('product_id').eq('email', email).not('confirmed_at', 'is', null).is('kit_synced_at', null)
    for (const r of data || []) {
      if (await addToKit(email, r.product_id)) await d.from('unposed_free_signups').update({ kit_synced_at: new Date().toISOString() }).eq('email', email).eq('product_id', r.product_id)
    }
  } catch {
    /* never block a login */
  }
}
