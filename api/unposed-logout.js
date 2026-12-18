import { json, sameOrigin, clearCookie } from './_lib/unposed.js'

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Nope.' }, 403)
  return json({ ok: true }, 200, { 'set-cookie': clearCookie() })
}
