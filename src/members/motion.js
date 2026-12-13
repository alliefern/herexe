import { useLayoutEffect, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// The site's house ease: cubic-bezier(0.19, 1, 0.22, 1) ≈ expo.out
export const EASE = 'expo.out'
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * Page-level choreography. Everything is scoped to `ref` and torn down on unmount,
 * so ScrollTriggers never leak between routes.
 *   [data-reveal]        fades up on load, staggered in DOM order
 *   [data-reveal-scroll] batches in as it scrolls into view
 *   [data-count]         counts up to its number
 *   <Split>              words rise out of a mask
 */
export function usePageMotion(ref, deps = []) {
  useIso(() => {
    if (!ref.current) return
    const ctx = gsap.context(() => {
      if (reduced()) return
      const q = gsap.utils.selector(ref)

      gsap.from(q('.split .w > span'), { yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.045, delay: 0.05 })

      gsap.from(q('[data-reveal]'), {
        y: 28, autoAlpha: 0, duration: 0.95, ease: EASE, stagger: 0.06, delay: 0.12, clearProps: 'transform',
      })

      const batch = q('[data-reveal-scroll]')
      if (batch.length) {
        gsap.set(batch, { y: 40, autoAlpha: 0 })
        ScrollTrigger.batch(batch, {
          start: 'top 92%',
          once: true,
          onEnter: (els) =>
            gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.9, ease: EASE, stagger: 0.08, clearProps: 'transform' }),
        })
      }

      q('[data-count]').forEach((el) => {
        const to = +el.dataset.count
        const o = { v: 0 }
        gsap.to(o, {
          v: to, duration: 1.4, ease: 'power3.out', delay: 0.3,
          onUpdate: () => (el.textContent = Math.round(o.v)),
        })
      })

      q('[data-parallax]').forEach((el) => {
        gsap.to(el, {
          yPercent: +el.dataset.parallax || -12, ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
        })
      })
    }, ref)
    requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => ctx.revert()
  }, deps)
}

/** Pink panel wipes across, the route swaps underneath, panel wipes off. */
export function makeTransition(panel) {
  return (swap) =>
    new Promise((resolve) => {
      if (!panel.current || reduced()) {
        swap()
        return resolve()
      }
      const label = panel.current.querySelector('.wipe-label')
      gsap
        .timeline({ onComplete: resolve })
        .set(panel.current, { display: 'flex', clipPath: 'inset(100% 0% 0% 0%)' })
        .to(panel.current, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42, ease: 'power3.inOut' })
        .fromTo(label, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.2 }, '-=0.15')
        .add(swap)
        .to(panel.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.55, ease: 'power3.inOut' }, '+=0.08')
        .set(panel.current, { display: 'none' })
    })
}

/** Small tilt-toward-cursor on cards. Pointer devices only. */
export function useTilt(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el || reduced() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' })
    gsap.set(el, { transformPerspective: 900 })
    const move = (e) => {
      const r = el.getBoundingClientRect()
      ry(((e.clientX - r.left) / r.width - 0.5) * 7)
      rx(-((e.clientY - r.top) / r.height - 0.5) * 7)
    }
    const leave = () => {
      rx(0)
      ry(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [ref])
}

/** Pixel hearts burst from an element. For completions. */
export function burst(from, count = 18) {
  if (!from || reduced()) return
  const r = from.getBoundingClientRect()
  const colors = ['#ff3ea5', '#c8f542', '#141014', '#ffc2e2']
  for (let i = 0; i < count; i++) {
    const h = document.createElement('i')
    h.className = 'px-heart'
    h.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;color:${colors[i % 4]}`
    document.body.appendChild(h)
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4
    const d = 90 + Math.random() * 120
    gsap
      .timeline({ onComplete: () => h.remove() })
      .to(h, { x: Math.cos(a) * d, y: Math.sin(a) * d - 40, rotation: gsap.utils.random(-50, 50), scale: gsap.utils.random(0.6, 1.4), duration: 0.9, ease: 'power3.out' })
      .to(h, { y: '+=90', autoAlpha: 0, duration: 0.7, ease: 'power1.in' }, '-=0.25')
  }
}
