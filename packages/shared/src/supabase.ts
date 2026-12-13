import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type EonClient = SupabaseClient

export function createEonClient(url: string, anonKey: string, opts: { storage?: any; detectSessionInUrl?: boolean } = {}): EonClient {
  return createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storage: opts.storage, detectSessionInUrl: opts.detectSessionInUrl ?? false },
    realtime: { params: { eventsPerSecond: 10 } },
  })
}

/** Calls an edge function and turns non-2xx into a thrown Error with the server message. */
export async function callFn<T = any>(sb: EonClient, name: string, body: unknown): Promise<T> {
  const { data, error } = await sb.functions.invoke(name, { body: body as any })
  if (error) {
    let msg = error.message
    try {
      const ctx = (error as any).context
      if (ctx && typeof ctx.json === 'function') { const j = await ctx.json(); msg = j.error ?? msg }
    } catch { /* keep default */ }
    throw new Error(msg)
  }
  if (data && typeof data === 'object' && 'error' in data && (data as any).error) throw new Error((data as any).error)
  return data as T
}

/** Random idempotency key for one checkout attempt. */
export const newIdempotencyKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
