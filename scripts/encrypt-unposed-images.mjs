// Encrypts a pack's photos so they can live in this public repo as ciphertext (members-only photos).
//   UNPOSED_DATA_KEY=<base64 32 bytes> node scripts/encrypt-unposed-images.mjs path/to/photos-folder <pack>
// Photos are read in filename order (01.jpg, 02.jpg, ...) and become photo number 1, 2, 3...
// Writes api/_data/<pack>.img.js. Served only by api/unposed-img.js, after the same access check as the prompts.
// The readable photos stay on your computer, never in git. Never put members-only photos in public/.
import { createCipheriv, randomBytes } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const key = Buffer.from(process.env.UNPOSED_DATA_KEY || '', 'base64')
if (key.length !== 32) throw new Error('Set UNPOSED_DATA_KEY to 32 random bytes, base64.')
const dir = process.argv[2]
const pack = process.argv[3]
if (!dir || !pack || !/^[a-z]+$/.test(pack)) throw new Error('Usage: node scripts/encrypt-unposed-images.mjs photos-folder packname (letters only)')
const files = readdirSync(dir).filter((f) => /\.(jpe?g|webp|png)$/i.test(f)).sort()
if (!files.length) throw new Error('No photos found.')

const blobs = files.map((f) => {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key, iv)
  const ct = Buffer.concat([c.update(readFileSync(join(dir, f))), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64')
})
const body = `// AES-256-GCM ciphertext of the ${pack} photos (${blobs.length}). Useless without UNPOSED_DATA_KEY. Regenerate with scripts/encrypt-unposed-images.mjs\nexport default [\n${blobs.map((b) => `  '${b}',`).join('\n')}\n]\n`
writeFileSync(new URL(`../api/_data/${pack}.img.js`, import.meta.url), body)
console.log(`Encrypted ${blobs.length} photos (${Math.round(body.length / 1024)} KB).`)
