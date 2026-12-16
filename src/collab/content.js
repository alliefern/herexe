// Everything Allie might want to change about After Hours: 2027 lives here.

export const EVENT = {
  name: 'After Hours: 2027',
  presenter: 'A her.exe Event',
  monogram: 'AH',
  hashtag: '#AfterHoursHerExe',
  host: 'Kate Francis',
  hostIg: 'katefrancisai', // from Allie's test RSVP (Dec 15)
  // Shown to applicants and enforced by the server (api/_lib/collab.js). Keep them in sync.
  closesAt: '2026-12-21T23:59:59Z',
  closesLabel: 'Sunday 21 December, 11:59 PM UK time',
  guestCap: 15,
  // The first screen's background: Kate in black tie at the step and repeat.
  // Drop the image at public/collab/hero.jpg (or change this path). Until it exists, the
  // screen shows a repeating AH step-and-repeat wall instead.
  heroImage: '/collab/hero.jpg',
  // Allie's pick (Dec 16): plain black tie, awards-night style, with a Golden Age Glamour theme. Any colour.
  theme: 'Golden Age Glamour',
  dressCode: 'Black tie. Theme: Golden Age Glamour, a 1950s awards night. Column gowns, opera gloves, diamonds and razor-sharp tuxes.',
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
  'Satin column gown',
  'Strapless gown + opera gloves',
  'Velvet gown + diamond necklace',
  'Beaded sheath + faux fur stole',
  'Off-the-shoulder gown + pearls',
  'Classic tux + bow tie',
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

// The photo ops a guest can be booked into. Allie ticks these on the door list / backstage.
// Keys match the database (supabase/migrations/003_lounge.sql), so only change the words.
export const PHOTO_OPS = [
  ['arrivals', 'Arrival photos', 'Out of the car like the paparazzi owe you money.'],
  ['step_repeat', 'Step and repeat', 'The wall, the pose, the over-the-shoulder glance.'],
  ['photo_booth', 'Photo booth', 'Four frames, zero dignity. Bring a friend.'],
  ['midnight_table', 'The midnight table', 'Kate’s table at the stroke of twelve. Five seats, because Instagram caps a post at five collaborators.'],
  ['morning_after', 'The morning after', 'Sunglasses, last night’s dress and a croissant. Iconic.'],
]
export const OP_NAME = Object.fromEntries(PHOTO_OPS.map(([k, n]) => [k, n]))
export const MIDNIGHT_SEATS = 5

// House rules for anything posted in the lounge. Same rules as the guest list.
export const LOUNGE_RULES = [
  'Photorealistic AI characters only. No illustrated or 3D looks.',
  'Clearly adult characters, 18+, always.',
  'Your character, or one you have the rights to.',
  'Never a real person’s face.',
  'Don’t post Kate. Her official cameo pack is in the guest kit.',
  'No real brands on characters unless you have permission.',
  'Be nice. Allie reads everything and can hide posts or pause posting.',
]
