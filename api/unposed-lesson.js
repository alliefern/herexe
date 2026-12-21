// The Girls Who Design courses. Every call needs a signed-in member whose password door matches the course's tier
// (a premium member opens free AND premium courses; a free member only free ones).
//   GET ?course=ID                 — the outline: course title, blurb, modules and the title of every lesson (no lesson text).
//   GET ?course=ID&lesson=LESSONID — one lesson's content, plus where previous/next lead.
//   GET ?course=ID&file=KEY        — a file: the cover image ('cover') or a lesson download.
// Everything is sealed in the repo and only decrypted here. Lessons load one at a time, so a 50-lesson course stays light.
import { json, ready, sessionEmail, gwdTiers, course, courseFile, courseTier, lessonCount } from './_lib/unposed.js'

const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', zip: 'application/zip', pdf: 'application/pdf' }
const slug = /^[a-z0-9-]+$/

export async function GET(request) {
  if (!ready()) return json({ error: 'not_ready' }, 503)
  const email = sessionEmail(request)
  if (!email) return json({ error: 'signed_out' }, 401)
  const q = new URL(request.url).searchParams
  const id = q.get('course') || ''
  if (!slug.test(id)) return json({ error: 'Not found.' }, 404)
  const tier = courseTier(id)
  if (!tier) return json({ error: 'Not found.' }, 404)
  if (!gwdTiers(request, email)[tier]) return json({ error: 'locked' }, 403)
  let c
  try {
    c = course(id)
  } catch {
    return json({ error: 'Not found.' }, 404)
  }
  if (!c) return json({ error: 'Not found.' }, 404)

  const fileKey = q.get('file')
  if (fileKey) {
    let f = null
    try {
      f = slug.test(fileKey) ? courseFile(id, fileKey) : null
    } catch {
      f = null
    }
    if (!f) return json({ error: 'Not found.' }, 404)
    const ext = f.name.split('.').pop().toLowerCase()
    const isImage = (TYPES[ext] || '').startsWith('image/')
    return new Response(f.buf, {
      status: 200,
      headers: {
        'content-type': TYPES[ext] || 'application/octet-stream',
        'content-disposition': isImage ? 'inline' : `attachment; filename="${f.name.replace(/[^A-Za-z0-9._-]/g, '_')}"`,
        'cache-control': 'private, max-age=300',
        vary: 'Cookie',
        'x-content-type-options': 'nosniff',
        'x-robots-tag': 'noindex',
      },
    })
  }

  const flat = c.modules.flatMap((m) => m.lessons.map((l) => ({ l, module: m.title || '' })))
  const lessonId = q.get('lesson')
  if (!lessonId) {
    return json({
      course: {
        id: c.id,
        tier: c.tier,
        title: c.title,
        blurb: c.blurb || '',
        lessons: lessonCount(c),
        cover: c.hasCover ? `/api/unposed-lesson?course=${c.id}&file=cover` : null,
        modules: c.modules.map((m) => ({ title: m.title || '', lessons: m.lessons.map((l) => ({ id: l.id, title: l.title })) })),
      },
    })
  }
  const i = flat.findIndex((x) => x.l.id === lessonId)
  if (i < 0) return json({ error: 'Not found.' }, 404)
  const { l, module } = flat[i]
  const brief = (x) => (x ? { id: x.l.id, title: x.l.title } : null)
  return json({
    lesson: {
      id: l.id,
      title: l.title,
      intro: l.intro || '',
      sections: l.sections || [],
      module,
      number: i + 1,
      of: flat.length,
      downloads: (l.downloads || []).map((d) => ({ label: d.label, url: `/api/unposed-lesson?course=${c.id}&file=${d.key}` })),
    },
    prev: brief(flat[i - 1]),
    next: brief(flat[i + 1]),
  })
}
