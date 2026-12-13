// Push content/catalog.json + content/lessons/**.md to Supabase. Idempotent.
import { createClient } from '@supabase/supabase-js'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.')
  process.exit(1)
}
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const root = new URL('../content/', import.meta.url).pathname
const must = ({ error }, what) => {
  if (error) throw new Error(what + ': ' + error.message)
}

function frontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) return { meta: {}, body: src }
  const meta = {}
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':')
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return { meta, body: m[2].trim() }
}

const { products } = JSON.parse(await readFile(join(root, 'catalog.json'), 'utf8'))

// products first (upgrade_from references another product, so two passes)
must(await db.from('products').upsert(products.map(({ modules, upgrade_from, ...p }) => p)), 'products')
must(await db.from('products').upsert(products.map(({ modules, ...p }) => p)), 'products (upgrade links)')

for (const p of products) {
  if (p.modules?.length) must(await db.from('modules').upsert(p.modules.map((m) => ({ ...m, product_id: p.id }))), 'modules ' + p.id)

  const dir = join(root, 'lessons', p.id)
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.md')).sort()
  for (const file of files) {
    const [, nn, id] = file.match(/^(\d+)-(.+)\.md$/) || []
    if (!id) {
      console.warn('skip (name it NN-lesson-id.md):', file)
      continue
    }
    const { meta, body } = frontMatter(await readFile(join(dir, file), 'utf8'))
    must(await db.from('lessons').upsert({
      id, product_id: p.id, module_id: meta.module || null, title: meta.title || id,
      summary: meta.summary || '', duration_min: +meta.duration || 0, is_preview: meta.preview === 'true', sort: +nn,
    }), 'lesson ' + id)
    const downloads = (meta.downloads || '').split(';;').map((d) => d.split('|').map((x) => x.trim())).filter(([l, u]) => l && u).map(([label, url]) => ({ label, url }))
    must(await db.from('lesson_content').upsert({ lesson_id: id, body_md: body, video_url: meta.video || null, downloads }), 'content ' + id)
    console.log('  ✓', p.id, '/', id)
  }
  console.log('✓', p.id, `(${files.length} lessons)`)
}
console.log('Done.')
