// Character Starter Kit checkout IDs and the intake email to Allie.
// Update the Payment Link URL in src/kit/checkout.js. These IDs are what the webhook matches.
import { siteUrl } from './clients.js'

export const KIT_PAYMENT_LINK = 'plink_1UopAVRWDq01h8MDdGYXD6Xp'
export const KIT_PRICE = 'price_1UopARRWDq01h8MDaMsskZCc'
export const KIT_PRODUCT = 'prod_VqWCQbeDfSx5OY'

const FROM = () => process.env.UNPOSED_EMAIL_FROM || 'her.exe <allie@alliefern.com>'
const TO = () => process.env.COLLAB_ADMIN_EMAIL || 'allie@alliefern.com'
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export const sendReady = () => Boolean(process.env.RESEND_API_KEY)

const idOf = (v) => (typeof v === 'string' ? v : v?.id || '')

export function kitIdsMatch({ paymentLink, priceIds = [], productIds = [], metadata } = {}) {
  if (idOf(paymentLink) === KIT_PAYMENT_LINK) return true
  if (metadata?.product_id === 'kit' || metadata?.product_id === 'character-kit') return true
  if (priceIds.some((id) => idOf(id) === KIT_PRICE)) return true
  if (productIds.some((id) => idOf(id) === KIT_PRODUCT)) return true
  return false
}

export async function isCharacterKitSession(stripeClient, session) {
  if (kitIdsMatch({ paymentLink: session?.payment_link, metadata: session?.metadata })) return true
  const known = session?.metadata?.product_id
  if (known === 'unposed' || known === 'boss' || known === 'frostbite') return false
  if (!session?.id || !stripeClient) return false
  try {
    const { data } = await stripeClient.checkout.sessions.listLineItems(session.id, { limit: 20 })
    const priceIds = []
    const productIds = []
    for (const item of data || []) {
      priceIds.push(item.price)
      productIds.push(item.price?.product)
    }
    return kitIdsMatch({ priceIds, productIds })
  } catch {
    return false
  }
}

export async function sendKitIntakeEmail(fields) {
  if (!sendReady()) return false
  const rows = [
    ['Name', fields.name],
    ['Email', fields.email],
    ['Character', fields.characterName],
    ['Age range', fields.ageRange],
    ['Hair', fields.hair],
    ['Eyes', fields.eyes],
    ['Skin', fields.skin],
    ['Style / aesthetic', fields.style],
    ['Inspo / notes', fields.inspo],
    ['Where they will use her', fields.platforms],
    ['Must-haves / never include', fields.rules],
    ['Stripe session', fields.sessionId],
  ].filter(([, v]) => v)

  const randomLine = 'FULL RANDOM (Allie makes every decision)'
  const subject = fields.fullRandom
    ? `CHARACTER KIT INTAKE: FULL RANDOM (${fields.name})`
    : `CHARACTER KIT INTAKE: ${fields.characterName || fields.name}`
  const text = [
    'New Done-For-You AI Character Starter Kit intake.',
    ...(fields.fullRandom ? ['', randomLine] : []),
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `Reply to this email to reach ${fields.name} at ${fields.email}.`,
  ].join('\n')

  const html = `<!doctype html><html><body style="margin:0;background:#000;color:#fff;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:40px 26px">
<p style="margin:0 0 28px;font:italic 400 30px Georgia,'Times New Roman',serif;color:#fff">her.exe</p>
<p style="margin:0 0 10px;font:700 11px/1.2 Arial,sans-serif;letter-spacing:.22em;color:#a3a3a3">CHARACTER KIT INTAKE</p>
${fields.fullRandom ? `<p style="margin:0 0 16px;padding:12px 14px;border:1px solid #8a95ff;color:#fff;font:700 13px/1.4 Arial,sans-serif;letter-spacing:.08em">${esc(randomLine)}</p>` : ''}
<h1 style="margin:0 0 22px;font:400 36px/1 Impact,'Arial Narrow',sans-serif;letter-spacing:.01em;text-transform:uppercase">${esc(fields.fullRandom ? fields.name : fields.characterName || fields.name)}</h1>
<table style="border-collapse:collapse;width:100%;margin:0 0 26px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 14px 10px 0;border-top:1px solid #222;color:#a3a3a3;font-size:12px;letter-spacing:.12em;text-transform:uppercase;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:10px 0;border-top:1px solid #222;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join('')}</table>
<p style="margin:0;font:13px/1.55 Arial,sans-serif;color:#a3a3a3">Reply to this email to reach ${esc(fields.name)} at ${esc(fields.email)}.</p>
<p style="margin:28px 0 0;font:12px/1.5 Arial,sans-serif;color:#7a7a7a">${esc(siteUrl())}/kit/intake</p>
</div></body></html>`

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: FROM(),
        to: [TO()],
        reply_to: fields.email,
        subject,
        text,
        html,
      }),
    })
    return res.ok
  } catch {
    return false
  }
}
