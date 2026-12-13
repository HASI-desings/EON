import { useCallback, useEffect, useState } from 'react'
import { sb } from './sb'

/** The signed-in rider row + their orders, kept live via realtime. */
export function useRider() {
  const [rider, setRider] = useState<any>(null), [orders, setOrders] = useState<any[]>([]), [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    const { data: u } = await sb.auth.getUser(); if (!u.user) return
    const { data: r } = await sb.from('riders').select('*, restaurants(name, phone, location)').eq('user_id', u.user.id).maybeSingle()
    setRider(r)
    if (r) {
      const { data } = await sb.from('orders').select('*, order_items(name, qty, variant_name)').eq('rider_id', r.id).order('placed_at', { ascending: false }).limit(200)
      setOrders(data ?? [])
    }
    setLoading(false)
  }, [])
  useEffect(() => {
    load()
    const ch = sb.channel(`rider-orders-${Math.random().toString(36).slice(2)}`).on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => load()).subscribe()
    const poll = setInterval(load, 30000)
    return () => { clearInterval(poll); sb.removeChannel(ch) }
  }, [load])
  return { rider, orders, loading, reload: load }
}
