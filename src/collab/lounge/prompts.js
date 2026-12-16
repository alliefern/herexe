// The After Hours prompt library (Allie, 16 Dec). Guests copy these into their own image tool.
// Every prompt has a solo version and a with-friends version, plus the full shoot brief: pose,
// expression, hair and makeup, setting, lens, light and mood. {who} becomes the names.
// Rules baked in: photorealistic, adults only, no real brands, never Kate (she comes from the
// official cameo pack), and the after-party stays messy and fun, never explicit or harmful.
import { EVENT } from '../content'

// Allie's venue kit (public/collab/venue). Attach the image so the background matches the party.
export const VENUES = {
  arrival: { name: 'Arrival', file: 'after-hours-arrival', line: 'the grand hotel entrance at night: marble columns, brass revolving doors, a red carpet running up the steps, potted topiary, photographers three deep behind a velvet rope' },
  red_carpet: { name: 'Red carpet', file: 'after-hours-red-carpet', line: 'the red carpet at night, looking down its length towards the After Hours logo wall, brass stanchions and velvet ropes either side' },
  step_repeat: { name: 'Step and repeat', file: 'after-hours-step-and-repeat', line: 'the After Hours step and repeat wall shot straight on, the repeating AH monogram crisp behind, red carpet underfoot' },
  photo_booth: { name: 'Photo booth', file: 'after-hours-photo-booth', line: 'the photo booth: heavy oxblood velvet curtains drawn back, the After Hours logo backdrop, a small brass stool' },
}
export const venueImg = (k) => `/collab/venue/${VENUES[k].file}.webp`
export const venuePng = (k) => `/collab/venue/${VENUES[k].file}.png`

// Camera and light presets: the overall look. Each prompt picks a default; guests can swap.
export const CAMERAS = [
  ['flash', 'Paparazzi flash', 'press photographer’s full-frame camera with a hard direct on-camera flash, crisp shadow on the wall behind, deep blacks, glossy magazine finish'],
  ['film', 'Golden Age film', '1950s Hollywood studio glamour: medium-format film look, sculpted key light from high camera-left, soft fill, fine grain, warm highlights'],
  ['phone', 'Phone selfie', 'modern phone front camera, flash on, arm’s-length angle slightly above eye level, mild wide-angle distortion at the edges, candid and unretouched'],
  ['disposable', 'Disposable cam', '35mm disposable camera with its built-in flash: slightly overexposed faces, falling-off background, heavy grain, a little motion blur, off-centre framing'],
  ['dawn', 'Sunrise light', 'early-morning natural light only, low pink and gold sun, long soft shadows, documentary street photography, gentle haze'],
]
export const CAMERA = Object.fromEntries(CAMERAS.map(([k, n, t]) => [k, { name: n, text: t }]))

const CHAOS = 'Messy and fun, never sloppy: everyone happy, safe, laughing and fully dressed. Nothing explicit, nobody hurt, nobody passed out.'
const REALISM = 'Photorealistic photograph, not a render. Natural skin texture with visible pores and fine peach fuzz, real fabric weight, creases and sheen, believable hands with five fingers, accurate jewellery reflections, true-to-life proportions. No airbrushed plastic skin, no extra limbs or fingers, no text, watermarks or brand logos (the After Hours logo wall is the only branding). Everyone is clearly an adult.'

// Glam presets, so each prompt reads like a real shoot brief.
const GLAM = {
  fresh: 'fresh, camera-ready glam: sculpted Old Hollywood waves or a polished updo, soft winged liner, fluffy brows, satin skin, a classic red or deep berry lip, glinting diamond studs',
  booth: 'glam still mostly intact: waves loosening, a stray curl across the forehead, lipstick slightly kissed off at the centre',
  midnight: 'glam a few hours in: hair softened and a little undone, a hint of shine on the skin, lipstick reapplied in a hurry',
  messy: 'glam fully lived-in: updo collapsing into loose tendrils, mascara faintly smudged under the eyes, lipstick faded to a stain, a dusting of gold glitter on the cheekbones and collarbones',
  morning: 'last night’s glam after sunrise: hair down and tousled, liner softened and smudged, bare lips, a glow of tiredness and pure joy',
}

// type: 'photo' (someone else took it) or 'selfie'. series = a carousel, one prompt per slide.
// pose: [solo, group]. glam, lens, light, mood, setting: the brief. venue = attach that kit image.
export const CATEGORIES = [
  {
    key: 'arrival', name: 'Arriving', prompts: [
      { key: 'car', title: 'Out of the car', venue: 'arrival', camera: 'flash', type: 'photo', glam: 'fresh',
        solo: '{who} stepping out of the back of a gleaming black 1950s sedan onto the red carpet, chauffeur’s gloved hand holding the door',
        group: '{who} spilling out of the back of a gleaming black 1950s sedan onto the red carpet together, chauffeur holding the door',
        pose: ['one heeled foot on the kerb, gown gathered in one hand, glancing back over the shoulder straight into the lenses', 'the first one out turning to help the next with a gown train, the last still ducking out of the car, all mid-laugh'],
        lens: '50mm at f/2.8 from the press line, waist-up to full length', light: 'staccato paparazzi flashes against the warm amber glow of the hotel entrance, a flare or two catching the chrome',
        mood: 'the moment the whole carpet turns to look' },
      { key: 'walk', title: 'The walk in', venue: 'red_carpet', camera: 'flash', type: 'photo', glam: 'fresh',
        solo: '{who} walking down the red carpet towards the After Hours logo wall',
        group: '{who} walking down the red carpet arm in arm towards the After Hours logo wall',
        pose: ['mid-stride, chin lifted, shoulders back, gown or tux jacket swinging with the step, eyes just off camera', 'in perfect step, arms linked, one throwing a look back at the photographers, the others laughing'],
        lens: '85mm at f/2 from the end of the carpet, full length with the carpet leading into the frame', light: 'flashes popping along both sides of the carpet, warm practical lamps on the stanchions',
        mood: 'main character energy, unbothered and expensive' },
      { key: 'arrival_selfie', title: 'Arrival selfie', venue: 'arrival', camera: 'phone', type: 'selfie', glam: 'fresh',
        solo: '{who} taking a selfie at the top of the hotel steps just after arriving, red carpet and brass doors behind',
        group: '{who} squeezed together for a selfie at the top of the hotel steps just after arriving, red carpet and brass doors behind',
        pose: ['phone held high at arm’s length, head tilted, the other hand touching an earring', 'cheeks pressed together, one holding the phone, someone mid-scream with excitement'],
        lens: 'phone front camera, 24mm equivalent', light: 'phone flash on the faces, the warm glow of the entrance and blurred photographer flashes behind',
        mood: 'can’t-believe-we’re-actually-here excitement' },
    ],
  },
  {
    key: 'step', name: 'Step and repeat', prompts: [
      { key: 'pose', title: 'The pose', venue: 'step_repeat', camera: 'flash', type: 'photo', glam: 'fresh',
        solo: '{who} posing at the After Hours step and repeat wall',
        group: '{who} posing together at the After Hours step and repeat wall',
        pose: ['full length, body angled three-quarters, one hand on the hip, weight on the back foot, over-the-shoulder glance, chin down a touch', 'full length, staggered shoulder to shoulder so every face is clear, hands on waists, one doing the over-the-shoulder glance'],
        lens: '70mm at f/4, straight on, camera at chest height', light: 'hard on-camera flash with a second flash bouncing off the wall, crisp shadow behind each person',
        mood: 'awards-night poise, effortlessly iconic' },
      { key: 'between', title: 'Caught between poses', venue: 'step_repeat', camera: 'flash', type: 'photo', glam: 'fresh',
        solo: '{who} caught mid-laugh between poses at the step and repeat wall',
        group: '{who} caught between poses at the step and repeat wall, whispering something scandalous',
        pose: ['head thrown back laughing, hand at the collarbone, looking off camera at someone out of frame', 'one cupping a hand to another’s ear, the rest wide-eyed and grinning'],
        lens: '85mm at f/2.8, three-quarter length, a sliver of a photographer’s shoulder in the foreground', light: 'single flash pop, slightly off-axis, warm spill from the carpet lamps',
        mood: 'the candid that goes more viral than the posed one' },
    ],
  },
  {
    key: 'booth', name: 'Photo booth', prompts: [
      { key: 'strip', title: 'Four-frame strip', venue: 'photo_booth', camera: 'disposable', type: 'photo', glam: 'booth',
        solo: 'A vertical four-frame photo booth strip of {who} in the velvet booth. Frame 1: serious glamour pose. Frame 2: blowing a kiss. Frame 3: laughing. Frame 4: oversized sunglasses on',
        group: 'A vertical four-frame photo booth strip of {who} crammed into the velvet booth. Frame 1: serious glamour pose. Frame 2: pulling faces. Frame 3: a group squeeze. Frame 4: collapsing into laughter',
        pose: ['seated on the brass stool, shoulders square to the lens, same framing in every frame', 'sitting on laps and leaning in from the edges, same framing in every frame'],
        lens: 'fixed booth camera, chest-up, dead centre', light: 'flat bright booth flash, slight vignette, warm velvet behind',
        mood: 'four frames, zero dignity' },
      { key: 'booth_selfie', title: 'Booth selfie', venue: 'photo_booth', camera: 'phone', type: 'selfie', glam: 'booth',
        solo: '{who} taking a selfie inside the photo booth with a feather boa and a prop champagne glass',
        group: '{who} piled into the photo booth for a selfie with feather boas and prop sunglasses',
        pose: ['boa over one shoulder, pout to camera, prop glass raised', 'squashed cheek to cheek, someone half out of frame, everyone pulling a different face'],
        lens: 'phone front camera, 24mm equivalent, very close', light: 'phone flash bouncing off the velvet, deep red shadows',
        mood: 'giddy, chaotic, best-friend energy' },
    ],
  },
  {
    key: 'selfies', name: 'Selfies', prompts: [
      { key: 'mirror', title: 'Powder room mirror', camera: 'phone', type: 'selfie', glam: 'midnight',
        setting: 'a marble hotel powder room: veined marble counters, gold taps, a wall of round vanity bulbs, a velvet stool, a crystal dish of hairpins',
        solo: '{who} taking a mirror selfie in the powder room while touching up lipstick',
        group: '{who} crowded into the powder room mirror for a selfie mid-gossip',
        pose: ['phone at chest height, lipstick bullet paused at the lips, eyes on the phone screen', 'one holding the phone, one fixing another’s hair, one perched on the counter'],
        lens: 'phone rear camera in the mirror, 26mm equivalent', light: 'warm vanity bulbs, soft and flattering, a little bulb glare in the mirror',
        mood: 'the real party is in the bathroom' },
      { key: 'dancefloor', title: 'Dance floor', camera: 'phone', type: 'selfie', glam: 'midnight',
        setting: 'a packed art deco ballroom dance floor: gold sunburst panels, a mirrorball, a band on a raised stage, couples spinning past',
        solo: '{who} taking a selfie in the middle of the dance floor',
        group: '{who} grabbing a selfie in the middle of the dance floor',
        pose: ['one arm up mid-dance, flushed and grinning', 'arms round each other’s shoulders, heads tilted together, mid-shout to the song'],
        lens: 'phone front camera, 24mm equivalent', light: 'phone flash on the faces, mirrorball sparkles and gold stage light blurred behind',
        mood: 'sweaty, sparkly, euphoric' },
      { key: 'tower', title: 'Champagne tower', camera: 'flash', type: 'selfie', glam: 'fresh',
        setting: 'beside a towering champagne coupe tower, seven tiers high, on a mirrored table with white roses',
        solo: '{who} taking a selfie in front of the champagne tower, raising a coupe',
        group: '{who} taking a selfie in front of the champagne tower, coupes clinking',
        pose: ['coupe raised to the lens, a knowing half-smile', 'glasses meeting in the centre of the frame, everyone looking at the phone'],
        lens: 'phone front camera, 24mm equivalent', light: 'phone flash plus the golden glow refracting through the tower',
        mood: 'expensive, celebratory, a little smug' },
    ],
  },
  {
    key: 'table', name: 'At the table', prompts: [
      { key: 'table_selfie', title: 'Table selfie', camera: 'phone', type: 'selfie', glam: 'midnight',
        setting: 'a candlelit oxblood velvet banquette: white linen, low white flowers, crystal coupes, gold cutlery, the party blurred behind',
        solo: '{who} taking a selfie at the banquette table',
        group: '{who} leaning in across the banquette table for a selfie',
        pose: ['elbow on the table, chin on hand, coupe in the other hand', 'leaning in from both sides, coupes raised, one blowing out a candle by accident'],
        lens: 'phone front camera, 24mm equivalent', light: 'warm candlelight from below, phone flash as a soft fill',
        mood: 'intimate, gossipy, golden' },
      { key: 'whisper', title: 'The whisper', camera: 'film', type: 'photo', glam: 'midnight',
        setting: 'a candlelit oxblood velvet banquette: white linen, low white flowers, crystal coupes, gold cutlery, the party blurred behind',
        solo: '{who} at the banquette, mid-story',
        group: '{who} at the banquette, one whispering, the others mid-gasp',
        pose: ['chin on hand, one eyebrow raised at someone off camera', 'heads bowed together, a hand over a mouth, someone clutching pearls'],
        lens: '85mm at f/1.8 from across the table, shallow focus', light: 'candlelight key with a soft warm rim from the room behind',
        mood: 'very much gossip, very much glamour' },
    ],
  },
  {
    key: 'midnight', name: 'Midnight', prompts: [
      { key: 'countdown', title: 'The countdown', camera: 'flash', type: 'photo', glam: 'midnight',
        setting: 'the ballroom at the stroke of midnight: gold confetti and silver streamers falling from the ceiling, balloons dropping, the crowd blurred behind',
        solo: '{who} at the stroke of midnight in the falling confetti',
        group: '{who} at the stroke of midnight in the falling confetti',
        pose: ['coupe raised high, head tipped back, mouth open mid-cheer', 'arms round each other, coupes up, one mid-jump'],
        lens: '35mm at f/2.8, waist-up', light: 'flash freezing the confetti mid-air, warm gold ballroom light behind',
        mood: 'pure joy, happy New Year' },
    ],
  },
  {
    key: 'after', name: 'After-party chaos', chaos: true, prompts: [
      { key: 'spray', title: 'Champagne spray', camera: 'flash', type: 'photo', glam: 'messy',
        setting: 'the dance floor after midnight: confetti carpeting the floor, a few stray balloons, the band packing up in the background',
        solo: '{who} spraying a bottle of champagne into the air',
        group: '{who} spraying champagne over each other',
        pose: ['thumb over the bottle neck, foam arcing overhead, laughing with eyes scrunched', 'two bottles going, everyone shrieking and ducking'],
        lens: '24mm at f/4, low angle', light: 'flash freezing every droplet, backlit foam glowing gold',
        mood: 'victory lap, champagne everywhere' },
      { key: 'tabletop', title: 'Dancing on the table', camera: 'disposable', type: 'photo', glam: 'messy',
        setting: 'a sturdy banquette table pushed against the wall, linen askew, empty coupes lined up safely at the edge',
        solo: '{who} dancing on the banquette table',
        group: '{who} dancing on the banquette table together',
        pose: ['heels off, arms up, hips mid-sway, a hand reaching down to a friend', 'holding hands for balance, heels off, mid-twirl'],
        lens: '28mm from below, guests’ raised hands in the foreground', light: 'disposable flash plus warm ballroom light behind',
        mood: 'the night’s legendary moment' },
      { key: 'heels_off', title: '4 AM, heels off', camera: 'disposable', type: 'photo', glam: 'messy',
        setting: 'the near-empty ballroom at 4 AM: chairs stacked, confetti everywhere, a silver tray of late-night chips',
        solo: '{who} sitting on the ballroom floor eating chips off the silver tray',
        group: '{who} sitting on the ballroom floor sharing chips off the silver tray',
        pose: ['legs out, heels kicked off beside, a tux jacket or wrap round the shoulders, grinning mid-bite', 'in a loose circle, heads on shoulders, one feeding another a chip, crying with laughter'],
        lens: '35mm, slightly high angle', light: 'flash with the dim leftover glow of a few chandeliers',
        mood: 'end-of-the-night soft chaos' },
      { key: 'after_selfie', title: 'After-party selfie', camera: 'phone', type: 'selfie', glam: 'messy',
        setting: 'a hotel corridor after the party: patterned carpet, brass wall sconces, a room-service trolley',
        solo: '{who} taking a slightly blurry after-party selfie in the corridor',
        group: '{who} taking a slightly blurry after-party selfie in the corridor',
        pose: ['heels in hand, tongue out, one eye half-closed with laughter', 'someone mid-yawn, someone kissing a friend’s cheek, everyone still in their outfits'],
        lens: 'phone front camera, 24mm equivalent, slight motion blur', light: 'harsh phone flash, warm sconce glow behind',
        mood: 'we’ll regret nothing' },
    ],
  },
  {
    key: 'sunrise', name: 'Sunrise walk home', prompts: [
      { key: 'walk_home', title: 'Walking home', camera: 'dawn', type: 'photo', glam: 'morning',
        setting: 'an empty city street at sunrise: wet pavement, shuttered cafés, a street sweeper in the distance',
        solo: '{who} walking home in last night’s outfit',
        group: '{who} walking home together in last night’s outfits',
        pose: ['heels in hand, a tux jacket over the shoulders, takeaway coffee in the other hand, mid-yawn smile', 'arms linked, heels in hands, one giving another a piggyback'],
        lens: '35mm at f/2.8 from across the street, full length', light: 'low gold sun raking down the street from behind, long shadows',
        mood: 'tired, glowing, worth it' },
      { key: 'cab', title: 'Hailing a cab', camera: 'dawn', type: 'photo', glam: 'morning',
        setting: 'outside the hotel entrance at dawn, the red carpet being rolled up, a yellow cab pulling in',
        solo: '{who} hailing a cab at dawn',
        group: '{who} hailing a cab at dawn',
        pose: ['one arm up, gown trailing, sunglasses on', 'one hailing, the others sitting on the kerb cheering'],
        lens: '50mm, full length', light: 'pale pink sunrise, soft and even, a little haze',
        mood: 'the morning after, in the best way' },
      { key: 'back_seat', title: 'Back of the cab', camera: 'dawn', type: 'photo', glam: 'morning',
        setting: 'the back seat of a cab at sunrise, the city waking up through the window',
        solo: '{who} in the back seat of the cab',
        group: '{who} squashed into the back seat of the cab',
        pose: ['head resting on the window, eyes half-closed, soft smile', 'heads on shoulders, someone asleep, someone filming the sunrise'],
        lens: '28mm from the front passenger seat', light: 'gold sunlight flickering through the window across the faces',
        mood: 'quiet, tender, end of an era' },
      { key: 'bakery', title: 'Breakfast on the kerb', camera: 'dawn', type: 'photo', glam: 'morning',
        setting: 'the kerb outside a neighbourhood bakery at sunrise, paper bags, steam from coffee cups',
        solo: '{who} sitting on the kerb with a croissant',
        group: '{who} sitting on the kerb sharing croissants',
        pose: ['sunglasses on, croissant mid-bite, heels on the pavement beside', 'sharing a paper bag, toasting with coffee cups'],
        lens: '50mm at f/2, eye level', light: 'warm morning sun, soft shadows',
        mood: 'iconic morning after' },
    ],
  },
  {
    key: 'series', name: 'Before and after', series: true, prompts: [
      { key: 'arrive_leave', title: 'Arrived vs left', type: 'photo', slides: [
        { label: 'Arrived', venue: 'arrival', camera: 'flash', glam: 'fresh',
          solo: '{who} arriving at the hotel entrance at night, every hair in place, posing for the photographers',
          group: '{who} arriving at the hotel entrance at night, posing together for the photographers',
          pose: ['standing centre frame on the steps, hand on hip, chin up', 'standing centre frame on the steps, arms round waists'],
          lens: '50mm, full length, camera dead centre at the foot of the steps (keep this framing for slide 2)', light: 'paparazzi flash, warm entrance glow', mood: 'flawless' },
        { label: 'Left', venue: 'arrival', camera: 'dawn', glam: 'morning',
          solo: 'The same spot and the same framing at sunrise: {who} leaving',
          group: 'The same spot and the same framing at sunrise: {who} leaving',
          pose: ['heels in hand, a borrowed tux jacket, glitter everywhere, grinning', 'leaning on each other, heels in hand, glitter everywhere, grinning'],
          lens: '50mm, full length, identical framing to slide 1', light: 'pale sunrise, soft blue-gold', mood: 'wrecked and thriving' },
      ] },
      { key: 'whole_night', title: 'The whole night', type: 'photo', slides: [
        { label: 'Arrival', venue: 'arrival', camera: 'flash', glam: 'fresh',
          solo: '{who} stepping out of the car onto the red carpet', group: '{who} stepping out of the car onto the red carpet together',
          pose: ['glance over the shoulder into the lenses', 'helping each other out, mid-laugh'], lens: '50mm, full length', light: 'paparazzi flash, warm entrance glow', mood: 'here we go' },
        { label: 'The wall', venue: 'step_repeat', camera: 'flash', glam: 'fresh',
          solo: '{who} posing at the step and repeat wall', group: '{who} posing together at the step and repeat wall',
          pose: ['three-quarter turn, hand on hip', 'staggered shoulder to shoulder'], lens: '70mm, full length', light: 'hard flash, crisp shadow behind', mood: 'iconic' },
        { label: 'After-party', camera: 'disposable', chaos: true, glam: 'messy',
          setting: 'the dance floor after midnight, confetti everywhere',
          solo: '{who} in a shower of champagne and confetti', group: '{who} in a shower of champagne and confetti',
          pose: ['arms up, laughing', 'arms round each other, laughing'], lens: '28mm, low angle', light: 'flash freezing the droplets', mood: 'joyful chaos' },
        { label: 'Sunrise', camera: 'dawn', glam: 'morning',
          setting: 'an empty city street at sunrise',
          solo: '{who} walking home, heels in hand', group: '{who} walking home together, heels in hand',
          pose: ['mid-yawn smile', 'arms linked'], lens: '35mm, full length', light: 'low gold sun from behind', mood: 'worth it' },
      ] },
    ],
  },
]

export const MAX_PEOPLE = 5 // Instagram caps a post at 5 collaborators anyway.

const names = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1])
const range = (a, b) => (a === b ? `Image ${a}` : `Images ${a}–${b}`)
const lower = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
const end = (s) => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.')
const cap = (s) => s[0].toUpperCase() + s.slice(1)

// Kate's likeness belongs to her.exe: never a prompt subject.
export const isKate = (name) => /\bkate\b|francis/i.test(name || '')

// Build one prompt from a library entry (or a series slide, or a Reels episode).
// people: [{ name, look, outfit, face: n, body: n }] (person 1 is the guest). Ref counts are what they'll attach.
// Returns { refs: [{ n, who, what }], text }.
export function buildPrompt({ shot, people, camera, venue, chaos }) {
  let n = 0
  const refs = []
  const who = []
  for (const p of people) {
    const parts = []
    if (p.face) { parts.push(`${range(n + 1, n + p.face)} (face)`); for (let i = 0; i < p.face; i++) refs.push({ n: ++n, who: p.name, what: 'Face', src: p.faceSrc?.[i] }) }
    if (p.body) { parts.push(`${range(n + 1, n + p.body)} (body)`); for (let i = 0; i < p.body; i++) refs.push({ n: ++n, who: p.name, what: 'Body', src: p.bodySrc?.[i] }) }
    const outfit = p.outfit ? lower(p.outfit.replace(/[.\s]+$/, '')) : `a black-tie look for ${EVENT.theme}: a floor-length gown with opera gloves or a sharp tux, diamonds or pearls`
    who.push(`• ${p.name}${parts.length ? ` [${parts.join(', ')}]` : ''}: ${p.look ? end(p.look) : 'Looks exactly as in the reference images.'} Wearing ${outfit}.`)
  }
  if (venue) refs.push({ n: ++n, who: 'Venue', what: VENUES[venue].name, venue })

  const solo = people.length === 1
  const pose = Array.isArray(shot.pose) ? shot.pose[solo ? 0 : 1] : shot.pose
  const setting = venue ? `${VENUES[venue].line}. Match the background, colours and perspective of Image ${n}` : shot.setting || (shot.venue ? VENUES[shot.venue].line : null)
  const lines = [
    end(cap((solo ? shot.solo : shot.group).replace('{who}', names(people.map((p) => p.name))))),
    '',
    solo ? 'Who:' : 'Who’s who:',
    ...who,
    '',
    solo
      ? `Keep ${people[0].name} exactly as in the reference images: same face shape, eyes, nose, lips, skin tone, hairline and body. Only ${people[0].name} in focus; anyone else is a blurred, anonymous party guest.`
      : `Exactly ${people.length} people in focus, every face clearly visible. Keep each face exactly as in that person’s own reference images. Never blend, average or swap faces. Background guests blurred and anonymous.`,
    pose ? `Pose and expression: ${end(pose)}` : null,
    shot.glam ? `Hair and makeup: ${end(GLAM[shot.glam] || shot.glam)}` : null,
    setting ? `Setting: ${end(setting)}` : null,
    shot.wardrobe ? `Wardrobe: ${end(shot.wardrobe)}` : `Wardrobe: black tie, ${EVENT.theme} (a 1950s awards night). Fabric should move and catch the light: satin sheen, velvet depth, beading that sparkles.`,
    `Camera: ${CAMERA[camera].text}${shot.lens ? `; ${shot.lens}` : ''}.`,
    shot.light ? `Lighting: ${end(shot.light)}` : null,
    shot.mood ? `Mood: ${end(shot.mood)}` : null,
    chaos ? CHAOS : null,
    REALISM,
  ].filter((l) => l !== null)
  return { refs, text: lines.join('\n') }
}

// ─────────────────────────────────────────────────────────────
// Make it a Reels series: a story arc that ends at After Hours.
// Each episode = posting date, hook (first 2 seconds on screen), beats (the clips), and a key-frame prompt.
// The twist can star a co-star, but ONLY someone you've both said yes to in Find friends (the Builder
// offers consented crew only there: no "someone else", never Kate). Friendly rivalry only: nobody is
// cast as a villain, and you both agree before it posts.
// ─────────────────────────────────────────────────────────────
const OFF_DUTY = 'Off-duty, everyday clothes (it’s before the party): a silk shirt, tailored trousers, a cashmere jumper or a robe, no gown yet.'
export const REELS = [
  { key: 'invite', ep: 1, title: 'The invitation', date: 'Fri 19 Dec', camera: 'film', wardrobe: OFF_DUTY,
    glam: 'off-duty glam: hair in a silk scarf, bare dewy skin, a slick of balm',
    hook: '“Something just came under my door…”', beats: ['Black envelope on the doormat', 'The oxblood AH wax seal cracks', 'Slow read, jaw drops', 'On-screen text: “I need a dress. Now.”'],
    setting: 'a sunlit apartment hallway: parquet floor, a black envelope with an oxblood wax seal stamped AH on the doormat',
    solo: '{who} kneeling in the hallway, opening a black envelope sealed with oxblood wax, the gold-edged invitation card half out',
    group: '{who} crowded round a black envelope with an oxblood wax seal, the gold-edged invitation card half out',
    pose: ['hand over the mouth, eyes wide, card held up to the light', 'one reading it aloud, the others screaming silently'],
    lens: '50mm at f/2, close on the hands and face', light: 'morning window light, soft and warm', mood: 'disbelief turning to glee' },
  { key: 'hunt', ep: 2, title: 'The dress hunt', date: 'Sun 21 Dec', camera: 'film',
    wardrobe: 'Day clothes with a gown held up against the body (or a tux jacket being tried on): satin, velvet and beading on the rails',
    glam: 'daytime glam: a glossy blow-dry, soft brown liner, a nude lip',
    hook: '“Black tie. Golden Age. Ten days. Let’s go.”', beats: ['Flicking fast through rails of gowns', 'Three try-ons, three faces', 'The one comes off the rail', 'Mirror moment, freeze'],
    setting: 'a vintage couture boutique: gilt mirrors, rails of satin and velvet gowns, a velvet chaise, unlabelled garment bags',
    solo: '{who} in the boutique, holding a gown up against the body in the gilt mirror',
    group: '{who} in the boutique, holding gowns up against each other, debating',
    pose: ['three-quarter to the mirror, one eyebrow raised, testing the fit', 'one twirling, one with a hand on the chin, one already in love'],
    lens: '35mm at f/2.8, shot through the mirror', light: 'soft boutique lamps, warm and flattering', mood: 'the thrill of the hunt' },
  { key: 'fitting', ep: 3, title: 'The fitting', date: 'Tue 23 Dec', camera: 'film',
    wardrobe: 'The gown (or tux) half-finished: pinned hem, tacking stitches showing, no jewellery yet',
    glam: 'hair pinned up roughly, light makeup',
    hook: '“Hold still, she said. Easy for her to say.”', beats: ['Up on the fitting box', 'Pins, chalk, the hem', 'Gloves and jewellery tried on', 'Almost-reveal: face turned away'],
    setting: 'a tailor’s atelier: a round fitting box, a three-way mirror, tape measures, pin cushions, bolts of silk',
    solo: '{who} standing on the fitting box in the half-finished outfit while a tailor pins the hem, face just turned from camera',
    group: '{who} taking turns on the fitting box, one being pinned while the others sip tea and judge',
    pose: ['arms held out, looking down at the hem, a tiny smile', 'one on the box, the others on the chaise holding up mock scorecards'],
    lens: '35mm at f/4, three-way mirror reflections', light: 'clean overhead atelier light', mood: 'anticipation' },
  { key: 'twist', ep: 4, title: 'The twist', date: 'Fri 26 Dec', camera: 'disposable', twist: true, wardrobe: OFF_DUTY,
    glam: 'hair in a messy bun, mascara only',
    hook: '“Five days before the party and…”', beats: ['Pick your twist', 'The panic', 'The phone call', 'End on a cliffhanger'],
    variants: [
      { key: 'lost', label: 'Dress got lost',
        solo: '{who} at a hotel concierge desk staring into an empty garment bag, phone to the ear', group: '{who} at a hotel concierge desk staring into an empty garment bag together',
        setting: 'a hotel lobby concierge desk, a brass bell, an empty garment bag on the counter', pose: ['hand on the forehead, mouth open', 'one holding the empty bag up, the others aghast'] },
      { key: 'zip', label: 'Wardrobe malfunction', wardrobe: 'The gown on, zip stuck halfway up the back (nothing revealing)',
        solo: '{who} in front of a full-length mirror, twisting to see a zip stuck halfway', group: '{who} gathered round a stuck zip, one pulling, everyone giggling',
        setting: 'a bedroom with a full-length mirror, an open garment bag on the bed', pose: ['twisted round, reaching behind, exasperated laugh', 'one tugging the zip, the others in hysterics'] },
      { key: 'car', label: 'Car fell through', wardrobe: 'A long coat thrown over the outfit',
        solo: '{who} on the pavement staring at a phone that clearly says the driver cancelled', group: '{who} on the pavement staring at one phone, the car clearly not coming',
        setting: 'a city pavement at dusk, streetlights flickering on', pose: ['phone held out, face of pure betrayal', 'heads together over one phone, one dramatically fainting into another’s arms'] },
      { key: 'rival', label: 'Same dress as a friend', costar: true,
        group: '{who} face to face in an atelier, each holding up the identical gown, eyebrows raised, trying not to laugh',
        setting: 'a couture atelier, one gown design, two hangers', pose: [null, 'a frenemy stare-down that cracks into laughter, both clearly in on the joke'] },
    ],
    lens: '28mm, close and handheld', light: 'ordinary practical light, no glamour yet', mood: 'drama (the fun kind)' },
  { key: 'save', ep: 5, title: 'Plan B', date: 'Sun 28 Dec', camera: 'film', wardrobe: OFF_DUTY,
    glam: 'hair half up, fresh skin, a pop of red lip',
    hook: '“Okay. New plan.”', beats: ['The fix arrives: a new gown, a seamstress, a friend’s car', 'Montage of the save', 'First full look, face still hidden'],
    setting: 'a friend’s apartment, a new garment bag on the bed being unzipped',
    solo: '{who} unzipping a new garment bag, the gown’s beading catching the light',
    group: '{who} unzipping a new garment bag together, everyone leaning in',
    pose: ['a slow unzip, eyes widening', 'heads crowded over the bag, one already happy-crying'],
    lens: '50mm at f/2, close', light: 'warm lamp light with a glint off the beading', mood: 'relief and rising excitement' },
  { key: 'ready', ep: 6, title: 'Getting ready', date: 'Tue 30 Dec', camera: 'film', glam: 'fresh',
    wardrobe: 'A silk robe over the underpinnings, the gown or tux hanging on the wardrobe door behind',
    hook: '“Two hours to transform.”', beats: ['Rollers in', 'Lashes, liner, lip', 'Diamonds on', 'The full look in the mirror'],
    setting: 'a hotel suite: a vanity with round bulbs, rollers and brushes, champagne on ice, the gown hanging on the wardrobe door',
    solo: '{who} at the vanity mirror, rollers in, applying red lipstick, the gown hanging behind',
    group: '{who} getting ready together in the suite, sharing a vanity, champagne on ice',
    pose: ['lipstick mid-swipe, eyes on the mirror', 'one doing another’s lashes, one zipping a dress, one toasting the mirror'],
    lens: '35mm at f/2, over the shoulder into the mirror', light: 'warm vanity bulbs, golden', mood: 'the calm before the storm' },
  { key: 'arrival', ep: 7, title: 'The arrival', date: '31 Dec, 9–11:59 PM ET', camera: 'flash', venue: 'arrival', glam: 'fresh',
    hook: '“She made it.”', beats: ['Car door opens', 'Flashbulbs', 'The walk to the wall', 'Look back over the shoulder'],
    solo: '{who} stepping out of a black vintage sedan onto the red carpet, flashes going off',
    group: '{who} stepping out of a black vintage sedan onto the red carpet together, flashes going off',
    pose: ['one foot on the kerb, gown gathered, a glance into the lenses', 'helping each other out, all mid-laugh'],
    lens: '50mm at f/2.8 from the press line', light: 'staccato paparazzi flashes, warm entrance glow', mood: 'triumph' },
  { key: 'party', ep: 8, title: 'The party', date: '1 Jan, after midnight ET', camera: 'flash', chaos: true, glam: 'messy',
    hook: '“Happy New Year from After Hours.”', beats: ['Confetti at midnight', 'Dance floor', 'Champagne spray', 'Table-top finale'],
    setting: 'the art deco ballroom at midnight, gold confetti falling, the champagne tower glowing',
    solo: '{who} at midnight in the falling confetti, coupe raised, mid-cheer',
    group: '{who} at midnight in the falling confetti, coupes raised, hugging and cheering',
    pose: ['head tipped back, mouth open mid-cheer', 'arms round each other, one mid-jump'],
    lens: '35mm at f/2.8', light: 'flash freezing the confetti, gold ballroom light', mood: 'pure joy' },
  { key: 'home', ep: 9, title: 'Sunrise walk home', date: 'New Year’s Day', camera: 'dawn', glam: 'morning',
    hook: '“Worth it.”', beats: ['Heels off', 'Empty streets', 'Coffee and a croissant', 'One last look back at the hotel'],
    setting: 'an empty city street at sunrise, the hotel behind in the distance',
    solo: '{who} walking home at sunrise in last night’s outfit, heels in one hand, coffee in the other',
    group: '{who} walking home together at sunrise in last night’s outfits, heels in hand, arms linked',
    pose: ['mid-yawn smile, looking back over the shoulder', 'one giving another a piggyback'],
    lens: '35mm, full length', light: 'low gold sun from behind', mood: 'tired, glowing, already planning the next one' },
]
