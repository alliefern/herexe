// Talks to /api/collab/*. With no backend connected (local dev, or Supabase not set up yet)
// everything runs in preview mode: RSVPs are kept in this browser only and the page says so.
import { EVENT } from './event'

const PREVIEW_KEY = 'herexe-collab-preview'

export async function getStatus() {
  try {
    const res = await fetch('/api/collab/status', { headers: { accept: 'application/json' } })
    if (!res.ok) return { live: false, closed: false }
    const body = await res.json()
    return { live: !!body.live, closed: !!body.closed }
  } catch {
    return { live: false, closed: false }
  }
}

async function post(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something glitched. Try again.')
  return data
}

/** PUT one file to a Supabase signed upload link, reporting progress 0..1. */
function upload(url, file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('cacheControl', '3600')
    form.append('', file)
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total)
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error('A photo didn’t upload. Check your connection and try again.')))
    xhr.onerror = () => reject(new Error('A photo didn’t upload. Check your connection and try again.'))
    xhr.send(form)
  })
}

/**
 * Sends a full RSVP. `files` is [{ kind: 'ref' | 'outfit', file: File }].
 * onProgress gets 0..1 across all photos.
 */
export async function submitRsvp({ live, answers, files, honeypot, onProgress }) {
  if (!live) return previewSubmit(answers, files, onProgress)

  const start = await post('/api/collab/start', {
    email: answers.you.email,
    website: honeypot,
    files: files.map((f) => ({ kind: f.kind, type: f.file.type, size: f.file.size })),
  })
  const done = new Array(files.length).fill(0)
  const report = () => onProgress(done.reduce((a, b) => a + b, 0) / files.length)
  // Two at a time: quick on wifi, doesn't choke a phone on 4G.
  let next = 0
  const worker = async () => {
    while (next < files.length) {
      const i = next++
      await upload(start.uploads[i].url, files[i].file, (p) => {
        done[i] = p
        report()
      })
      done[i] = 1
      report()
    }
  }
  await Promise.all([worker(), worker()])
  await post('/api/collab/submit', { id: start.id, token: start.token, answers })
}

// ── Review page ─────────────────────────────────────────────

export async function adminList(key) {
  const res = await fetch('/api/collab/admin', { headers: { authorization: 'Bearer ' + key } })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Couldn’t load the list.'), { status: res.status, preview: data.preview })
  return data.rows
}

export async function adminPatch(key, patch) {
  const res = await fetch('/api/collab/admin', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
    body: JSON.stringify(patch),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Couldn’t save that.')
  return data.row
}

// ── Preview mode (no backend) ───────────────────────────────

const readPreview = () => {
  try {
    return JSON.parse(localStorage.getItem(PREVIEW_KEY) || '[]')
  } catch {
    return []
  }
}
const writePreview = (rows) => {
  try {
    localStorage.setItem(PREVIEW_KEY, JSON.stringify(rows))
  } catch {
    // Storage full or blocked. Preview only, so nothing is lost that matters.
  }
}

/** Small JPEG thumbnail so preview RSVPs fit in localStorage. */
function thumb(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const s = 360 / Math.max(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * Math.min(1, s))
      c.height = Math.round(img.height * Math.min(1, s))
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    img.src = url
  })
}

async function previewSubmit(answers, files, onProgress) {
  const rows = readPreview()
  if (rows.some((r) => r.email === answers.you.email.toLowerCase() && r.status !== 'withdrawn')) {
    throw new Error('There’s already an RSVP on that email. (Preview mode: clear it on the review page.)')
  }
  const photos = []
  for (let i = 0; i < files.length; i++) {
    photos.push({ kind: files[i].kind, path: 'preview-' + i, url: await thumb(files[i].file) })
    for (let t = 1; t <= 4; t++) {
      await new Promise((r) => setTimeout(r, 90))
      onProgress((i + t / 4) / files.length)
    }
  }
  const now = new Date().toISOString()
  rows.unshift({
    id: crypto.randomUUID(),
    event: EVENT.id,
    status: 'pending',
    headliner: false,
    email: answers.you.email.toLowerCase(),
    creator_name: answers.you.name,
    creator_handle: answers.you.handle,
    character_name: answers.character.name,
    character_handle: answers.character.handle,
    answers,
    photos,
    admin_notes: '',
    created_at: now,
    submitted_at: now,
    updated_at: now,
  })
  writePreview(rows)
}

export const preview = {
  list: async () => readPreview(),
  patch: async (p) => {
    const rows = readPreview()
    const row = rows.find((r) => r.id === p.id)
    if (!row) throw new Error('Not found.')
    if (p.headliner) {
      if ((p.status || row.status) !== 'accepted') throw new Error('Accept them first, then make them a headliner.')
      if (rows.filter((r) => r.headliner && r.id !== p.id).length >= EVENT.headliners)
        throw new Error(`You already have ${EVENT.headliners} headliners. Instagram caps collaborators at 5.`)
    }
    Object.assign(row, p, { updated_at: new Date().toISOString() })
    if (p.status && p.status !== 'accepted') row.headliner = false
    writePreview(rows)
    return row
  },
  clear: () => writePreview([]),
}
