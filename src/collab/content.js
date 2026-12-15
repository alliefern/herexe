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
  // Allie picked US midnight (Dec 15). Assumed US Eastern: midnight ET = 5 AM UK on 1 January.
  dropWindow: 'on 31 December between 9 PM and 11:59 PM US Eastern time (2 AM to 4:59 AM UK time on 1 January), before the midnight post',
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
  ['31 Dec', 'Midnight US Eastern (5 AM UK on 1 Jan). After Hours goes live.'],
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
