// Encrypts the paid prompt text so it can live in this public repo as ciphertext.
//   UNPOSED_DATA_KEY=<base64 32 bytes> node scripts/encrypt-unposed.mjs path/to/prompts.json [unposed|boss]
// Writes api/_data/<pack>.enc.js (default pack: unposed). The readable prompts.json stays on your computer, never in git.
// Make a key once with:  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
import { createCipheriv, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const key = Buffer.from(process.env.UNPOSED_DATA_KEY || '', 'base64')
if (key.length !== 32) throw new Error('Set UNPOSED_DATA_KEY to 32 random bytes, base64.')
const src = process.argv[2]
const pack = process.argv[3] || 'unposed'
if (!/^[a-z]+$/.test(pack)) throw new Error('Pack name must be letters only.')
if (!src) throw new Error('Usage: node scripts/encrypt-unposed.mjs prompts.json [unposed|boss]')
const items = JSON.parse(readFileSync(src, 'utf8'))
if (!Array.isArray(items) || !items.every((i) => i.n && i.title && i.prompt)) throw new Error('Each item needs n, title, prompt.')

const iv = randomBytes(12)
const c = createCipheriv('aes-256-gcm', key, iv)
const ct = Buffer.concat([c.update(JSON.stringify(items), 'utf8'), c.final()])
const blob = Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64')
writeFileSync(new URL(`../api/_data/${pack}.enc.js`, import.meta.url), `// AES-256-GCM ciphertext of the ${pack} prompts. Useless without UNPOSED_DATA_KEY. Regenerate with scripts/encrypt-unposed.mjs\nexport default '${blob}'\n`)
console.log(`Encrypted ${items.length} prompts (${blob.length} chars).`)
