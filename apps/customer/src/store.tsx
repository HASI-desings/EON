import AsyncStorage from '@react-native-async-storage/async-storage'
export const NAROWAL = { lat: 32.1014, lng: 74.873 }
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type CartAddon = { id: string; name: string; price: number; qty: number }
export type CartLine = { key: string; item_id: string; name: string; variant_id?: string | null; variant_name?: string | null; unit: number; addons: CartAddon[]; qty: number; spice_level?: string; instructions?: string }
export type Cart = { restaurant_id: string; restaurant_name: string; min_order: number; lines: CartLine[] } | null
export type Place = { address_id?: string; lat: number; lng: number; line: string; label?: string }

type Ctx = {
  cart: Cart; place: Place | null; setPlace: (p: Place | null) => void
  add: (r: { id: string; name: string; min_order: number }, l: Omit<CartLine, 'key'>) => void
  setQty: (key: string, qty: number) => void; clear: () => void
  count: number; subtotal: number
}
const C = createContext<Ctx>(null!)
export const useStore = () => useContext(C)
export const lineTotal = (l: CartLine) => (l.unit + l.addons.reduce((a, x) => a + x.price * x.qty, 0)) * l.qty

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(null), [place, setPlaceS] = useState<Place | null>(null), [ready, setReady] = useState(false)
  useEffect(() => {
    AsyncStorage.multiGet(['eon.cart', 'eon.place']).then(([c, p]) => {
      try { if (c[1]) setCart(JSON.parse(c[1])); if (p[1]) setPlaceS(JSON.parse(p[1])) } catch { /* ignore corrupt cache */ }
      setReady(true)
    })
  }, [])
  useEffect(() => { if (ready) AsyncStorage.setItem('eon.cart', JSON.stringify(cart)) }, [cart, ready])
  const setPlace = (p: Place | null) => { setPlaceS(p); AsyncStorage.setItem('eon.place', JSON.stringify(p)) }
  const value = useMemo<Ctx>(() => ({
    cart, place, setPlace,
    add: (r, l) => setCart((c) => {
      const key = `${l.item_id}|${l.variant_id ?? ''}|${l.addons.map((a) => a.id + 'x' + a.qty).join(',')}|${l.spice_level ?? ''}|${l.instructions ?? ''}`
      const base = c && c.restaurant_id === r.id ? c : { restaurant_id: r.id, restaurant_name: r.name, min_order: r.min_order, lines: [] }
      const ex = base.lines.find((x) => x.key === key)
      return { ...base, lines: ex ? base.lines.map((x) => (x.key === key ? { ...x, qty: Math.min(50, x.qty + l.qty) } : x)) : [...base.lines, { ...l, key }] }
    }),
    setQty: (key, qty) => setCart((c) => { if (!c) return c; const lines = qty <= 0 ? c.lines.filter((x) => x.key !== key) : c.lines.map((x) => (x.key === key ? { ...x, qty } : x)); return lines.length ? { ...c, lines } : null }),
    clear: () => setCart(null),
    count: cart?.lines.reduce((a, l) => a + l.qty, 0) ?? 0,
    subtotal: cart?.lines.reduce((a, l) => a + lineTotal(l), 0) ?? 0,
  }), [cart, place])
  return <C.Provider value={value}>{children}</C.Provider>
}
