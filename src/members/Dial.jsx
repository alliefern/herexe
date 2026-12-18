import React, { useEffect, useMemo, useRef, useState } from 'react'

// The keyword filter: chips that swell under the pointer like a dock. Physics ported from the design prototype.
const SIG = 58
const SWELL = 0.3

export function geom(keys) {
  const W = keys.map((k) => Math.round(k.length * 8.2 + 32))
  const C = []
  let acc = 0
  W.forEach((w) => {
    C.push(acc + w / 2)
    acc += w
  })
  return { W, C, total: acc }
}

export default function Dial({ keys, value, onPick, onTick }) {
  const G = useMemo(() => geom(keys), [keys])
  const [lens, setLens] = useState({ L: 0, A: 0 })
  const s = useRef({ L: 0, A: 0, over: false, tx: 0, seen: false, near: -1, raf: 0 })
  const live = useRef({ G, onTick })
  live.current = { G, onTick }

  useEffect(() => () => cancelAnimationFrame(s.current.raf), [])

  const kick = () => {
    const st = s.current
    if (st.raf) return
    const step = () => {
      const { G: g, onTick: tk } = live.current
      let { L, A } = st
      if (st.over) {
        if (!st.seen) {
          L = st.tx
          st.seen = true
        }
        L += (st.tx - L) * 0.2
        A += (1 - A) * 0.14
        if (Math.abs(A - 1) < 0.004) A = 1
      } else {
        st.seen = false
        A += (0 - A) * 0.14
        if (A < 0.004) A = 0
      }
      st.L = L
      st.A = A
      let near = 0
      let best = 1e9
      g.C.forEach((c, i) => {
        const d = Math.abs(c - L)
        if (d < best) {
          best = d
          near = i
        }
      })
      if (st.over && near !== st.near) {
        st.near = near
        tk(1700 + near * 110, false)
      }
      setLens({ L, A })
      const done = st.over ? Math.abs(st.tx - L) < 0.3 && A === 1 : A === 0
      if (done) {
        st.raf = 0
        return
      }
      st.raf = requestAnimationFrame(step)
    }
    st.raf = requestAnimationFrame(step)
  }

  const { L, A } = lens
  const gs = keys.map((_, i) => Math.exp(-((L - G.C[i]) ** 2) / (2 * SIG * SIG)) * A)
  const ext = keys.map((k, i) => SWELL * gs[i] * (k.length * 8.2))
  const totalExt = ext.reduce((a, b) => a + b, 0)
  let run = 0
  const off = ext.map((e) => {
    const o = run + e / 2 - totalExt / 2
    run += e
    return o
  })
  const gsum = gs.reduce((a, b) => a + b, 0)
  const ref = gsum > 0.0001 ? gs.reduce((a, g, i) => a + g * off[i], 0) / gsum : 0

  return (
    <div className="nosb" style={{ padding: '0 var(--gx)' }}>
      <div
        onMouseMove={(e) => {
          s.current.tx = e.clientX - e.currentTarget.getBoundingClientRect().left
          s.current.over = true
          kick()
        }}
        onMouseLeave={() => {
          s.current.over = false
          kick()
        }}
        style={{ display: 'flex', width: G.total, margin: '0 auto' }}
      >
        {keys.map((k, i) => {
          const on = value === k
          const v = on ? 255 : Math.round(105 + 150 * gs[i])
          const enter = () => {
            s.current.over = true
            if (!s.current.seen) s.current.tx = G.C[i]
            kick()
          }
          return (
            <button
              key={k}
              className="chip-btn"
              style={{ width: G.W[i] }}
              aria-pressed={on}
              onMouseEnter={enter}
              onFocus={enter}
              onClick={() => {
                onPick(k)
                onTick(520, true)
              }}
            >
              <span
                className="chip-tx"
                style={{
                  borderBottomColor: on ? '#8a95ff' : 'transparent',
                  color: `rgb(${v},${v},${v})`,
                  transform: `translateX(${(off[i] - ref).toFixed(1)}px) scale(${(1 + SWELL * gs[i]).toFixed(3)})`,
                }}
              >
                {k}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
