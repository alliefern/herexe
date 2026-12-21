// Encrypts the Girls Who Design lessons (text + cover + downloadable files) so they can live in this public repo as ciphertext.
//   UNPOSED_DATA_KEY=<base64 32 bytes> node scripts/encrypt-lessons.mjs path/to/lessons.json
// lessons.json is an array of lessons. Each lesson has an id, title, tagline, intro, sections, and `files`: { cover: 'cover.jpg', skill: 'thing.zip' }
// (paths relative to lessons.json). Writes api/_data/gwdlessons.enc.js. Served only by api/unposed-lesson.js, premium door only.
// The readable lessons and files stay on your computer, never in git.
import { createCipheriv, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const key = Buffer.from(process.env.UNPOSED_DATA_KEY || '', 'base64')
if (key.length !== 32) throw new Error('Set UNPOSED_DATA_KEY to 32 random bytes, base64.')
const src = process.argv[2]
if (!src) throw new Error('Usage: node scripts/encrypt-lessons.mjs lessons.json')
const lessons = JSON.parse(readFileSync(src, 'utf8'))
if (!Array.isArray(lessons) || !lessons.every((l) => /^[a-z0-9-]+$/.test(l.id || '') && l.title && Array.isArray(l.sections))) throw new Error('Each lesson needs an id (a-z, 0-9, dashes), a title and sections.')

const seal = (buf) => {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key, iv)
  const ct = Buffer.concat([c.update(buf), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64')
}
const files = {}
const clean = lessons.map(({ files: f = {}, ...rest }) => {
  files[rest.id] = Object.fromEntries(Object.entries(f).map(([name, p]) => [name, { name: p.split('/').pop(), data: seal(readFileSync(join(dirname(src), p))) }]))
  return rest
})
const body = `// AES-256-GCM ciphertext of the GWD lessons and their files. Useless without UNPOSED_DATA_KEY. Regenerate with scripts/encrypt-lessons.mjs\nexport default '${seal(Buffer.from(JSON.stringify(clean), 'utf8'))}'\nexport const FILES = ${JSON.stringify(files)}\n`
writeFileSync(new URL('../api/_data/gwdlessons.enc.js', import.meta.url), body)
console.log(`Encrypted ${lessons.length} lesson(s) (${Math.round(body.length / 1024)} KB).`)
