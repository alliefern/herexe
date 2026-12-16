import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource-variable/dm-sans'
import './collab.css'
import Apply from './Apply'

const Review = lazy(() => import('./Review'))
const Kit = lazy(() => import('./Kit'))
const Lounge = lazy(() => import('./lounge/Lounge'))
const Backstage = lazy(() => import('./lounge/Backstage'))

const path = location.pathname.replace(/\/+$/, '')
const PAGES = { '/collab/review': Review, '/collab/kit': Kit, '/collab/lounge': Lounge, '/collab/backstage': Backstage }
const Page = PAGES[path] || Apply

createRoot(document.getElementById('root')).render(
  <Suspense fallback={null}><Page /></Suspense>,
)
