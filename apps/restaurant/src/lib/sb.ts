import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string
/** False when the build was made without Supabase config (then we show a setup screen instead of crashing). */
export const configured = Boolean(url && key)
export const sb = createClient(url || 'https://not-configured.supabase.co', key || 'not-configured', { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'eon-restaurant' } })

/** Calls an edge function; throws Error(code) with the server's error code (e.g. "invalid_transition: …"). */
export async function fn<T = any>(name: string, body: unknown): Promise<T> {
  const { data: s } = await sb.auth.getSession()
  const r = await fetch(`${url}/functions/v1/${name}`, {
    method: 'POST', body: JSON.stringify(body),
    headers: { apikey: key, 'Content-Type': 'application/json', ...(s.session ? { Authorization: `Bearer ${s.session.access_token}` } : {}) },
  })
  const j = await r.json().catch(() => ({ error: 'network_error' }))
  if (!r.ok) throw new Error(j.error ?? 'server_error')
  return j as T
}
export async function rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb.rpc(name, args)
  if (error) throw new Error(error.message)
  return data as T
}

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

/** Human copy for server error codes. */
export function errorText(e: unknown): string {
  const m = (e as Error)?.message ?? String(e)
  const map: Record<string, string> = {
    'Invalid login credentials': 'Email or password is wrong.',
    network_error: 'No internet connection. We will retry when you are back online.',
    forbidden: 'You do not have permission for this.',
    no_rider_assigned: 'Assign a rider before the order can be picked up.',
    rider_not_active: 'That rider has not joined yet or was removed.',
    nothing_to_hand_over: 'This rider has no cash to hand over.',
    email_taken: 'That email already has an account.',
    owner_only: 'Only the owner can do this.',
    menu_item_untagged: 'Pick a Food Finder group and at least one dish type.',
  }
  const k = Object.keys(map).find((k) => m.startsWith(k))
  if (k) return map[k]
  if (m.startsWith('invalid_transition')) return 'This order already moved on — refreshing.'
  if (m.startsWith('cannot_assign_in_status')) return 'Riders can only be assigned before pickup.'
  return m.replace(/_/g, ' ')
}
