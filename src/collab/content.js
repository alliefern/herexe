// Everything Allie might want to change about After Hours: 2027 lives here.

export const EVENT = {
  name: 'After Hours: 2027',
  // Allie cancelled the event on 23 Dec 2026. true = guest pages show Cancelled.jsx.
  // The server has its own switch, CANCELLED in api/_lib/collab.js. Keep them in sync.
  cancelled: true,
  presenter: 'A her.exe Event',
  monogram: 'AH',
  // Allie's After Hours logo files (16 Dec). Ivory versions sit on the black pages.
  brand: {
    wordmark: '/collab/brand/wordmark-ivory.webp',
    wordmarkPng: '/collab/brand/wordmark-ivory.png',
    seal: '/collab/brand/monogram-ivory-on-oxblood.webp',
    sealPng: '/collab/brand/monogram-ivory-on-oxblood.png',
  },
  hashtag: '#AfterHoursHerExe',
  host: 'Kate Francis',
  hostIg: 'katefrancisai', // from Allie's test RSVP (Dec 15)
  // Shown to applicants and enforced by the server (api/_lib/collab.js). Keep them in sync.
  closesAt: '2026-12-21T23:59:59Z',
  closesLabel: 'Sunday 21 December, 11:59 PM UK time',
  // No cap and no approval step (Allie, 16 Dec): RSVP = you're going. Allie picks this many
  // guests at random for Kate's table, the group photos with Kate after the event.
  tableSeats: 5,
  // The first screen's background: Kate in black tie at the step and repeat.
  // Drop the image at public/collab/hero.jpg (or change this path). Until it exists, the
  // screen shows a repeating AH step-and-repeat wall instead.
  heroImage: '/collab/hero.jpg',
  // Allie's pick (Dec 16): plain black tie, awards-night style, with a Golden Age Glamour theme. Any colour.
  theme: 'Golden Age Glamour',
  dressCode: 'Black tie. Theme: Golden Age Glamour, a 1950s awards night. Column gowns, opera gloves, diamonds and razor-sharp tuxes.',
  // Allie picked US midnight (Dec 15). Assumed US Eastern: midnight ET = 5 AM UK on 1 January.
  // The ball drop: midnight US Eastern on New Year's Eve (5 AM UK on 1 January). Drives the lounge countdown.
  dropAt: '2027-01-01T05:00:00Z',
  dropLabel: 'Midnight US Eastern · 5 AM UK on 1 Jan',
  dropWindow: 'on 31 December between 9 PM and 11:59 PM US Eastern time (2 AM to 4:59 AM UK time on 1 January), before the midnight post',
}

// What's in the guest kit, in one line each (shown on the guest's invitation).
export const KIT_CONTENTS = [
  ['Venue kit', 'Night shots of the arrival, red carpet and step and repeat, plus the photo booth backdrop, to download full size.', 'venueKitUrl'],
  ['Kate cameo pack', 'Official photos and clips of Kate to drop into your shots. Please don’t generate Kate yourself.', 'cameoPackUrl'],
  ['The rules', 'Dress code, when to post, who to tag and how to label it as AI.', null],
]

// The venue kit: Allie's reference shots of the venue (16 Dec). Full-size PNGs download from the kit page.
// file: null = still coming (shown as a placeholder).
export const VENUE = [
  ['Arrival', 'The hotel entrance, carpet and doors. For getting out of the car.', 'after-hours-arrival'],
  ['Red carpet', 'Down the carpet towards the wall. For the walk.', 'after-hours-red-carpet'],
  ['Step and repeat', 'Straight on to the logo wall. For the pose.', 'after-hours-step-and-repeat'],
  ['Photo booth', 'Velvet curtains and the logo wall. For the booth shots.', 'after-hours-photo-booth'],
]

// Links for accepted guests. Leave null until the files exist; the kit page says "coming soon".
export const KIT = {
  venueKitUrl: '/collab/kit#venue', // Allie's venue shots (16 Dec), downloadable on the kit page
  cameoPackUrl: null, // Kate at the door, air kisses, pulling them into a photo
}

export const TIMELINE = [
  ['Sun 21 Dec', 'RSVPs close'],
  ['Mon 22 Dec', 'Kate pulls five names at random for her table (these are the five accounts tagged in one group post on 1 January)'],
  ['Until 31 Dec', 'Find your collaborations in Find friends and check your to-do list'],
  ['29 to 30 Dec', 'Kate’s table approves their group photos. Nothing posts without your yes.'],
  ['31 Dec', 'Everyone posts their own photos leading up to midnight US Eastern (5 AM UK on 1 Jan), then after midnight'],
  ['1 Jan', 'Roundups, the red carpet recap and New Year superlatives'],
]

// The little luxuries teased on the welcome screen. The performer is a fictional tease: never
// name or hint at a real celebrity.
export const EXTRAS = [
  'A secret headline performance (we’ve been sworn to silence)',
  'A champagne tower taller than your ex’s ego',
  'Flashbulbs, a red carpet and a proper step and repeat',
  'Kate’s table at midnight, five guests picked at random',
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
  ['midnight_table', 'Kate’s table', 'Five guests picked at random for group photos with Kate, posted after the party. Five seats, because Instagram caps a post at five collaborators.'],
  ['morning_after', 'The morning after', 'Sunglasses, last night’s dress and a croissant. Iconic.'],
]
// What guests can pair up for in Find friends, and opt into on their card (Allie, 16 Dec).
export const PAIR_KINDS = [
  ['selfie', 'Selfies', 'Feature me in selfies'],
  ['photo_booth', 'Photo booth', 'Feature me in photo booth shots'],
]
export const OP_NAME = { selfie: 'Selfie', ...Object.fromEntries(PHOTO_OPS.map(([k, n]) => [k, n])) }
export const MIDNIGHT_SEATS = 5

// House rules for guest cards (character photo, outfit, line). Same rules as the guest list.
export const LOUNGE_RULES = [
  'Photorealistic AI characters only. No illustrated or 3D looks.',
  'Clearly adult characters, 18+, always.',
  'Your character, or one you have the rights to.',
  'Never a real person’s face.',
  'Don’t post Kate. Her official cameo pack is in the guest kit.',
  'No real brands on characters unless you have permission.',
  'Be nice. Allie sees every card and can take a photo down.',
]

// Glass look (Allie, 16 Dec): every page opens on a venue photo fading into black, cycling through the venue shots.
const V = (f) => `/collab/venue/after-hours-${f}.webp`
export const HERO = {
  invite: V('arrival'),
  approve: V('red-carpet'),
  friends: V('friends'), // Allie's step and repeat portrait, for Find friends
  prompts: V('photo-booth'),
  rsvp: V('red-carpet'),
  form: V('step-and-repeat'),
  done: V('arrival'),
  kit: V('step-and-repeat'),
  review: V('photo-booth'),
  backstage: V('red-carpet'),
}
