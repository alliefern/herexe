import React, { useEffect, useRef, useState } from 'react'

const paths = {
  add: 'M12 5v14M5 12h14',
  close: 'M5 5l14 14M19 5 5 19',
  people:
    'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M20 21v-2a5 5 0 0 0-3-4.5M15 3a4 4 0 0 1 0 8M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  refresh: 'M3 10a9 9 0 0 1 15-4l3 3m0-6v6h-6M21 14A9 9 0 0 1 6 18l-3-3m0 6v-6h6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  link: 'M6 18 18 6M6 6h12v12',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  down: 'm6 9 6 6 6-6',
  next: 'm9 6 6 6-6 6',
  prev: 'm15 6-6 6 6 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  copy: 'M8 8h13v13H8zM4 16H3V3h13v1',
  tick: 'm4 12 5 5L20 6',
  edit: 'm4 16 12-12 4 4L8 20l-5 1zM14 6l4 4',
  photo: 'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 7M10 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  magic: 'M11 4Q11 12 3 12Q11 12 11 21Q11 12 19 12Q11 12 11 4ZM19 2v5m-2.5-2.5h5',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  heart: 'M12 21 3 12A5.6 5.6 0 0 1 12 5.5 5.6 5.6 0 0 1 21 12Z',
}
export function I({ name, size = 17 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
export function Modal({ title, onClose, children, large = false }) {
  const ref = useRef(null)
  useEffect(() => {
    let d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className={large ? 'wide' : ''}
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="inner">
        <div className="row spread">
          <h2>{title}</h2>
          <button className="round" aria-label="Close" onClick={onClose}>
            <I name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Copy({ text, label = 'Copy', tone = 'pill' }) {
  const [state, set] = useState('')
  async function click() {
    try {
      await navigator.clipboard.writeText(text)
      set('Copied')
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      el.className = 'copyhelper'
      const parent = document.querySelector('dialog[open]') || document.body
      parent.append(el)
      el.select()
      el.setSelectionRange(0, text.length)
      let ok = false
      try {
        ok = document.execCommand('copy')
      } catch {}
      el.remove()
      set(ok ? 'Copied' : 'Select text to copy')
    }
    setTimeout(() => set(''), 2150)
  }
  return (
    <button type="button" className={tone} disabled={!text} onClick={click}>
      <I size={15} name={state === 'Copied' ? 'tick' : 'copy'} />
      {state || label}
    </button>
  )
}
export async function api(params = {}, body, auth) {
  const headers = {}
  if (auth) headers.Authorization = 'Bearer ' + auth
  const send = body !== undefined
  if (send) headers['Content-Type'] = body instanceof Blob ? body.type : 'application/json'
  const r = await fetch('/api/villa?' + new URLSearchParams(params), {
    method: send ? 'POST' : 'GET',
    cache: 'no-store',
    headers,
    body: send ? (body instanceof Blob ? body : JSON.stringify(body)) : undefined,
  })
  const result = await r.json().catch(() => null)
  if (!r.ok || !result)
    throw Object.assign(new Error(result?.error || 'Could not reach HER.EXE. Please try again.'), {
      status: r.status,
    })
  return result
}
export const photoURL = (p) => '/api/villa?image=' + encodeURIComponent(p.id)
export function download(name, content) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }))
  a.download = name + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export function Initials({ p, index = 0 }) {
  const colors = [
    '#ffe6a8',
    '#cdddc2',
    '#c4cef6',
    '#c2daca',
    '#c9e7de',
    '#ffd6cc',
    '#e5c8f0',
    '#e2d9d1',
    '#ffe8c5',
    '#c8dff3',
    '#ffc0d8',
  ]
  return (
    <span className="monogram" aria-hidden="true" style={{ background: colors[index % colors.length] }}>
      {p.name
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .slice(0, 2)
        .join('')}
    </span>
  )
}
export function Stamp() {
  return (
    <svg className="stamp" viewBox="0 0 100 100" aria-hidden="true">
      <path
        fill="currentColor"
        d={
          Array.from({ length: 48 }, (_, i) => {
            const a = (i * Math.PI) / 24,
              r = i % 2 ? 43 : 49
            return (i ? 'L' : 'M') + (50 + Math.cos(a) * r) + ',' + (50 + Math.sin(a) * r)
          }).join('') + 'Z'
        }
      />
      <circle cx="50" cy="50" r="38.5" fill="none" stroke="#21151e" strokeWidth=".7" />
      <path id="around" fill="none" d="M50 50m-28,0a28,28 0 1,1 56,0a28,28 0 1,1 -56,0" />
      <text fontSize="8" letterSpacing="1" fill="#21151e" fontWeight="700">
        <textPath href="#around" textLength="174">
          HER.EXE • FIJI • SEASON ONE •{' '}
        </textPath>
      </text>
      <path
        d="M50 67C43 60 28 50 32 41C35 33 45 34 50 43C55 34 65 33 68 41C72 50 57 60 50 67Z"
        fill="#21151e"
      />
    </svg>
  )
}
