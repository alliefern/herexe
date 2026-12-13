// POST /api/login { username, password } -> Supabase session tokens.
// Resolves a username to its email on the server so emails are never exposed to the browser.
// Wrong username and wrong password return the same message, so it can't be used to discover accounts.
import { admin, anon, json } from './_lib/clients.js'

const NOPE = 'That username and password don’t match.'

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: NOPE }, 400)
  }
  const username = String(body.username || '').trim()
  const password = String(body.password || '')
  if (!/^[a-zA-Z0-9_.]{3,24}$/.test(username) || !password) return json({ error: NOPE }, 401)

  const { data: email } = await admin().rpc('email_for_username', { p_username: username })
  if (!email) {
    await new Promise((r) => setTimeout(r, 400)) // keep timing similar to a real attempt
    return json({ error: NOPE }, 401)
  }

  const { data, error } = await anon().auth.signInWithPassword({ email, password })
  if (error) {
    const limited = /rate limit/i.test(error.message)
    return json({ error: limited ? 'Too many tries. Give it a minute and go again.' : NOPE }, limited ? 429 : 401)
  }
  return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token })
}
