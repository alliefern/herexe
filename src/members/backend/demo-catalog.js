// Preview-mode catalogue. Lesson bodies here are placeholders on purpose:
// real course content lives in Supabase (see /content + scripts/sync-content.mjs)
// so paid material never ships in the public JavaScript bundle.

const day = 864e5
const daysFromNow = (d) => new Date(Date.now() + d * day).toISOString()

export const products = [
  {
    id: 'pack',
    file_no: 1,
    kind: 'Scene pack',
    title: 'camera.exe / Out the Door',
    tagline: 'Six scenes from Kate’s night out.',
    description:
      'From the lift mirror to the ride home. Each scene comes with a photo prompt, a matching motion prompt, example outputs and notes on swapping in your own character.',
    price_cents: 1900,
    cover: '/mirror.webp',
    accent: 'hot',
    status: 'live',
    includes: [],
    sort: 1,
    created_at: daysFromNow(-40),
  },
  {
    id: 'course',
    file_no: 2,
    kind: 'Course',
    title: 'Create Your AI Influencer with PrettyGens',
    tagline: 'Build an original character, then shoot her.',
    description:
      'Build an original character, then shoot a connected set of photos and a short video of her. Out the Door and the reference workbook come with it.',
    price_cents: 8800,
    cover: '/city.webp',
    accent: 'lime',
    status: 'live',
    includes: ['pack'],
    upgrade_from: 'pack',
    upgrade_coupon: 'demo',
    sort: 2,
    created_at: daysFromNow(-6),
  },
  // Coming soon: the same two drops the shop lists under "In the workshop".
  // No release_at until there is a real date, so nothing counts down.
  {
    id: 'continuity',
    file_no: 3,
    kind: 'Skill',
    title: 'skills.exe / Continuity Check',
    tagline: 'Catches the earring that changed sides.',
    description:
      'An AI skill that reads your scene brief against your character notes and flags the earring that changed sides before you spend a generation on it.',
    price_cents: null,
    cover: '/market.webp',
    accent: 'pink',
    status: 'soon',
    release_at: null,
    includes: [],
    sort: 3,
  },
  {
    id: 'autopilot',
    file_no: 4,
    kind: 'Workshop',
    title: 'autopilot.exe / Behind Kate’s Account',
    tagline: 'One automation, with a human still checking it.',
    description:
      'A workshop on one automation used on Kate’s account every day, including the step where a real person still checks the output.',
    price_cents: null,
    cover: '/powder.webp',
    accent: 'hot',
    status: 'soon',
    release_at: null,
    includes: [],
    sort: 4,
  },
]

export const modules = [
  { id: 'pack-m1', product_id: 'pack', title: 'The scenes', sort: 1 },
  { id: 'course-m1', product_id: 'course', title: 'Build her', sort: 1 },
  { id: 'course-m2', product_id: 'course', title: 'Shoot her', sort: 2 },
]

const L = (id, product_id, module_id, title, summary, duration_min, sort, is_preview = false) => ({
  id, product_id, module_id, title, summary, duration_min, sort, is_preview,
})

export const lessons = [
  L('pack-1', 'pack', 'pack-m1', 'The lift mirror', 'The opener. Mirror selfie, outfit check, first impression.', 6, 1, true),
  L('pack-2', 'pack', 'pack-m1', 'Down in the lobby', 'Movement, marble and the walk-out shot.', 5, 2),
  L('pack-3', 'pack', 'pack-m1', 'At the kerb', 'Street light, waiting, phone in hand.', 5, 3),
  L('pack-4', 'pack', 'pack-m1', 'In the back seat', 'Tight interior framing that still reads as her.', 6, 4),
  L('pack-5', 'pack', 'pack-m1', 'Outside the restaurant', 'The hero shot of the night.', 7, 5),
  L('pack-6', 'pack', 'pack-m1', 'The ride home', 'Soft, tired, real. The closer.', 6, 6),

  L('course-1', 'course', 'course-m1', 'Who is she on a boring Tuesday?', 'Character before camera. Give her a life worth photographing.', 12, 1, true),
  L('course-2', 'course', 'course-m1', 'Would you recognise her in profile?', 'Locking her face so she survives every angle.', 14, 2),
  L('course-3', 'course', 'course-m2', 'Give her somewhere to go.', 'Building a connected set instead of random pretty pictures.', 16, 3),
  L('course-4', 'course', 'course-m2', 'Make her move.', 'Turning stills into a short video without losing her.', 15, 4),
  L('course-5', 'course', 'course-m2', 'Come back tomorrow.', 'Consistency: the same girl, next week, next month.', 10, 5),


]

export function placeholderContent(lesson) {
  return {
    lesson_id: lesson.id,
    video_url: null,
    downloads: [{ label: 'Lesson worksheet (PDF)', url: '#' }],
    body_md: `${lesson.summary}

> **Preview mode.** This is placeholder text. The real lesson loads from your Supabase \`lesson_content\` table, and only for members who own this file.

### Try it

Copy the prompt below, paste it into PrettyGens and swap the bracketed bits for your own character.

\`\`\`prompt
[your character], candid phone photo, ${lesson.title.toLowerCase().replace(/[?.]/g, '')}, natural light, slight motion blur, shot on iPhone, unretouched skin texture
\`\`\`

### Before you move on

- Generate at least four variations.
- Pick one and save it to your character folder.
- Mark this lesson complete. Future you will thank you.`,
  }
}
