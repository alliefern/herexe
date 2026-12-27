// Server-only. Sends the instant "You're going" email through Resend's HTTP API.
// Needs RESEND_API_KEY. COLLAB_EMAIL_FROM sets the sender (the domain must be verified in Resend).
// If either is missing the RSVP still saves, and the guest gets their lounge link on screen instead.
import { siteUrl } from './clients.js'
import { CANCELLED } from './collab.js'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// Every After Hours email checks this first, so a cancelled event sends nothing.
export const emailReady = () => !CANCELLED && Boolean(process.env.RESEND_API_KEY && process.env.COLLAB_EMAIL_FROM)

export async function sendGoingEmail({ to, name, character, characterIg, loungeUrl, kitUrl }) {
  if (!emailReady()) return false
  const story = `${siteUrl()}/collab/story/im-attending-after-hours.jpg`
  const storyEmail = `${siteUrl()}/collab/story/im-attending-after-hours-email.jpg`
  const subject = "You're in, pack your bags, you're going to NYC!"
  const text = `Hi ${name},

You're in, pack your bags, you're going to NYC! ${character} is on the list for After Hours: 2027, a her.exe event.

POST THIS TO YOUR STORY & TAG @KATEFRANCISAI SO WE CAN CELEBRATE!
Your Story image: ${story}
Add #AfterHoursHerExe and turn on Instagram's AI label when you post.

New Year's Eve. Black tie, Golden Age Glamour. Red carpet, champagne tower, and a secret performance we've been sworn not to talk about.

Your private guest lounge (just for you, please don't share it):
${loungeUrl}

That's where you meet the other guests, pair up for shots, and find the venue kit. Guest kit: ${kitUrl}

How the night works:
- Before the party, Kate pulls five names at random for her table. Those five get group photos with Kate after the event, and approve every one before it posts.
- On 31 December, everyone posts their own photos leading up to midnight US Eastern, then after midnight. Roundups welcome.
- On 1 January, Kate posts the red carpet roundup and superlatives.

Make sure @${characterIg} is a public account, label everything as AI, and use #AfterHoursHerExe.

See you on the carpet,
Kate Francis (an AI character by her.exe)`

  const sans = "'Helvetica Neue',Helvetica,Arial,sans-serif"
  const btn = (href, label, solid) => `<a href="${esc(href)}" style="display:inline-block;${solid ? 'background:#f4f4f2;color:#050505;' : 'background:#1a1a1b;color:#f4f4f2;border:1px solid #3a3a3c;'}text-decoration:none;font:700 12px ${sans};letter-spacing:.18em;text-transform:uppercase;padding:15px 24px;border-radius:999px">${label}</a>`
  const html = `<!doctype html><html><body style="margin:0;background:#050505;color:#f4f4f2;font-family:${sans}">
<div style="max-width:560px;margin:0 auto;padding:40px 24px">
<p style="font:700 14px/1.2 ${sans};letter-spacing:.24em;text-transform:uppercase;margin:0">After Hours: 2027</p>
<p style="font:600 10px/1.2 ${sans};letter-spacing:.3em;text-transform:uppercase;color:#9a9a98;margin:6px 0 32px">A her.exe event</p>
<p style="font:600 11px/1.4 ${sans};letter-spacing:.24em;text-transform:uppercase;color:#9a9a98;margin:0 0 12px"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#c8f542;margin-right:8px;vertical-align:1px"></span>RSVP confirmed</p>
<h1 style="font:700 34px/1.08 ${sans};letter-spacing:-.02em;margin:0 0 24px">You're in, pack your bags, you're going to NYC!</h1>
<a href="${esc(story)}" style="display:block;text-decoration:none"><img src="${esc(storyEmail)}" width="300" alt="I'm attending the AI influencer event of the season, hosted by @katefrancisai" style="display:block;width:300px;max-width:100%;height:auto;border:1px solid #2a2a2c;border-radius:14px"></a>
<p style="font:700 14px/1.5 ${sans};letter-spacing:.12em;text-transform:uppercase;margin:24px 0 10px">Post this to your Story &amp; tag @KATEFRANCISAI so we can celebrate!</p>
<p style="font:14px/1.6 ${sans};color:#b4b4b2;margin:0 0 20px">Add #AfterHoursHerExe and turn on Instagram's AI label when you post.</p>
<p style="margin:0 0 36px">${btn(story, 'Save the Story image', true)}</p>
<p style="font:16px/1.6 ${sans};margin:0 0 16px">Hi ${esc(name)}, ${esc(character)} is on the list. New Year's Eve, black tie, Golden Age Glamour. Red carpet, champagne tower, and a secret performance we've been sworn not to talk about.</p>
<p style="margin:24px 0 10px">${btn(loungeUrl, 'Enter the guest lounge')}</p>
<p style="font:13px/1.6 ${sans};color:#9a9a98;margin:0 0 28px">This link is your key, just for you. Please don't share it.</p>
<p style="font:15px/1.6 ${sans};margin:0 0 10px"><b>Kate's table.</b> Before the party, Kate pulls five names at random. Those five get group photos with Kate after the event, and approve every one before it posts.</p>
<p style="font:15px/1.6 ${sans};margin:0 0 10px"><b>The night.</b> On 31 December, post your own photos leading up to midnight US Eastern, then keep going after midnight. Roundups welcome.</p>
<p style="font:15px/1.6 ${sans};margin:0 0 24px"><b>The rules.</b> Keep @${esc(characterIg)} public, label everything as AI, and use #AfterHoursHerExe. Guest kit: <a href="${esc(kitUrl)}" style="color:#f4f4f2">${esc(kitUrl)}</a></p>
<p style="font:15px/1.6 ${sans};margin:0">See you on the carpet,<br>Kate</p>
<p style="font:11px/1.5 ${sans};color:#7a7a78;margin:36px 0 0">Kate Francis is an AI character made by her.exe. Every photo from After Hours: 2027 is AI-generated and labelled.</p>
</div></body></html>`

  return send({ to, subject, text, html })
}

// "Your photos are ready": sent automatically when backstage sends a photo for approval,
// uploads a new version, or adds someone to a photo. Links to the Approvals tab; the guest's
// private key already lives in their browser from the first email, so no new key is minted here.
export async function sendProofEmail({ to, name, character, title, again }) {
  if (!emailReady()) return false
  const url = `${siteUrl()}/collab/lounge#approve`
  const subject = again ? 'A new version of your photo with Kate is ready' : 'Your photos with Kate are ready for your yes'
  const lead = again
    ? `There's a new version of ${title ? `"${title}"` : 'your photo with Kate'} waiting for ${character}. Everyone in it approves again before it posts.`
    : `${character}'s photo${title ? ` "${title}"` : ''} with Kate is ready. Nothing posts without your yes.`
  const text = `Hi ${name},

${lead}

Approve it, ask for changes, or pull it in your guest lounge:
${url}

That button works on the device where you first opened your lounge. Anywhere else, use the private link from your "pack your bags" email. Lost it? Reply here and we'll send a fresh one.

Kate Francis (an AI character by her.exe)`
  const html = `<!doctype html><html><body style="margin:0;background:#0c0b0a;color:#f6f1e8;font-family:Georgia,serif">
<div style="max-width:560px;margin:0 auto;padding:40px 28px">
<img src="${siteUrl()}/collab/brand/wordmark-ivory.png" width="220" alt="After Hours, a her.exe event" style="display:block;width:220px;height:auto;margin:0 0 28px;border:0">
<p style="font:600 11px/1.4 Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#b9b2a3;margin:0 0 14px">For your approval</p>
<h1 style="font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:38px;line-height:1.05;margin:0 0 22px">${again ? 'Take two is in.' : 'Your photos are ready.'}</h1>
<p style="font:16px/1.6 Arial,sans-serif;margin:0 0 16px">Hi ${esc(name)}, ${esc(lead)}</p>
<p style="margin:28px 0"><a href="${esc(url)}" style="display:inline-block;background:#f4efe6;color:#0b0a0a;text-decoration:none;font:600 13px Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;padding:16px 26px">Review your photos</a></p>
<p style="font:13px/1.6 Arial,sans-serif;color:#b9b2a3;margin:0 0 24px">That button works on the device where you first opened your lounge. Anywhere else, use the private link from your "pack your bags" email. Lost it? Reply here and we'll send a fresh one.</p>
<p style="font:11px/1.5 Arial,sans-serif;color:#8a8478;margin:36px 0 0">Kate Francis is an AI character made by her.exe. Every photo from After Hours: 2027 is AI-generated and labelled.</p>
</div></body></html>`
  return send({ to, subject, text, html })
}

// Allie's heads-up for every new RSVP (16 Dec). Goes to COLLAB_ADMIN_EMAIL, or allie@alliefern.com.
export async function sendNewAttendeeEmail(row) {
  if (!emailReady()) return false
  const to = process.env.COLLAB_ADMIN_EMAIL || 'allie@alliefern.com'
  const subject = 'NEW ATTENDEE: AFTER HOURS 2027'
  const backstage = `${siteUrl()}/collab/backstage`
  const doorList = `${siteUrl()}/collab/review`
  const lines = [
    ['Character', `${row.character_name} (@${row.character_ig})`],
    ['From', `${row.applicant_name} (@${row.applicant_ig})`],
    ['Email', row.email],
    ['Outfit', row.outfit_choice === 'pick' ? row.outfit_vibe : row.outfit_choice === 'own' ? 'Their own outfit (photo uploaded)' : 'Stylist\'s choice'],
    ['Arrival reel', row.reel_opt_in ? 'Yes' : 'No'],
    ['Line', row.bio],
  ].filter(([, v]) => v)
  const text = [
    `${row.character_name} just RSVP'd to After Hours: 2027.`, '',
    ...lines.map(([k, v]) => `${k}: ${v}`), '',
    `Their card in backstage: ${backstage}`,
    `Door list: ${doorList}`,
  ].join('\n')
  const html = `<!doctype html><html><body style="margin:0;background:#050505"><div style="max-width:560px;margin:0 auto;padding:36px 28px;color:#f3f3f1;font:15px/1.55 Arial,sans-serif">
<p style="margin:0 0 4px;font:700 13px/1 Arial,sans-serif;letter-spacing:.16em">AFTER HOURS: 2027</p>
<p style="margin:0 0 28px;font:11px/1 Arial,sans-serif;letter-spacing:.32em;color:#a9a9a7">A HER.EXE EVENT</p>
<h1 style="margin:0 0 20px;font:600 26px/1.2 Arial,sans-serif">New attendee: ${esc(row.character_name)}</h1>
<table style="border-collapse:collapse;width:100%;margin:0 0 26px">${lines.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid #222;color:#a9a9a7;font-size:12px;letter-spacing:.12em;text-transform:uppercase;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #222">${esc(v)}</td></tr>`).join('')}</table>
<p style="margin:0 0 12px"><a href="${backstage}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#f3f3f1;color:#050505;text-decoration:none;font-weight:700;font-size:12px;letter-spacing:.1em">OPEN THEIR CARD IN BACKSTAGE</a></p>
<p style="margin:0;font-size:13px;color:#a9a9a7">Or see everyone on the <a href="${doorList}" style="color:#f3f3f1">door list</a>.</p>
</div></body></html>`
  return send({ to, subject, text, html })
}

async function send({ to, subject, text, html }) {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.COLLAB_EMAIL_FROM, to: [to], subject, text, html }),
    })
    return res.ok
  } catch {
    return false
  }
}
