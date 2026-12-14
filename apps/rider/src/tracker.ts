import * as Location from 'expo-location'
import { sb } from './sb'

/**
 * Shares the rider's position every ~8 s, ONLY while an order is picked_up / on_the_way.
 * RLS enforces the same rule server-side (inserts for any other status are rejected).
 */
let sub: Location.LocationSubscription | null = null
let current: { riderId: string; orderIds: string[] } | null = null
let last = 0
/** Latest own position, for drawing the rider on their own map. */
let here: { lat: number; lng: number } | null = null
const listeners = new Set<(p: { lat: number; lng: number }) => void>()
export function onPosition(cb: (p: { lat: number; lng: number }) => void) { listeners.add(cb); if (here) cb(here); return () => { listeners.delete(cb) } }

export async function startTracking(riderId: string, orderIds: string[]) {
  current = { riderId, orderIds }
  if (sub) return true
  const { status } = await Location.requestForegroundPermissionsAsync()
  if (status !== 'granted') return false
  sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 8000, distanceInterval: 10 }, async (pos) => {
    here = { lat: pos.coords.latitude, lng: pos.coords.longitude }; listeners.forEach((f) => f(here!))
    if (!current || Date.now() - last < 7000) return
    last = Date.now()
    const loc = `SRID=4326;POINT(${pos.coords.longitude} ${pos.coords.latitude})`
    await sb.from('rider_locations').insert(current.orderIds.map((order_id) => ({ rider_id: current!.riderId, order_id, location: loc, heading: pos.coords.heading, speed: pos.coords.speed })))
  })
  return true
}
export function stopTracking() { sub?.remove(); sub = null; current = null }
