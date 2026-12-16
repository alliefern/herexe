// Motion for the glass lounge (Allie, 16 Dec): animations on load, GSAP scroll, reactive buttons.
// Everything here is skipped for people who ask their device for reduced motion.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Content that rises in as it scrolls into view.
const REVEAL = [
  '.lx-invbar', '.lx-block', '.lx-mycard', '.lx-op', '.lx-steps li', '.lx-kit li', '.lx-guest',
  '.lx-proof', '.lx-empty', '.pl-card', '.lx-asks > *', '.lx-settled li',
  '.kx-venue figure', '.cx-h2', '.cx-app', '.lx-row-card', '.lx-stats > div', '.lx-new', '.cx-review-head',
].map((s) => `:is(.lx-shell, .cx-shell) ${s}`).join(',')

// gsap.from on a selector that matches nothing logs a warning, so only animate what is on the page.
const has = (root, sel) => root.querySelector(sel)

export function useGlassMotion(root, tab, ready) {
  // Once, when the lounge first appears: the hero settles, the bar drops in, the headline rises.
  useIso(() => {
    if (!ready || !root.current) return
    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const r = root.current
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
        const from = (sel, vars, at) => { if (has(r, sel)) tl.from(sel, vars, at) }
        from('.gx-hero-img img', { scale: 1.18, autoAlpha: 0, duration: 2.2, ease: 'power3.out' }, 0)
        from('.gx-bar', { y: -24, autoAlpha: 0, duration: 1.1 }, 0.15)
        from('.gx-tabs button', { y: -10, autoAlpha: 0, stagger: 0.06, duration: 0.8, clearProps: 'transform,opacity,visibility' }, 0.35)
        from('.gx-hero .gx-eyebrow', { y: 14, autoAlpha: 0, duration: 0.9 }, 0.4)
        from('.gx-line > span', { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.45)
        from('.lx-body > .lx-shell, .gx-frame > main', { y: 40, autoAlpha: 0, duration: 1.2, clearProps: 'transform,opacity,visibility' }, 0.7)
        from('.lx-todo', { y: 40, autoAlpha: 0, duration: 1.2, clearProps: 'transform,opacity,visibility' }, 0.8)
        if (!has(r, '.gx-hero')) return

        // Scroll: the venue drifts and dims behind the content, the headline lifts away.
        gsap.to('.gx-hero-img img', {
          yPercent: 14, scale: 1.06, ease: 'none',
          scrollTrigger: { trigger: '.gx-hero', start: 'top top', end: 'bottom top', scrub: true },
        })
        gsap.to('.gx-hero-copy', {
          y: -70, autoAlpha: 0, ease: 'none',
          scrollTrigger: { trigger: '.gx-hero', start: 'top top', end: '75% top', scrub: true },
        })
        // The bar firms up once the photo has scrolled away.
        ScrollTrigger.create({
          trigger: '.gx-hero', start: 'bottom 30%',
          onEnter: () => root.current?.classList.add('scrolled'),
          onLeaveBack: () => root.current?.classList.remove('scrolled'),
        })
      })
    }, root)
    return () => { ctx.revert(); mm.revert() }
  }, [ready])

  // A new tab brings a new venue photo: fade it in.
  const lastTab = useRef(tab)
  useEffect(() => {
    if (!ready || !root.current || lastTab.current === tab) return
    lastTab.current = tab
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const img = root.current.querySelector('.gx-hero-img')
    if (img) gsap.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power2.out', clearProps: 'opacity' })
  }, [ready, tab])

  // Every tab: cards rise in as they come into view.
  useIso(() => {
    if (!ready || !root.current) return
    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const els = gsap.utils.toArray(REVEAL)
        if (!els.length) return
        gsap.set(els, { autoAlpha: 0, y: 32 })
        ScrollTrigger.batch(els, {
          start: 'top 94%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity,visibility' }),
        })
        ScrollTrigger.refresh()
      })
    }, root)
    return () => { ctx.revert(); mm.revert() }
  }, [ready, tab])
}

// Kept for the lounge's import; the listener now lives on the document (see ../reactive.js).
export function useReactiveButtons() {}
