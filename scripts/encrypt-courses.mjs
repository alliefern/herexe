// Encrypts the Girls Who Design courses so they can live in this public repo as ciphertext.
//   UNPOSED_DATA_KEY=<base64 32 bytes> node scripts/encrypt-courses.mjs course-a/course.json course-b/course.json ...
// Pass EVERY course each time: the output file is rebuilt from the list you give it.
// Each course.json:
//   { "id": "my-course", "tier": "free" | "premium", "title": "...", "blurb": "...", "cover": "cover.jpg",
//     "modules": [ { "title": "Week 1", "lessons": [ { "id": "welcome", "title": "...", "intro": "...",
//         "sections": [ { "h": "...", "steps": [..] | "commands": [[cmd, text]..] | "text": "..." } ],
//         "downloads": [ { "label": "Download the skill (.zip)", "file": "thing.zip" } ] } ] } ] }
// File paths are relative to that course.json. A module with an empty title shows no module heading.
// Backticks in any text become code chips. Lesson ids are unique inside a course (a-z, 0-9, dashes).
// Writes api/_data/gwdcourses.enc.js. Served only by api/unposed-lesson.js, behind the matching password door.
// The readable course files stay on your computer, never in git.
import { createCipheriv, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, basename } from 'node:path'

const key = Buffer.from(process.env.UNPOSED_DATA_KEY || '', 'base64')
if (key.length !== 32) throw new Error('Set UNPOSED_DATA_KEY to 32 random bytes, base64.')
const srcs = process.argv.slice(2)
if (!srcs.length) throw new Error('Usage: node scripts/encrypt-courses.mjs course.json [course2.json ...]')
const seal = (buf) => {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key, iv)
  const ct = Buffer.concat([c.update(buf), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64')
}
const slug = /^[a-z0-9-]+$/
const files = {}
const out = []
for (const src of srcs) {
  const course = JSON.parse(readFileSync(src, 'utf8'))
  const dir = dirname(src)
  if (!slug.test(course.id || '') || !['free', 'premium'].includes(course.tier) || !course.title || !Array.isArray(course.modules)) throw new Error(`${src}: needs id, tier (free|premium), title and modules.`)
  if (out.some((c) => c.id === course.id)) throw new Error(`Duplicate course id ${course.id}`)
  files[course.id] = {}
  const add = (k, p) => {
    files[course.id][k] = { name: basename(p), data: seal(readFileSync(join(dir, p))) }
  }
  if (course.cover) add('cover', course.cover)
  const seen = new Set()
  let n = 0
  for (const m of course.modules) {
    if (!Array.isArray(m.lessons)) throw new Error(`${src}: every module needs lessons.`)
    for (const l of m.lessons) {
      if (!slug.test(l.id || '') || !l.title) throw new Error(`${src}: every lesson needs an id (a-z, 0-9, dashes) and a title.`)
      if (seen.has(l.id)) throw new Error(`${src}: duplicate lesson id ${l.id}`)
      seen.add(l.id)
      n++
      l.downloads = (l.downloads || []).map((d, i) => {
        const k = `${l.id}-${i + 1}`
        add(k, d.file)
        return { label: d.label || 'Download', key: k }
      })
    }
  }
  const { cover, ...rest } = course
  out.push({ tier: course.tier, id: course.id, blob: seal(Buffer.from(JSON.stringify({ ...rest, hasCover: Boolean(cover) }), 'utf8')) })
  console.log(`${course.id} (${course.tier}): ${n} lesson(s)`)
}
const body = `// AES-256-GCM ciphertext of the GWD courses and their files. Useless without UNPOSED_DATA_KEY. Regenerate with scripts/encrypt-courses.mjs\n// tier and id are readable on purpose: they decide which door a course sits behind. Everything else is sealed.\nexport default ${JSON.stringify(out)}\nexport const FILES = ${JSON.stringify(files)}\n`
writeFileSync(new URL('../api/_data/gwdcourses.enc.js', import.meta.url), body)
console.log(`Wrote ${Math.round(body.length / 1024)} KB.`)
