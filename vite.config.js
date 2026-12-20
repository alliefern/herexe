import { defineConfig } from 'vite'
import { resolve } from 'node:path'

// Three pages: the shop (index.html), the members app (members/index.html) and
// The Reboot RSVP (collab/index.html).
// No React plugin on purpose: the shop has always used Vite's built-in JSX
// transform, and every file imports React, so nothing about the shop changes.

// Serves /members/* and /collab/* deep links from their index.html in dev and preview.
// On Vercel the same job is done by the rewrite in vercel.json.
const pageFallback = () => {
  const mw = (req, _res, next) => {
    const url = req.url.split('?')[0]
    if (url.startsWith('/members') && !url.includes('.')) req.url = '/members/index.html'
    else if (url.startsWith('/collab') && !url.includes('.')) req.url = '/collab/index.html'
    else if (url === '/kit' || url === '/kit/') req.url = '/kit/index.html'
    else if (url === '/kit/intake' || url === '/kit/intake/') req.url = '/kit/intake/index.html'
    next()
  }
  return {
    name: 'page-fallback',
    configureServer: (s) => void s.middlewares.use(mw),
    configurePreviewServer: (s) => void s.middlewares.use(mw),
  }
}

export default defineConfig({
  plugins: [pageFallback()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        members: resolve(import.meta.dirname, 'members/index.html'),
        collab: resolve(import.meta.dirname, 'collab/index.html'),
        unposed: resolve(import.meta.dirname, 'unposed/index.html'),
        boss: resolve(import.meta.dirname, 'boss/index.html'),
        frostbite: resolve(import.meta.dirname, 'frostbite/index.html'),
        kit: resolve(import.meta.dirname, 'kit/index.html'),
        kitIntake: resolve(import.meta.dirname, 'kit/intake/index.html'),
      },
    },
  },
})
