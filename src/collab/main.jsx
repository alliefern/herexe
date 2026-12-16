import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import './collab.css'
import './lounge/lounge-glass.css'
import './glass.css'
import { reactiveButtons } from './reactive'
import Apply from './Apply'

const Intro = lazy(() => import('./Intro'))
const Review = lazy(() => import('./Review'))
const Kit = lazy(() => import('./Kit'))
const Lounge = lazy(() => import('./lounge/Lounge'))
const Backstage = lazy(() => import('./lounge/Backstage'))

reactiveButtons(document)

const path = location.pathname.replace(/\/+$/, '')
const PAGES = { '/collab/review': Review, '/collab/kit': Kit, '/collab/lounge': Lounge, '/collab/backstage': Backstage }
const Page = PAGES[path] || Apply

// First arrival of the day on this device: the logo traces itself over the blurred page (see Intro.jsx).
// Skipped for people who ask for reduced motion, and on Allie's admin pages.
const intro = (() => {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    if (path === '/collab/review' || path === '/collab/backstage') return false
    return localStorage.getItem('ah-intro-day') !== new Date().toLocaleDateString('en-CA')
  } catch { return false }
})()

createRoot(document.getElementById('root')).render(
  <>
    <Suspense fallback={null}><Page /></Suspense>
    {intro && <Suspense fallback={<div className="ah-intro" />}><Intro /></Suspense>}
  </>,
)
