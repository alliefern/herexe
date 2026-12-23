// Server-only helpers for After Hours: 2027 applications (herexe.com/collab).
import { timingSafeEqual, createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

export const EVENT = 'after-hours-2027'
export const BUCKET = 'collab-refs'
// Allie cancelled the event on 23 Dec 2026: no RSVPs, uploads, lounge or guest emails.
// The pages have their own switch, EVENT.cancelled in src/collab/content.js. Keep them in sync.
export const CANCELLED = true
// Applications close Sunday 21 December 2026, 11:59 PM UK time (UK is on GMT in December).
export const CLOSES_AT = new Date(process.env.COLLAB_CLOSES_AT || '2026-12-21T23:59:59Z')

// The guest list lives in Allie's shared Supabase project (myiprefinery), not the members-area
// project, so it has its own variables. Server only: never prefix these with VITE_.
const URL_ = () => process.env.COLLAB_SUPABASE_URL
const KEY_ = () => process.env.COLLAB_SUPABASE_SERVICE_KEY
export const configured = () => Boolean(URL_() && KEY_())
export const db = () => createClient(URL_(), KEY_(), { auth: { persistSession: false, autoRefreshToken: false } })
export const isClosed = () => CANCELLED || Date.now() > CLOSES_AT.getTime()

export const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
export const MAX_BYTES = 10 * 1024 * 1024
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

// The review page sends the admin key as a Bearer token. Compare hashes so length can't leak.
export function isAdmin(request) {
  const key = process.env.COLLAB_ADMIN_KEY || ''
  if (key.length < 12) return false
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const a = createHash('sha256').update(given).digest()
  const b = createHash('sha256').update(key).digest()
  return timingSafeEqual(a, b)
}
