import { useCallback, useEffect, useState } from 'react'
import { sb } from './sb'

export type Me = { id: string; full_name: string | null; phone: string | null; avatar_url: string | null; credit_balance: number }
const listeners = new Set<() => void>()
/** Tell every screen holding the profile to refetch (after completing it or changing the photo). */
export const profileChanged = () => listeners.forEach((f) => f())

/** The signed-in person's profile. undefined = loading, null = could not load (offline). */
export function useMe(userId: string | undefined) {
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  const load = useCallback(async () => {
    if (!userId) { setMe(undefined); return }
    for (let i = 0; i < 3; i++) {
      const { data, error } = await sb.from('profiles').select('id, full_name, phone, avatar_url, credit_balance').eq('id', userId).maybeSingle()
      if (!error) { setMe((data as Me) ?? null); return }
      await new Promise((r) => setTimeout(r, 800 * (i + 1)))
    }
    setMe(null)
  }, [userId])
  useEffect(() => { load(); listeners.add(load); return () => { listeners.delete(load) } }, [load])
  return { me, reload: load }
}
export const profileComplete = (m: Me | null | undefined) => !!m && !!m.full_name && m.full_name.trim().length >= 2 && !!m.phone
