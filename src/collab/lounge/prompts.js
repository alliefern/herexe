// The After Hours prompt library (Allie, 16 Dec). Guests copy these into their own image tool.
// Every prompt has a solo version and a with-friends version. {who} becomes the names.
// Rules baked in: photorealistic, adults only, no real brands, never Kate (she comes from the
// official cameo pack), and the after-party stays messy and fun, never explicit or harmful.
import { EVENT } from '../content'

// Allie's venue kit (public/collab/venue). Attach the image so the background matches the party.
export const VENUES = {
  arrival: { name: 'Arrival', file: 'after-hours-arrival', line: 'the grand hotel entrance at night: red carpet, brass doors, photographers lining the rope' },
  red_carpet: { name: 'Red carpet', file: 'after-hours-red-carpet', line: 'the red carpet at night, looking down it towards the After Hours logo wall' },
  step_repeat: { name: 'Step and repeat', file: 'after-hours-step-and-repeat', line: 'the After Hours step and repeat logo wall, shot straight on' },
  photo_booth: { name: 'Photo booth', file: 'after-hours-photo-booth', line: 'the photo booth: velvet curtains and the After Hours logo backdrop' },
}
export const venueImg = (k) => `/collab/venue/${VENUES[k].file}.webp`
export const venuePng = (k) => `/collab/venue/${VENUES[k].file}.png`

// Camera and light presets. Each prompt picks a sensible default; guests can swap.
export const CAMERAS = [
  ['flash', 'Paparazzi flash', 'shot on a 35mm camera with hard direct on-camera flash, crisp shadow behind, glossy magazine finish'],
  ['film', 'Golden Age film', '1950s Hollywood glamour photography, soft key light, warm highlights, fine film grain, shallow depth of field'],
  ['phone', 'Phone selfie', 'shot on a phone front camera with the flash on, arm’s-length selfie angle, slight wide-angle distortion, candid'],
  ['disposable', 'Disposable cam', 'disposable camera snapshot, built-in flash, a little overexposed, heavy grain, slightly off-centre framing'],
  ['dawn', 'Sunrise light', 'early morning natural light, low pink and gold sun, long soft shadows, 35mm documentary street photography'],
]
export const CAMERA = Object.fromEntries(CAMERAS.map(([k, n, t]) => [k, { name: n, text: t }]))

const CHAOS = 'Messy and fun, not sloppy: everyone happy, safe and fully dressed, nothing explicit.'

// type: 'photo' (someone else took it) or 'selfie'. series = a carousel, one prompt per slide.
export const CATEGORIES = [
  {
    key: 'arrival', name: 'Arriving', prompts: [
      { key: 'car', title: 'Out of the car', venue: 'arrival', camera: 'flash', type: 'photo',
        solo: '{who} stepping out of a black vintage car onto the red carpet, one heel on the kerb, glancing over a shoulder at the photographers',
        group: '{who} stepping out of a black vintage car onto the red carpet together, mid-laugh, one holding the door for the others, flashes going off' },
      { key: 'walk', title: 'The walk in', venue: 'red_carpet', camera: 'flash', type: 'photo',
        solo: '{who} walking down the red carpet towards the logo wall, confident stride, chin up, outfit in motion',
        group: '{who} walking down the red carpet arm in arm towards the logo wall, in step, every head turning' },
      { key: 'arrival_selfie', title: 'Arrival selfie', venue: 'arrival', camera: 'phone', type: 'selfie',
        solo: '{who} taking a selfie at the hotel entrance just after arriving, red carpet and doors behind, fresh glam, can’t-believe-we’re-here smile',
        group: '{who} squeezed together for a selfie at the hotel entrance just after arriving, red carpet and doors behind, fresh glam, buzzing' },
    ],
  },
  {
    key: 'step', name: 'Step and repeat', prompts: [
      { key: 'pose', title: 'The pose', venue: 'step_repeat', camera: 'flash', type: 'photo',
        solo: '{who} posing at the After Hours step and repeat wall, full length, over-the-shoulder glance, one hand on the hip',
        group: '{who} posing together at the After Hours step and repeat wall, full length, staggered so every face is clear' },
      { key: 'between', title: 'Caught between poses', venue: 'step_repeat', camera: 'flash', type: 'photo',
        solo: '{who} caught mid-laugh between poses at the step and repeat wall, looking off camera, totally unguarded',
        group: '{who} caught mid-laugh between poses at the step and repeat wall, whispering something scandalous' },
    ],
  },
  {
    key: 'booth', name: 'Photo booth', prompts: [
      { key: 'strip', title: 'Four-frame strip', venue: 'photo_booth', camera: 'disposable', type: 'photo',
        solo: 'A vertical four-frame photo booth strip of {who} in the velvet booth. Frame 1: serious glamour pose. Frame 2: blowing a kiss. Frame 3: laughing. Frame 4: oversized sunglasses on',
        group: 'A vertical four-frame photo booth strip of {who} crammed into the velvet booth. Frame 1: serious glamour pose. Frame 2: pulling faces. Frame 3: a group squeeze. Frame 4: collapsing into laughter' },
      { key: 'booth_selfie', title: 'Booth selfie', venue: 'photo_booth', camera: 'phone', type: 'selfie',
        solo: '{who} taking a selfie inside the photo booth with a feather boa and a prop champagne glass, velvet curtain behind',
        group: '{who} piled into the photo booth for a selfie, feather boas and prop sunglasses, velvet curtain behind' },
    ],
  },
  {
    key: 'selfies', name: 'Selfies', prompts: [
      { key: 'mirror', title: 'Powder room mirror', camera: 'phone', type: 'selfie',
        solo: '{who} taking a mirror selfie in a marble powder room with gold taps and soft vanity bulbs, touching up lipstick',
        group: '{who} crowded into a marble powder room mirror selfie, gold taps, vanity bulbs, mid-gossip' },
      { key: 'dancefloor', title: 'Dance floor', camera: 'phone', type: 'selfie',
        solo: '{who} taking a selfie on a packed art deco dance floor, gold light and a mirrorball blurred behind',
        group: '{who} grabbing a selfie on a packed art deco dance floor, arms around each other, mirrorball blurred behind' },
      { key: 'tower', title: 'Champagne tower', camera: 'flash', type: 'selfie',
        solo: '{who} taking a selfie in front of a towering champagne coupe tower, raising a glass',
        group: '{who} taking a selfie in front of a towering champagne coupe tower, glasses clinking' },
    ],
  },
  {
    key: 'table', name: 'At the table', prompts: [
      { key: 'table_selfie', title: 'Table selfie', camera: 'phone', type: 'selfie',
        solo: '{who} taking a selfie at a candlelit velvet banquette, champagne coupes, white flowers and gold cutlery, the party blurred behind',
        group: '{who} leaning in for a selfie across a candlelit velvet banquette, coupes raised, white flowers, the party blurred behind' },
      { key: 'whisper', title: 'The whisper', camera: 'film', type: 'photo',
        solo: '{who} at a candlelit banquette, chin on hand, mid-story, eyebrow raised at someone off camera',
        group: '{who} at a candlelit banquette, one whispering to the others, someone mid-gasp, very much gossip' },
    ],
  },
  {
    key: 'midnight', name: 'Midnight', prompts: [
      { key: 'countdown', title: 'The countdown', camera: 'flash', type: 'photo',
        solo: '{who} at the stroke of midnight, gold confetti falling, coupe raised high, cheering',
        group: '{who} at the stroke of midnight, gold confetti falling, coupes raised, hugging and cheering' },
    ],
  },
  {
    key: 'after', name: 'After-party chaos', chaos: true, prompts: [
      { key: 'spray', title: 'Champagne spray', camera: 'flash', type: 'photo',
        solo: '{who} spraying a bottle of champagne into the air on the dance floor, foam arcing, flash freezing the droplets, laughing',
        group: '{who} spraying champagne over each other on the dance floor, foam arcing, flash freezing the droplets, shrieking with laughter' },
      { key: 'tabletop', title: 'Dancing on the table', camera: 'disposable', type: 'photo',
        solo: '{who} dancing on a sturdy banquette table, heels off, arms up, confetti in the air, guests cheering below',
        group: '{who} dancing on a sturdy banquette table together, heels off, arms up, confetti in the air, guests cheering below' },
      { key: 'heels_off', title: '4 AM, heels off', camera: 'disposable', type: 'photo',
        solo: '{who} sitting on the ballroom floor at 4 AM, heels kicked off, hair coming down, mascara a bit smudged, eating chips off a silver tray, grinning',
        group: '{who} sitting on the ballroom floor at 4 AM, heels kicked off, hair coming down, sharing chips off a silver tray, crying with laughter' },
      { key: 'after_selfie', title: 'After-party selfie', camera: 'phone', type: 'selfie',
        solo: '{who} taking a slightly blurry after-party selfie, hair messy, lipstick faded, glitter everywhere, empty coupes behind',
        group: '{who} taking a slightly blurry after-party selfie, hair messy, lipstick faded, glitter everywhere, someone mid-yawn' },
    ],
  },
  {
    key: 'sunrise', name: 'Sunrise walk home', prompts: [
      { key: 'walk_home', title: 'Walking home', camera: 'dawn', type: 'photo',
        solo: '{who} walking home down an empty city street at sunrise in last night’s outfit, heels in hand, a tux jacket over the shoulders, coffee in the other hand',
        group: '{who} walking home together down an empty city street at sunrise in last night’s outfits, heels in hand, leaning on each other, laughing' },
      { key: 'cab', title: 'Hailing a cab', camera: 'dawn', type: 'photo',
        solo: '{who} hailing a yellow cab at dawn outside the hotel, one arm up, outfit trailing, sunglasses on',
        group: '{who} hailing a yellow cab at dawn outside the hotel, one arm up, the others sitting on the kerb' },
      { key: 'back_seat', title: 'Back of the cab', camera: 'dawn', type: 'photo',
        solo: '{who} in the back seat of a cab at sunrise, head against the window, city waking up outside, soft smile',
        group: '{who} squashed into the back seat of a cab at sunrise, heads on shoulders, city waking up outside' },
      { key: 'bakery', title: 'Breakfast on the kerb', camera: 'dawn', type: 'photo',
        solo: '{who} sitting on the kerb outside a bakery at sunrise, croissant in hand, sunglasses on, last night’s outfit',
        group: '{who} sitting on the kerb outside a bakery at sunrise sharing croissants, sunglasses on, last night’s outfits' },
    ],
  },
  {
    key: 'series', name: 'Before and after', series: true, prompts: [
      { key: 'arrive_leave', title: 'Arrived vs left', type: 'photo', slides: [
        { label: 'Arrived', venue: 'arrival', camera: 'flash',
          solo: '{who} arriving at the hotel entrance at night, flawless glam, every hair in place, posing for the photographers',
          group: '{who} arriving at the hotel entrance at night, flawless glam, posing together for the photographers' },
        { label: 'Left', venue: 'arrival', camera: 'dawn',
          solo: 'The same spot and the same framing at sunrise: {who} leaving, hair down, heels in hand, a borrowed jacket, glitter everywhere, grinning',
          group: 'The same spot and the same framing at sunrise: {who} leaving, hair down, heels in hand, leaning on each other, glitter everywhere, grinning' },
      ] },
      { key: 'whole_night', title: 'The whole night', type: 'photo', slides: [
        { label: 'Arrival', venue: 'arrival', camera: 'flash',
          solo: '{who} stepping out of the car onto the red carpet', group: '{who} stepping out of the car onto the red carpet together' },
        { label: 'The wall', venue: 'step_repeat', camera: 'flash',
          solo: '{who} posing at the step and repeat wall', group: '{who} posing together at the step and repeat wall' },
        { label: 'After-party', camera: 'disposable', chaos: true,
          solo: '{who} on the dance floor in a shower of champagne and confetti, hair coming down',
          group: '{who} on the dance floor in a shower of champagne and confetti, hair coming down' },
        { label: 'Sunrise', camera: 'dawn',
          solo: '{who} walking home at sunrise, heels in hand', group: '{who} walking home together at sunrise, heels in hand' },
      ] },
    ],
  },
]

export const MAX_PEOPLE = 5 // Instagram caps a post at 5 collaborators anyway.

const names = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1])
const range = (a, b) => (a === b ? `Image ${a}` : `Images ${a}–${b}`)
const lower = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
const end = (s) => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.')

// Kate's likeness belongs to her.exe: never a prompt subject.
export const isKate = (name) => /\bkate\b|francis/i.test(name || '')

// Build one prompt.
// people: [{ name, look, outfit, face: n, body: n }] (person 1 is the guest). Ref counts are what they'll attach.
// Returns { refs: [{ n, who, what }], text }.
export function buildPrompt({ scene, people, camera, venue, chaos }) {
  let n = 0
  const refs = []
  const who = []
  for (const p of people) {
    const parts = []
    if (p.face) { parts.push(`${range(n + 1, n + p.face)} (face)`); for (let i = 0; i < p.face; i++) refs.push({ n: ++n, who: p.name, what: 'Face', src: p.faceSrc?.[i] }) }
    if (p.body) { parts.push(`${range(n + 1, n + p.body)} (body)`); for (let i = 0; i < p.body; i++) refs.push({ n: ++n, who: p.name, what: 'Body', src: p.bodySrc?.[i] }) }
    who.push(`• ${p.name}${parts.length ? ` [${parts.join(', ')}]` : ''}: ${p.look ? end(p.look) : 'Looks exactly as in the reference images.'} Wearing ${p.outfit ? lower(p.outfit.replace(/[.\s]+$/, '')) : `a black-tie look for ${EVENT.theme}`}.`)
  }
  if (venue) refs.push({ n: ++n, who: 'Venue', what: VENUES[venue].name, venue })

  const solo = people.length === 1
  const lines = [
    end(scene.replace('{who}', names(people.map((p) => p.name)))),
    '',
    solo ? 'Who:' : 'Who’s who:',
    ...who,
    '',
    solo
      ? `Keep ${people[0].name} exactly as in the reference images. Only ${people[0].name} in focus; anyone else is a blurred, anonymous party guest.`
      : `Exactly ${people.length} people in focus, every face clearly visible. Keep each face exactly as in that person’s reference images. Never blend or swap faces. Background guests blurred and anonymous.`,
    venue ? `Setting: ${VENUES[venue].line}. Match the background in Image ${n}.` : null,
    `Dress code: black tie, ${EVENT.theme}, a 1950s awards night.`,
    `Camera: ${CAMERA[camera].text}.`,
    `Photorealistic photograph. Everyone is clearly an adult. No text, watermarks or brand logos.${chaos ? ' ' + CHAOS : ''}`,
  ].filter((l) => l !== null)
  return { refs, text: lines.join('\n') }
}
