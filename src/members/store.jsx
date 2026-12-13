import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const Ctx = createContext(null)
const day = 864e5
const dayKey = (d) => new Date(d).toISOString().slice(0, 10)

export function StoreProvider({ backend, children }) {
  const [session, setSession] = useState(undefined) // undefined = booting
  const [profile, setProfile] = useState(null)
  const [catalog, setCatalog] = useState({ products: [], modules: [], lessons: [] })
  const [owned, setOwned] = useState([])
  const [progress, setProgress] = useState([])
  const [waitlist, setWaitlist] = useState([])
  const [ready, setReady] = useState(false)
  const [sheet, setSheet] = useState(null) // product id in the purchase sheet
  const [toasts, setToasts] = useState([])
  const [recovery, setRecovery] = useState(false)

  const toast = useCallback((text, tone = 'ink') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])

  const loadMember = useCallback(async () => {
    const [p, e, pr, w] = await Promise.all([
      backend.getProfile(),
      backend.getEntitlements(),
      backend.getProgress(),
      backend.getWaitlist(),
    ])
    setProfile(p)
    setOwned(e.map((x) => x.product_id))
    setProgress(pr)
    setWaitlist(w)
  }, [backend])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const [s, c] = await Promise.all([backend.getSession(), backend.getCatalog()])
      if (!alive) return
      setCatalog(c)
      if (s) await loadMember().catch(() => {})
      setSession(s)
      setReady(true)
    })()
    const off = backend.onAuthChange(async (event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') {
        setProfile(null)
        setOwned([])
        setProgress([])
      }
      if (event === 'SIGNED_IN' && s) await loadMember().catch(() => {})
      if (event !== 'TOKEN_REFRESHED') setSession(s)
    })
    return () => {
      alive = false
      off()
    }
  }, [backend, loadMember])

  // ── derived ─────────────────────────────────────────────
  const derived = useMemo(() => {
    const { products, lessons, modules } = catalog
    const done = new Set(progress.map((p) => p.lesson_id))
    const ownedSet = new Set(owned)
    for (const id of owned) for (const inc of products.find((p) => p.id === id)?.includes || []) ownedSet.add(inc)
    const byProduct = (id) => lessons.filter((l) => l.product_id === id).sort((a, b) => a.sort - b.sort)
    const product = (id) => products.find((p) => p.id === id)
    const stats = (id) => {
      const ls = byProduct(id)
      const d = ls.filter((l) => done.has(l.id)).length
      return { done: d, total: ls.length, pct: ls.length ? d / ls.length : 0, complete: ls.length > 0 && d === ls.length }
    }
    const nextLesson = (id) => {
      const ls = byProduct(id)
      return ls.find((l) => !done.has(l.id)) || ls[0]
    }
    const live = products.filter((p) => p.status === 'live')
    const mine = live.filter((p) => ownedSet.has(p.id))
    const locked = live.filter((p) => !ownedSet.has(p.id))
    const upcoming = products
      .filter((p) => p.status === 'soon')
      .sort((a, b) => new Date(a.release_at || 8e15) - new Date(b.release_at || 8e15))

    // Last thing they touched that isn't finished
    const lastDone = [...progress].sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
    let resume = null
    for (const p of lastDone) {
      const l = lessons.find((x) => x.id === p.lesson_id)
      if (l && ownedSet.has(l.product_id) && !stats(l.product_id).complete) {
        resume = { product: product(l.product_id), lesson: nextLesson(l.product_id) }
        break
      }
    }
    if (!resume) {
      const fresh = mine.find((p) => !stats(p.id).complete)
      if (fresh) resume = { product: fresh, lesson: nextLesson(fresh.id) }
    }

    // Streak: consecutive days with at least one completed lesson, ending today or yesterday
    const days = new Set(progress.map((p) => dayKey(p.completed_at)))
    let streak = 0
    let cursor = Date.now()
    if (!days.has(dayKey(cursor))) cursor -= day
    while (days.has(dayKey(cursor))) {
      streak++
      cursor -= day
    }

    // What to suggest next: an upgrade they've earned credit for, else the smallest step in
    const recommend =
      locked.find((p) => p.upgrade_from && ownedSet.has(p.upgrade_from)) ||
      [...locked].sort((a, b) => a.price_cents - b.price_cents)[0] ||
      null

    const completedFiles = mine.filter((p) => stats(p.id).complete).length
    const achievements = [
      { id: 'boot', label: 'First boot', hint: 'Made an account', got: true },
      { id: 'first', label: 'First lesson', hint: 'Finished one lesson', got: done.size > 0 },
      { id: 'streak3', label: 'On a roll', hint: '3-day streak', got: streak >= 3 },
      { id: 'exec', label: 'File executed', hint: 'Finished a whole file', got: completedFiles > 0 },
      { id: 'collector', label: 'Collector', hint: 'Own 3 files', got: mine.length >= 3 },
      { id: 'all', label: 'Full install', hint: 'Own every live file', got: live.length > 0 && locked.length === 0 },
    ]

    return {
      products, lessons, modules, done, ownedSet, product, byProduct, stats, nextLesson,
      live, mine, locked, upcoming, resume, streak, recommend, achievements, completedFiles,
      lessonsDone: done.size,
      isNew: (p) => p.created_at && Date.now() - new Date(p.created_at) < 14 * day,
      hasCredit: (p) => !!(p.upgrade_from && p.upgrade_coupon && ownedSet.has(p.upgrade_from)),
    }
  }, [catalog, owned, progress])

  // ── actions ─────────────────────────────────────────────
  const actions = useMemo(
    () => ({
      toast,
      openSheet: setSheet,
      closeSheet: () => setSheet(null),
      async complete(lessonId, value = true) {
        setProgress((p) => {
          const rest = p.filter((x) => x.lesson_id !== lessonId)
          return value ? [...rest, { lesson_id: lessonId, completed_at: new Date().toISOString() }] : rest
        })
        try {
          await backend.setComplete(lessonId, value)
        } catch (e) {
          toast(e.message, 'cherry')
        }
      },
      async toggleWaitlist(productId) {
        const on = !waitlist.includes(productId)
        setWaitlist((w) => (on ? [...w, productId] : w.filter((x) => x !== productId)))
        try {
          await backend.setWaitlist(productId, on)
          toast(on ? 'You’re on the list. We’ll email you the day it drops.' : 'Taken off the list.', on ? 'lime' : 'ink')
        } catch (e) {
          toast(e.message, 'cherry')
        }
      },
      async buy(productId) {
        const res = await backend.startCheckout(productId)
        if (!res.redirected) {
          setOwned(await backend.getEntitlements().then((e) => e.map((x) => x.product_id)))
          return true
        }
        return false
      },
      async saveProfile(patch) {
        const p = await backend.updateProfile(patch)
        setProfile(p)
        return p
      },
      refresh: loadMember,
      clearRecovery: () => setRecovery(false),
    }),
    [backend, toast, waitlist, loadMember],
  )

  const value = { backend, session, profile, ready, sheet, toasts, waitlist, recovery, ...derived, ...actions }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

export const money = (cents, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100)

export const fileNo = (n) => 'FILE ' + String(n).padStart(3, '0')

export const daysUntil = (iso) => Math.max(0, Math.ceil((new Date(iso) - Date.now()) / day))

export const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
