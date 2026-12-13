import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export function createSupabaseBackend() {
  const sb = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
  })
  const fail = (error) => {
    if (error) throw new Error(friendly(error.message))
  }
  const uid = async () => (await sb.auth.getUser()).data.user?.id

  return {
    mode: 'live',

    async getSession() {
      const { data } = await sb.auth.getSession()
      return data.session ? { user: { id: data.session.user.id, email: data.session.user.email } } : null
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((event, session) =>
        cb(event, session ? { user: { id: session.user.id, email: session.user.email } } : null),
      )
      return () => data.subscription.unsubscribe()
    },

    async signIn(identifier, password) {
      const id = identifier.trim()
      if (id.includes('@')) {
        const { error } = await sb.auth.signInWithPassword({ email: id, password })
        return fail(error)
      }
      // Usernames are resolved on the server so emails are never exposed to the browser.
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: id, password }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'That username and password don’t match.')
      const { error } = await sb.auth.setSession(body)
      fail(error)
    },

    async signUp({ email, username, password, displayName }) {
      const ok = await this.usernameAvailable(username)
      if (!ok) throw new Error('That username is taken. Try another.')
      const { data, error } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { username: username.trim(), display_name: displayName.trim() },
          emailRedirectTo: location.origin + '/members',
        },
      })
      fail(error)
      return { needsConfirm: !data.session }
    },

    async usernameAvailable(username) {
      const { data, error } = await sb.rpc('username_available', { p_username: username.trim() })
      fail(error)
      return data
    },

    async requestReset(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: location.origin + '/members/reset',
      })
      fail(error)
    },
    async updatePassword(password) {
      const { error } = await sb.auth.updateUser({ password })
      fail(error)
    },
    async updateEmail(email) {
      const { error } = await sb.auth.updateUser({ email: email.trim() })
      fail(error)
    },
    async signOut() {
      await sb.auth.signOut()
    },

    async getProfile() {
      const { data, error } = await sb.from('profiles').select('*').eq('id', await uid()).single()
      fail(error)
      return data
    },
    async updateProfile(patch) {
      const allowed = (({ display_name, avatar, bio, username }) => ({ display_name, avatar, bio, username }))(patch)
      Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k])
      const { data, error } = await sb.from('profiles').update(allowed).eq('id', await uid()).select().single()
      fail(error)
      return data
    },

    async getCatalog() {
      const [p, m, l] = await Promise.all([
        sb.from('products').select('*').order('sort'),
        sb.from('modules').select('*').order('sort'),
        sb.from('lessons').select('*').order('sort'),
      ])
      fail(p.error || m.error || l.error)
      return { products: p.data, modules: m.data, lessons: l.data }
    },
    async getEntitlements() {
      const { data, error } = await sb.from('entitlements').select('product_id, granted_at')
      fail(error)
      return data
    },
    async getProgress() {
      const { data, error } = await sb.from('lesson_progress').select('lesson_id, completed_at')
      fail(error)
      return data
    },
    async getWaitlist() {
      const { data, error } = await sb.from('waitlist').select('product_id')
      fail(error)
      return data.map((r) => r.product_id)
    },
    async getLessonContent(lessonId) {
      const { data, error } = await sb.from('lesson_content').select('*').eq('lesson_id', lessonId).maybeSingle()
      fail(error)
      return data // null when RLS says no
    },
    async setComplete(lessonId, done) {
      const user_id = await uid()
      const q = done
        ? sb.from('lesson_progress').upsert({ user_id, lesson_id: lessonId })
        : sb.from('lesson_progress').delete().eq('user_id', user_id).eq('lesson_id', lessonId)
      const { error } = await q
      fail(error)
    },
    async setWaitlist(productId, on) {
      const user_id = await uid()
      const q = on
        ? sb.from('waitlist').upsert({ user_id, product_id: productId })
        : sb.from('waitlist').delete().eq('user_id', user_id).eq('product_id', productId)
      const { error } = await q
      fail(error)
    },

    async startCheckout(productId) {
      const { data } = await sb.auth.getSession()
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer ' + data.session?.access_token,
        },
        body: JSON.stringify({ productId }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Checkout didn’t open. Try again in a sec.')
      location.assign(body.url)
      return { redirected: true }
    },
  }
}

function friendly(msg = '') {
  if (/invalid login/i.test(msg)) return 'That login and password don’t match.'
  if (/already registered/i.test(msg)) return 'There’s already an account on that email. Sign in instead?'
  if (/password should be/i.test(msg)) return 'Passwords need at least 8 characters.'
  if (/rate limit/i.test(msg)) return 'Too many tries. Give it a minute and go again.'
  if (/duplicate key.*username/i.test(msg)) return 'That username is taken. Try another.'
  return msg || 'Something glitched. Try again.'
}
