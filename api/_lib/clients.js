// Server-only. Never import from src/.
import { createClient } from '@supabase/supabase-js'
import Stripe from 'stripe'

export const admin = () =>
  createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

export const anon = () =>
  createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

export const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY)

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

export const siteUrl = () => (process.env.SITE_URL || 'https://herexe.com').replace(/\/$/, '')
