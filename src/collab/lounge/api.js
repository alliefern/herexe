// Browser side of the lounge and backstage. Talks only to our own /api functions, never to Supabase
// tables directly. In preview mode (no Supabase yet, or ?demo in the URL) everything runs on sample
// data in memory so the pages can be clicked through and screenshotted.
import { demoLounge, demoBackstage } from './demo'

export const forceDemo = () => new URLSearchParams(location.search).has('demo')

// ── Guest key: arrives in the link as #key=..., then lives in this browser only ──
const LOUNGE_KEY = 'ah-lounge-key'
export function takeKeyFromLink() {
  const m = location.hash.match(/key=([A-Za-z0-9_-]{20,100})/)
  if (m) {
    localStorage.setItem(LOUNGE_KEY, m[1])
    history.replaceState(null, '', location.pathname + location.search)
  }
  return localStorage.getItem(LOUNGE_KEY) || ''
}
export const forgetKey = () => localStorage.removeItem(LOUNGE_KEY)

async function call(url, key, body) {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + key, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (data.preview) return { preview: true }
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went sideways. Try again.'), { status: res.status })
  return data
}

// Upload one image: ask our server for a one-time signed URL, then PUT the file straight to storage.
async function put(signed, file) {
  const res = await fetch(signed.url, { method: 'PUT', headers: { 'content-type': file.type, 'x-upsert': 'false' }, body: file })
  if (!res.ok) throw new Error('The photo didn’t upload. Check your connection and try again.')
  return signed.path
}

export function loungeClient(key) {
  if (forceDemo()) return demoLounge()
  return {
    demo: false,
    load: () => call('/api/lounge', key),
    act: (action, body = {}) => call('/api/lounge', key, { action, ...body }),
    upload: async (kind, file) => put(await call('/api/lounge', key, { action: 'upload', kind, type: file.type, size: file.size }), file),
  }
}

export function backstageClient(key) {
  if (forceDemo()) return demoBackstage()
  return {
    demo: false,
    load: () => call('/api/lounge-admin', key),
    act: (action, body = {}) => call('/api/lounge-admin', key, { action, ...body }),
    upload: async (file) => put(await call('/api/lounge-admin', key, { action: 'upload', type: file.type, size: file.size }), file),
  }
}

export const ago = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
export const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
