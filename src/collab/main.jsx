import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/silkscreen/latin-400.css'
import '@fontsource-variable/dm-sans'
import './collab.css'
import { getStatus } from './api'
import Apply from './Apply'
import Admin from './Admin'

// /collab        -> the RSVP flow
// /collab/admin  -> Allie's review page
const isAdmin = location.pathname.replace(/\/+$/, '').startsWith('/collab/admin')

getStatus().then((status) => {
  createRoot(document.getElementById('root')).render(isAdmin ? <Admin status={status} /> : <Apply status={status} />)
})
