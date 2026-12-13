// Launch settings. Keep the preview state until a real product URL is supplied.
export const links = {
  pack: import.meta.env.VITE_PACK_CHECKOUT,
  course: import.meta.env.VITE_COURSE_CHECKOUT,
  setup: import.meta.env.VITE_SETUP_LESSON,
  lesson: import.meta.env.VITE_PRETTYGENS_RECORDING,
}
export const products = [
  {
    id: 'pack',
    kind: 'Scene pack',
    title: 'camera.exe / Out the Door',
    image: 'mirror',
    price: '$19',
    action: 'Install',
    copy: 'Six scenes from Kate’s night out, from the lift mirror to the ride home. Each one comes with a photo prompt, a matching motion prompt, example outputs and notes on swapping in your own character.',
    detail: 'The six scenes',
    list: [
      'The lift mirror',
      'Down in the lobby',
      'At the kerb',
      'In the back seat',
      'Outside the restaurant',
      'The ride home',
    ],
  },
  {
    id: 'course',
    kind: 'Course',
    title: 'Create Your AI Influencer with PrettyGens',
    image: 'city',
    price: '$88',
    action: 'Enrol',
    copy: 'Get PrettyGens for Windows, ready to install through Claude Desktop. Build your own character with the training, Out the Door prompts and reference workbook. Generation costs are separate. Already bought the pack? Your $19 counts towards the $88.',
    detail: 'Inside the course',
    list: [
      'Who is she on a boring Tuesday?',
      'Would you recognise her in profile?',
      'Give her somewhere to go.',
      'Make her move.',
      'Come back tomorrow.',
    ],
  },
  {
    id: 'setup',
    kind: 'Setup',
    title: 'Getting PrettyGens running',
    image: 'alpine',
    price: 'Free',
    action: 'Start here',
    copy: 'A short public lesson on setting up the app Kate is made in, with the account costs spelled out before you sign up for anything.',
    detail: 'What to have ready',
    list: [
      'A clear, front-facing photo of your original character.',
      'A side view and a three-quarter view in similar light.',
      'A full-length reference for her proportions.',
      'A short note on what to keep the same in each shot.',
    ],
  },
]
export const workshop = [
  {
    title: 'skills.exe / Continuity Check',
    copy: 'An AI skill that reads your scene brief against your character notes and flags the earring that changed sides before you spend a generation on it.',
    icon: 'scan',
  },
  {
    title: 'autopilot.exe / Behind Kate’s Account',
    copy: 'A workshop on one automation I actually use on Kate’s account every day, including the step where a real person still checks the output.',
    icon: 'layers',
  },
]
export const nav = [
  ['files', 'The files'],
  ['breakdown', 'Free breakdown'],
  ['kate', 'Meet Kate'],
  ['notes', 'Patch notes'],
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
