import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/silkscreen/latin-400.css'
import '@fontsource-variable/dm-sans'
import './collab.css'
import Apply from './Apply'

const Review = lazy(() => import('./Review'))
const Kit = lazy(() => import('./Kit'))

const path = location.pathname.replace(/\/+$/, '')
const Page = path === '/collab/review' ? Review : path === '/collab/kit' ? Kit : Apply

createRoot(document.getElementById('root')).render(
  <Suspense fallback={null}><Page /></Suspense>,
)
