import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL as string
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY as string
/** False when the APK was built without Supabase config — apps show a setup notice instead of crashing. */
export const configured = Boolean(url && key)

export function makeClient(storageKey: string) {
  const sb = createClient(url || 'https://not-configured.supabase.co', key || 'not-configured', { auth: { storage: AsyncStorage, storageKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  // Refresh tokens only while the app is in the foreground (Supabase RN guidance).
  AppState.addEventListener('change', (s) => (s === 'active' ? sb.auth.startAutoRefresh() : sb.auth.stopAutoRefresh()))
  async function fn<T = any>(name: string, body: unknown): Promise<T> {
    const { data: s } = await sb.auth.getSession()
    let r: Response
    try {
      r = await fetch(`${url}/functions/v1/${name}`, { method: 'POST', body: JSON.stringify(body), headers: { apikey: key, 'Content-Type': 'application/json', ...(s.session ? { Authorization: `Bearer ${s.session.access_token}` } : {}) } })
    } catch { throw new Error('network_error') }
    const j = await r.json().catch(() => ({ error: 'server_error' }))
    if (!r.ok) throw new Error(j.error ?? 'server_error')
    return j as T
  }
  async function rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
    const { data, error } = await sb.rpc(name, args)
    if (error) throw new Error(error.message)
    return data as T
  }
  function useSession() {
    const [session, setSession] = useState<Session | null | undefined>(undefined)
    useEffect(() => {
      sb.auth.getSession().then(({ data }) => setSession(data.session))
      const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
      return () => data.subscription.unsubscribe()
    }, [])
    return session
  }
  /** The signed-in user from the local session — no network round-trip (unlike auth.getUser()). */
  async function getMe() { const { data } = await sb.auth.getSession(); return { data: { user: data.session?.user ?? null } } }
  return { sb, fn, rpc, useSession, getMe }
}
