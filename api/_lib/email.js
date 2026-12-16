// Server-only. Sends the instant "You're going" email through Resend's HTTP API.
// Needs RESEND_API_KEY. COLLAB_EMAIL_FROM sets the sender (the domain must be verified in Resend).
// If either is missing the RSVP still saves, and the guest gets their lounge link on screen instead.
import { siteUrl } from './clients.js'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.COLLAB_EMAIL_FROM)

export async function sendGoingEmail({ to, name, character, characterIg, loungeUrl, kitUrl }) {
  if (!emailReady()) return false
  const subject = "Congratulations, pack your bags. You're going to After Hours."
  const text = `Hi ${name},

Congratulations, pack your bags. ${character} is going to After Hours: 2027, a her.exe event.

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

  const html = `<!doctype html><html><body style="margin:0;background:#0c0b0a;color:#f6f1e8;font-family:Georgia,serif">
<div style="max-width:560px;margin:0 auto;padding:40px 28px">
<img src="${siteUrl()}/collab/brand/wordmark-ivory.png" width="260" alt="After Hours, a her.exe event" style="display:block;width:260px;height:auto;margin:0 0 28px;border:0">
<p style="font:600 11px/1.4 Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#b9b2a3;margin:0 0 14px">RSVP confirmed · New Year's Eve 2026</p>
<h1 style="font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:40px;line-height:1.05;margin:0 0 24px">Pack your bags.<br>You're going.</h1>
<p style="font:16px/1.6 Arial,sans-serif;margin:0 0 16px">Hi ${esc(name)}, ${esc(character)} is on the list. New Year's Eve, black tie, Golden Age Glamour. Red carpet, champagne tower, and a secret performance we've been sworn not to talk about.</p>
<p style="margin:28px 0"><a href="${esc(loungeUrl)}" style="display:inline-block;background:#f4efe6;color:#0b0a0a;text-decoration:none;font:600 13px Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;padding:16px 26px">Enter the guest lounge</a></p>
<p style="font:13px/1.6 Arial,sans-serif;color:#b9b2a3;margin:0 0 24px">This link is your key, just for you. Please don't share it.</p>
<p style="font:15px/1.6 Arial,sans-serif;margin:0 0 10px"><b>Kate's table.</b> Before the party, Kate pulls five names at random. Those five get group photos with Kate after the event, and approve every one before it posts.</p>
<p style="font:15px/1.6 Arial,sans-serif;margin:0 0 10px"><b>The night.</b> On 31 December, post your own photos leading up to midnight US Eastern, then keep going after midnight. Roundups welcome.</p>
<p style="font:15px/1.6 Arial,sans-serif;margin:0 0 24px"><b>The rules.</b> Keep @${esc(characterIg)} public, label everything as AI, and use #AfterHoursHerExe. Guest kit: <a href="${esc(kitUrl)}" style="color:#f4efe6">${esc(kitUrl)}</a></p>
<p style="font:15px/1.6 Arial,sans-serif;margin:0">See you on the carpet,<br>Kate</p>
<p style="font:11px/1.5 Arial,sans-serif;color:#8a8478;margin:36px 0 0">Kate Francis is an AI character made by her.exe. Every photo from After Hours: 2027 is AI-generated and labelled.</p>
</div></body></html>`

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
