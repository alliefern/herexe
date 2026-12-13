import React from 'react'
import { renderToString } from 'react-dom/server'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { App } from './main.jsx'

// Serve the actual shop copy on first byte, then hydrate for motion and dialogs.
const file = 'dist/index.html'
const source = await readFile(file, 'utf8')
const html = renderToString(<App />)
const fonts = (await readdir('dist/assets'))
  .filter((f) => /^(instrument-serif|dm-sans|silkscreen).*woff2$/.test(f))
  .map((f) => '<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/' + f + '">')
  .join('\n')
await writeFile(
  file,
  source
    .replace('</head>', fonts + '\n</head>')
    .replace('<div id="root"></div>', () => '<div id="root">' + html + '</div>'),
)
