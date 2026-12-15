// The event this page is taking RSVPs for. Shared by the page and the /api/collab functions,
// so keep it plain JS (no JSX, no browser-only code).
// Next party: copy this object, change the id, name and dates, and the whole flow follows.

export const EVENT = {
  id: 'reboot-2026',
  name: 'The Reboot',
  host: 'Kate Francis',
  night: 'New Year’s Eve 2026',
  // Real dates only. Nothing on this page counts down to a deadline that isn't real.
  closesAt: '2026-12-21T23:59:00Z', // Sunday Dec 21, 11:59pm UK time
  closesLabel: 'Sunday, December 21',
  pickLabel: 'December 22',
  approveLabel: 'December 29 to 30',
  postLabel: 'New Year’s Eve',
  capacity: 15, // roughly how many guests make the list
  headliners: 5, // Instagram allows 5 collaborators per post
}

export const isClosed = (now = Date.now()) => now > Date.parse(EVENT.closesAt)

export const LIMITS = {
  refsMin: 3,
  refsMax: 6,
  fileBytes: 15 * 1024 * 1024,
  types: ['image/jpeg', 'image/png', 'image/webp'],
}

export const OUTFITS = [
  { id: 'black-tie', label: 'Black tie, all black' },
  { id: 'silver', label: 'Silver and sequins' },
  { id: 'cherry', label: 'A cherry red moment' },
  { id: 'hot-pink', label: 'A hot pink moment' },
  { id: 'upload', label: 'I’ll send their outfit' },
  { id: 'stylist', label: 'Let Kate’s stylist pick' },
]

export const RELATIONS = [
  { id: 'besties', label: 'Besties' },
  { id: 'frenemies', label: 'Frenemies' },
  { id: 'rivals', label: 'Flirty rivals' },
  { id: 'bathroom', label: 'Met in the bathroom line' },
  { id: 'strangers', label: 'Just met tonight' },
  { id: 'other', label: 'Something else' },
]

export const COMFORT = [
  { id: 'arm', label: 'Arm around' },
  { id: 'hug', label: 'Hug' },
  { id: 'cheek', label: 'Cheek kiss' },
  { id: 'hands', label: 'Holding hands' },
  { id: 'none', label: 'Hands off' },
]

export const REEL = [
  { id: 'yes', label: 'Yes' },
  { id: 'maybe', label: 'Maybe' },
  { id: 'no', label: 'Not this time' },
]

const pick = (list) => Object.fromEntries(list.map((o) => [o.id, o.label]))
export const LABELS = {
  outfit: pick(OUTFITS),
  relation: pick(RELATIONS),
  comfort: pick(COMFORT),
  reel: pick(REEL),
}

/** "@Kate.Francis " or an instagram.com URL -> "kate.francis". Empty string when it isn't a valid handle. */
export function cleanHandle(raw) {
  let h = String(raw || '').trim()
  h = h.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@+/, '')
  return /^[a-zA-Z0-9._]{1,30}$/.test(h) ? h.toLowerCase() : ''
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
