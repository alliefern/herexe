import { defineConfig } from 'vite'
import { resolve } from 'node:path'

// Two pages: the shop (index.html) and the members app (members/index.html).
// No React plugin on purpose: the shop has always used Vite's built-in JSX
// transform, and every file imports React, so nothing about the shop changes.

// Serves /members/* deep links from members/index.html in dev and preview.
// On Vercel the same job is done by the rewrite in vercel.json.
const membersFallback = () => {
  const mw = (req, _res, next) => {
    const url = req.url.split('?')[0]
    if (url.startsWith('/members') && !url.includes('.')) req.url = '/members/index.html'
    next()
  }
  return {
    name: 'members-fallback',
    configureServer: (s) => void s.middlewares.use(mw),
    configurePreviewServer: (s) => void s.middlewares.use(mw),
  }
}

export default defineConfig({
  plugins: [membersFallback()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        members: resolve(import.meta.dirname, 'members/index.html'),
      },
    },
  },
})
