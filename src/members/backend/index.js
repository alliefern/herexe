// Live when Supabase keys are present, preview otherwise.
// Set VITE_MEMBERS_PREVIEW=1 to force preview mode on a deploy (e.g. a Vercel preview URL).
export const isPreview =
  import.meta.env.VITE_MEMBERS_PREVIEW === '1' || !import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY

export async function loadBackend() {
  if (isPreview) return (await import('./demo')).createDemoBackend()
  return (await import('./supabase')).createSupabaseBackend()
}
