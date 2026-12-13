import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'

export const BASE = '/members'
// Artifact previews can't own the URL, so routes live in memory there.
const MEMORY = import.meta.env.VITE_MEMORY_ROUTER === '1'
const start = () => (MEMORY ? { path: BASE, search: '' } : { path: location.pathname, search: location.search })
const RouterCtx = createContext(null)

const routes = [
  ['home', /^\/?$/],
  ['login', /^\/login\/?$/],
  ['signup', /^\/signup\/?$/],
  ['forgot', /^\/forgot\/?$/],
  ['reset', /^\/reset\/?$/],
  ['files', /^\/files\/?$/],
  ['profile', /^\/profile\/?$/],
  ['lesson', /^\/file\/([\w-]+)\/([\w-]+)\/?$/],
  ['file', /^\/file\/([\w-]+)\/?$/],
]

export function match(pathname) {
  const rel = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname
  for (const [name, re] of routes) {
    const m = rel.match(re)
    if (m) return { name, params: m.slice(1) }
  }
  return { name: 'home', params: [] }
}

export function RouterProvider({ children, onBeforeNavigate }) {
  const [loc, setLoc] = useState(start)
  const cur = useRef(loc)
  cur.current = loc
  const busy = useRef(false)
  const hook = useRef(onBeforeNavigate)
  hook.current = onBeforeNavigate

  useEffect(() => {
    const pop = () => setLoc({ path: location.pathname, search: location.search })
    addEventListener('popstate', pop)
    return () => removeEventListener('popstate', pop)
  }, [])

  const pending = useRef(null)
  const navigate = useCallback(async (to, { replace = false, instant = false } = {}) => {
    const url = new URL(to.startsWith('/') && !to.startsWith(BASE) ? BASE + to : to, location.origin)
    const here = () => cur.current.path + cur.current.search
    const swap = () => {
      if (url.pathname + url.search === here()) return
      if (!MEMORY) history[replace ? 'replaceState' : 'pushState'](null, '', url.pathname + url.search)
      cur.current = { path: url.pathname, search: url.search }
      setLoc({ path: url.pathname, search: url.search })
      scrollTo(0, 0)
    }
    if (url.pathname + url.search === here()) return
    // Never drop a tap: instant moves happen now, others wait for the running wipe to finish
    if (instant || !hook.current) return swap()
    if (busy.current) return void (pending.current = [to, { replace }])
    busy.current = true
    try {
      await hook.current(swap)
    } finally {
      busy.current = false
      const next = pending.current
      pending.current = null
      if (next) navigate(next[0], { ...next[1], instant: true })
    }
  }, [])

  const route = match(loc.path)
  return <RouterCtx.Provider value={{ ...route, here: loc.path + loc.search, search: new URLSearchParams(loc.search), navigate }}>{children}</RouterCtx.Provider>
}

export const useRouter = () => useContext(RouterCtx)

export function Link({ to, children, className, onClick, instant, ...rest }) {
  const { navigate } = useRouter()
  const href = to.startsWith(BASE) ? to : BASE + to
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        navigate(href, { instant })
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
