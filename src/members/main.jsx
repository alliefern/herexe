import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/silkscreen/latin-400.css'
import '@fontsource-variable/dm-sans'
import './members.css'
import { loadBackend } from './backend'
import App from './App'

loadBackend().then((backend) => {
  createRoot(document.getElementById('root')).render(<App backend={backend} />)
})
