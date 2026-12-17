import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { alertChanges, setupNotifications } from './notify'
import { AppState } from 'react-native'
import { getMe, sb } from './sb'

type Ctx = { rider: any; orders: any[]; loading: boolean; reload: () => Promise<void> }
const C = createContext<Ctx>({ rider: null, orders: [], loading: true, reload: async () => {} })
/** The signed-in rider row + their orders, shared by every screen. */
export const useRider = () => useContext(C)

/**
 * One live store for the whole Rider app: a single fetch at start, then Realtime on this rider's
 * orders (assignments show up the moment the restaurant picks them), their rider row and their restaurant.
 * Falls back to a 15 s poll and refreshes whenever the app comes back to the foreground.
 */
export function RiderProvider({ children }: { children: ReactNode }) {
  const [rider, setRider] = useState<any>(null), [orders, setOrders] = useState<any[]>([]), [loading, setLoading] = useState(true)
  const riderId = useRef<string | null>(null), seen = useRef<Map<string, { status: string; code: string }> | null>(null)
  useEffect(() => { setupNotifications() }, [])

  const load = useCallback(async () => {
    const { data: u } = await getMe(); if (!u.user) return
    const { data: r } = await sb.from('riders').select('*, restaurants(id, name, phone, location, address_line)').eq('user_id', u.user.id).maybeSingle()
    setRider(r); riderId.current = r?.id ?? null
    if (r) {
      const { data, error } = await sb.from('orders').select('*, order_items(name, qty, variant_name)').eq('rider_id', r.id).order('placed_at', { ascending: false }).limit(200)
      setOrders(data ?? [])
      if (!error && data) { try { seen.current = alertChanges(seen.current, data, r.restaurants?.name ?? '') } catch { /* alerts are optional */ } }
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!rider?.id) return
    let t: ReturnType<typeof setTimeout> | undefined
    const kick = () => { clearTimeout(t); t = setTimeout(load, 120) }
    const ch = sb.channel(`rider-live-${rider.id}-${Math.random().toString(36).slice(2)}`)
      // new assignment, status change or unassignment of any of my orders
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `rider_id=eq.${rider.id}` }, kick)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'riders', filter: `id=eq.${rider.id}` }, kick)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'restaurants', filter: `id=eq.${rider.restaurant_id}` }, kick)
      .subscribe((s) => { if (s === 'SUBSCRIBED') kick() })
    const poll = setInterval(kick, 15000)
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') kick() })
    return () => { clearTimeout(t); clearInterval(poll); app.remove(); sb.removeChannel(ch) }
  }, [rider?.id, rider?.restaurant_id, load])

  return <C.Provider value={{ rider, orders, loading, reload: load }}>{children}</C.Provider>
}
