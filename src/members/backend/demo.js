// Preview backend: everything lives in this browser's localStorage.
// No card is charged, no email is sent. The UI says so wherever it matters.
import { products, modules, lessons, placeholderContent } from './demo-catalog'

const KEY = 'herexe.preview.v1'
const wait = (ms = 260) => new Promise((r) => setTimeout(r, ms))
const day = 864e5

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s) return s
  } catch {}
  // One ready-made account so the preview shows owned, in-progress and locked files at once.
  const now = Date.now()
  return {
    session: null,
    users: {
      demo: {
        id: 'u-demo',
        email: 'demo@herexe.com',
        password: 'preview',
        profile: {
          id: 'u-demo',
          username: 'demo',
          display_name: 'Demo babe',
          avatar: 'pink',
          bio: 'Here for the prompts. Staying for the vibes.',
          created_at: new Date(now - 30 * day).toISOString(),
        },
        owns: [{ product_id: 'pack', granted_at: new Date(now - 9 * day).toISOString() }],
        progress: [
          { lesson_id: 'pack-1', completed_at: new Date(now - 2 * day).toISOString() },
          { lesson_id: 'pack-2', completed_at: new Date(now - 1 * day).toISOString() },
        ],
        waitlist: [],
      },
    },
  }
}
let db = load()
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {} // private mode / sandboxed frame: preview still works, just doesn't persist
}
const listeners = new Set()
const emit = (event) => listeners.forEach((cb) => cb(event, db.session))
const me = () => {
  const u = db.session && Object.values(db.users).find((x) => x.id === db.session.user.id)
  if (!u) throw new Error('Signed out. Sign back in to keep going.')
  return u
}
const grant = (u, id) => {
  const p = products.find((x) => x.id === id)
  for (const pid of [id, ...(p?.includes || [])])
    if (!u.owns.some((o) => o.product_id === pid)) u.owns.push({ product_id: pid, granted_at: new Date().toISOString() })
}

export function createDemoBackend() {
  return {
    mode: 'preview',
    async getSession() {
      return db.session
    },
    onAuthChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    async signIn(identifier, password) {
      await wait(500)
      const id = identifier.trim().toLowerCase()
      const u = Object.values(db.users).find((x) => x.profile.username.toLowerCase() === id || x.email.toLowerCase() === id)
      if (!u || u.password !== password) throw new Error('That login and password don’t match.')
      db.session = { user: { id: u.id, email: u.email } }
      save()
      emit('SIGNED_IN')
    },
    async signUp({ email, username, password, displayName }) {
      await wait(600)
      if (!(await this.usernameAvailable(username))) throw new Error('That username is taken. Try another.')
      if (Object.values(db.users).some((x) => x.email.toLowerCase() === email.trim().toLowerCase()))
        throw new Error('There’s already an account on that email. Sign in instead?')
      const id = 'u-' + Math.random().toString(36).slice(2, 9)
      db.users[username.toLowerCase()] = {
        id,
        email: email.trim(),
        password,
        profile: {
          id,
          username: username.trim(),
          display_name: displayName.trim() || username.trim(),
          avatar: 'pink',
          bio: '',
          created_at: new Date().toISOString(),
        },
        owns: [],
        progress: [],
        waitlist: [],
      }
      db.session = { user: { id, email: email.trim() } }
      save()
      emit('SIGNED_IN')
      return { needsConfirm: false }
    },
    async usernameAvailable(username) {
      await wait(150)
      const u = username.trim().toLowerCase()
      return /^[a-z0-9_.]{3,24}$/.test(u) && !Object.values(db.users).some((x) => x.profile.username.toLowerCase() === u)
    },
    async requestReset() {
      await wait(500)
    },
    async updatePassword(password) {
      await wait()
      me().password = password
      save()
    },
    async updateEmail(email) {
      await wait()
      me().email = email.trim()
      save()
    },
    async signOut() {
      db.session = null
      save()
      emit('SIGNED_OUT')
    },
    async getProfile() {
      return { ...me().profile }
    },
    async updateProfile(patch) {
      await wait()
      const u = me()
      if (patch.username && patch.username !== u.profile.username && !(await this.usernameAvailable(patch.username)))
        throw new Error('That username is taken. Try another.')
      Object.assign(u.profile, patch)
      save()
      return { ...u.profile }
    },
    async getCatalog() {
      await wait(200)
      return { products, modules, lessons }
    },
    async getEntitlements() {
      return [...me().owns]
    },
    async getProgress() {
      return [...me().progress]
    },
    async getWaitlist() {
      return [...me().waitlist]
    },
    async getLessonContent(lessonId) {
      await wait(220)
      const l = lessons.find((x) => x.id === lessonId)
      if (!l) return null
      const owned = me().owns.some((o) => o.product_id === l.product_id)
      return l.is_preview || owned ? placeholderContent(l) : null
    },
    async setComplete(lessonId, done) {
      const u = me()
      u.progress = u.progress.filter((p) => p.lesson_id !== lessonId)
      if (done) u.progress.push({ lesson_id: lessonId, completed_at: new Date().toISOString() })
      save()
    },
    async setWaitlist(productId, on) {
      const u = me()
      u.waitlist = u.waitlist.filter((p) => p !== productId)
      if (on) u.waitlist.push(productId)
      save()
    },
    async startCheckout(productId) {
      await wait(900)
      grant(me(), productId)
      save()
      return { redirected: false }
    },
    reset() {
      try {
        localStorage.removeItem(KEY)
      } catch {}
      db = load()
    },
  }
}
