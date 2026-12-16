// Buttons answer the pointer: a soft light follows the cursor across them (see .cx-btn::after in glass.css).
const SEL = '.cx-btn, .gx-tabs button, .lx-seg button, .pl-cats button, .pl-chips button, .pl-slides button, .lx-check-t, button.lx-guest, .tf-opt, .cx-chip, .cx-tabs button, .lx-op-toggles button'

export function reactiveButtons(root = document) {
  if (root.__reactive) return
  root.__reactive = true
  root.addEventListener('pointermove', (e) => {
    const b = e.target.closest?.(SEL)
    if (!b) return
    const r = b.getBoundingClientRect()
    b.style.setProperty('--mx', `${e.clientX - r.left}px`)
    b.style.setProperty('--my', `${e.clientY - r.top}px`)
  }, { passive: true })
}
