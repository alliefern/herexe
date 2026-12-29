// Optional: set this to show a link to the full recording inside the free breakdown.
export const links = {
  lesson: import.meta.env.VITE_PRETTYGENS_RECORDING,
}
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
  ['breakdown', 'Free breakdown'],
  ['kate', 'Meet Kate'],
]
export const prompt =
  'Use my character reference to make a vertical 4:5 phone selfie on a snowy path at dusk. Keep her facial proportions, freckles, hair colour and hairline consistent with the reference. She’s wearing a cream ribbed beanie and an oversized white puffer zipped to her chin. Her eyes are squeezed shut and she’s scrunching her nose as she smiles. One sleeve reaches towards the lower left of the frame. Leave a little space above her hat. Put a snow-covered chalet over her shoulder, its windows glowing amber against the blue snow. Keep the skin texture and a few stray hairs. No text, no filters.'
export const steps = [
  {
    image: 'chalet',
    title: 'Start close.',
    body: 'Open with a selfie. Kate’s got her eyes shut and her nose scrunched up. The lights behind her tell you it’s a ski trip before you’ve seen a single slope.',
  },
  {
    image: 'slopes',
    title: 'Keep the angle.',
    body: 'Keep the phone at arm’s length and switch the white puffer for black knitwear. Line up Kate’s eyes with the first shot and let the goggles give away the change of scene.',
  },
  {
    image: 'powder',
    title: 'Pull right back.',
    body: 'Cut to a full-length shot. Give the spray of snow the top half of the frame, then check her face and the dark pieces of hair either side of it against your first reference.',
  },
  {
    image: 'alpine',
    title: 'End at sunset.',
    body: 'The last frame picks up the pink in the sky. For this edit, put the four stills on a 4:5 timeline for a little over two seconds each. Cut straight between them so the change in distance does the work.',
  },
]
