import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

// Public project + publishable key (also in config/public.env). Used when a build has no .env —
// e.g. built straight from Xcode — so a local build never ships unable to reach the server.
const FALLBACK_URL = 'https://ulrsdabblzkatshtdtei.supabase.co'
const FALLBACK_KEY = 'sb_publishable_BS4hUeIU5ouWsJbc3veI7g_Ae7J07RZ'
const url = (process.env.EXPO_PUBLIC_SUPABASE_URL as string) || FALLBACK_URL
const key = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY as string) || FALLBACK_KEY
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
      let known = false
      const set = (s: Session | null) => { known = true; setSession(s) }
      sb.auth.getSession().then(({ data }) => set(data.session)).catch(() => {})
      const { data } = sb.auth.onAuthStateChange((_e, s) => set(s))
      // getSession() renews an expired token over the network before it answers, which can hold the
      // splash screen for many seconds on slow mobile data. After 1.2 s, open with the saved session
      // instead; the renewal carries on in the background and onAuthStateChange updates it.
      const t = setTimeout(() => {
        if (known) return
        AsyncStorage.getItem(storageKey).then((raw) => {
          if (known) return
          try { const j = raw ? JSON.parse(raw) : null; setSession(j?.access_token && j?.user ? (j as Session) : null) } catch { setSession(null) }
        }).catch(() => { if (!known) setSession(null) })
      }, 1200)
      return () => { clearTimeout(t); data.subscription.unsubscribe() }
    }, [])
    return session
  }
  /** The signed-in user from the local session — no network round-trip (unlike auth.getUser()). */
  async function getMe() { const { data } = await sb.auth.getSession(); return { data: { user: data.session?.user ?? null } } }
  return { sb, fn, rpc, useSession, getMe }
}
