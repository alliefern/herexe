// The prompt packs you can open today, each on its own page. Photos are public/home/<id>-1..4.webp.
// Keep counts and prices in step with api/_lib/unposed.js (PRODUCTS).
export const packs = [
  {
    id: 'unposed',
    title: 'UNPOSED',
    href: '/unposed',
    count: 59,
    price: '$10',
    action: 'Get the pack',
    copy: 'Candid shots that look like someone caught her mid-moment. Nobody did. She’s code.',
    alt: 'Kate eating spaghetti in a doorway',
  },
  {
    id: 'boss',
    title: 'SHE’S THE BOSS',
    href: '/boss',
    count: 60,
    price: '$10',
    action: 'Get the pack',
    copy: 'Corporate fashion for a woman who has never once answered an email.',
    alt: 'Kate in a cobalt suit on a pink phone, surrounded by hands holding coffee and paperwork',
  },
  {
    id: 'frostbite',
    title: 'FROSTBITE',
    href: '/frostbite',
    count: 36,
    price: 'Free',
    action: 'Get it free',
    copy: 'Ice blue everything. Costs you an email address and absolutely no dignity.',
    alt: 'Kate in an ice-blue faux fur set in the snow',
  },
]
export const extras = [
  {
    id: 'gwd',
    kind: 'Members only · Girls Who Design',
    title: 'BARBIE: IRL + HEY GHOUL HEYYYY',
    copy: 'Two packs that live inside my community. HEY GHOUL HEYYYY opens with a free membership, BARBIE: IRL is for premium.',
    price: 'Free or $37/mo',
    action: 'Join GWD',
    href: 'https://www.skool.com/gwd/about',
  },
  {
    id: 'kit',
    kind: 'Done for you',
    title: 'AI Character Starter Kit',
    copy: 'I build your character for you: face sheet, body sheet, character bible and 10 prompts written for her. UNPOSED and SHE’S THE BOSS come with it.',
    price: '$97',
    action: 'See the kit',
    href: '/kit',
  },
]
export const instagram = 'https://www.instagram.com/katefrancisai/'
export const nav = [
  ['packs', 'Prompt packs'],
  ['reels', 'Kate’s reels'],
  ['breakdown', 'Behind the scenes'],
  ['kate', 'Meet Kate'],
]
