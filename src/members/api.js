// Thin client for the /api/unposed-* functions. With VITE_MEMBERS_PREVIEW=1 it runs on fake data instead
// (for design review on a preview build that has no backend keys). Never set that on production.
const DEMO = import.meta.env.VITE_MEMBERS_PREVIEW === '1'

async function call(path, body) {
  try {
    const res = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, data }
  } catch {
    return { ok: false, status: 0, data: { error: 'No connection. Check your internet and try again.' } }
  }
}

const demo = {
  me: { email: 'demo@example.com', characters: [], active: null, sound: true, owned: ['unposed'], waitlist: [], counts: { unposed: 6, boss: 60 }, prices: { unposed: 1000, boss: 1000 } },
  prompts: [3, 7, 13, 17, 19, 20].map((n, i) => ({
    n, title: ['GIVE ME A SECOND', 'DEMO TWO', 'DEMO THREE', 'DEMO FOUR', 'DEMO FIVE', 'DEMO SIX'][i],
    vibe: 'Demo text, not a real prompt.', tags: i % 2 ? ['NIGHT', 'HEELS'] : ['HEELS', 'OUTDOORS'], image: `unposed/${String(n).padStart(3, '0')}.webp`,
    prompt: 'Create a photorealistic vertical 4:5 photograph of an adult woman. Use Image 1 as her sole identity reference. Preserve her facial features. This is placeholder text for design review only.\n\nAspect ratio: 4:5 portrait.',
  })),
}

export const api = {
  me: () => (DEMO ? Promise.resolve({ ok: true, status: 200, data: demo.me }) : call('/api/unposed-me')),
  pack: (id = 'unposed') => (DEMO ? Promise.resolve({ ok: true, status: 200, data: { prompts: demo.prompts } }) : call('/api/unposed-pack?id=' + encodeURIComponent(id))),
  gwd: () => (DEMO ? Promise.resolve({ ok: true, status: 200, data: { configured: { free: true, premium: true }, unlocked: { free: false, premium: false }, packs: [], courses: [] } }) : call('/api/unposed-gwd')),
  course: (id) => (DEMO ? Promise.resolve({ ok: false, status: 403, data: { error: 'locked' } }) : call('/api/unposed-lesson?course=' + encodeURIComponent(id))),
  lesson: (id, lessonId) => (DEMO ? Promise.resolve({ ok: false, status: 403, data: { error: 'locked' } }) : call('/api/unposed-lesson?course=' + encodeURIComponent(id) + '&lesson=' + encodeURIComponent(lessonId))),
  gwdUnlock: (password, tier) => (DEMO ? Promise.resolve({ ok: false, status: 401, data: { error: 'Demo build: no passwords here.' } }) : call('/api/unposed-gwd', { password, tier })),
  login: (email) => (DEMO ? Promise.resolve({ ok: true, status: 200, data: { ok: true } }) : call('/api/unposed-login', { email })),
  verify: (token) => call('/api/unposed-verify', { token }),
  logout: () => (DEMO ? Promise.resolve({ ok: true }) : call('/api/unposed-logout', {})),
  profile: (p) => (DEMO ? Promise.resolve({ ok: true }) : call('/api/unposed-profile', p)),
  waitlist: (productId, on) => (DEMO ? Promise.resolve({ ok: true }) : call('/api/unposed-waitlist', { productId, on })),
  checkout: (productId) => call('/api/unposed-checkout', { productId }),
  loveNote: (message, name) => (DEMO ? Promise.resolve({ ok: true, status: 200, data: { ok: true, note: { id: Date.now(), message, name: name || 'A member', at: new Date().toISOString(), mine: true } } }) : call('/api/unposed-love-note', { message, name })),
  loveNotes: () => (DEMO ? Promise.resolve({ ok: true, status: 200, data: { notes: [{ id: 1, message: 'Demo note, not a real one.', name: 'Demo', at: new Date().toISOString(), mine: false }] } }) : call('/api/unposed-love-note')),
  removeLoveNote: (id) => (DEMO ? Promise.resolve({ ok: true }) : call('/api/unposed-love-note', { remove: id })),
}
