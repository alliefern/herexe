// Everything Allie might want to change about After Hours: 2027 lives here.

export const EVENT = {
  name: 'After Hours: 2027',
  presenter: 'A her.exe Event',
  monogram: 'AH',
  hashtag: '#AfterHoursHerExe',
  host: 'Kate Francis',
  hostIg: 'katefrancis', // TODO: confirm Kate's real handle
  // Shown to applicants and enforced by the server (api/_lib/collab.js). Keep them in sync.
  closesAt: '2026-12-21T23:59:59Z',
  closesLabel: 'Sunday 21 December, 11:59 PM UK time',
  guestCap: 15,
  dressCode: 'Black tie. Black, silver and one cherry red detail.',
  // Set this once you've picked UK or US midnight. Until then the kit page says it's coming.
  dropWindow: null, // e.g. '31 December, 6 PM to 9 PM UK time'
}

// Links for accepted guests. Leave null until the files exist; the kit page says "coming soon".
export const KIT = {
  venueKitUrl: null,  // exterior, door, step and repeat wall, interior, lighting refs
  cameoPackUrl: null, // Kate at the door, air kisses, pulling them into a photo
}

export const TIMELINE = [
  ['Sun 21 Dec', 'The guest list closes'],
  ['Mon 22 Dec', 'The list gets picked. Everyone hears back by email, yes or no.'],
  ['23 to 28 Dec', 'Photos get made from your refs and house rules'],
  ['29 to 30 Dec', 'You approve your slides. Nothing posts without your yes.'],
  ['31 Dec', 'Midnight. After Hours goes live.'],
  ['1 Jan', 'Red carpet roundup and New Year superlatives'],
]

export const OUTFIT_VIBES = [
  'Black column gown',
  'Liquid silver slip',
  'Cherry red satin',
  'Black velvet + diamonds',
  'Tailored tux',
  'Sheer black + silver jewelry',
]

export const KNOWS_KATE = [
  'Besties',
  'Frenemies',
  'Flirty rivals',
  'Met in the bathroom queue, now family',
  'Ex-roommates',
  'Something else',
]

export const COMFORT = [
  ['arm-around', 'Arm around'],
  ['hug', 'Hug'],
  ['cheek-kiss', 'Cheek kiss'],
  ['hands-off', 'Hands off, just vibes'],
]
