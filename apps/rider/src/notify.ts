import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

// Order alerts on the rider's phone, raised by the app itself when its live order list changes.
// Best effort: any failure (permission off, old Android) just means no alert, never a crash.
let ready: Promise<boolean> | null = null

export function setupNotifications() {
  if (!ready) ready = (async () => {
    try {
      if (Platform.OS === 'web') return false
      Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) })
      if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('orders', { name: 'Orders', importance: Notifications.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 300, 200, 300] })
      if ((await Notifications.getPermissionsAsync()).granted) return true
      return (await Notifications.requestPermissionsAsync()).granted
    } catch { return false }
  })()
  return ready
}

export async function notifyRider(title: string, body: string) {
  try {
    if (!(await setupNotifications())) return
    await Notifications.scheduleNotificationAsync({ content: { title, body, sound: 'default' }, trigger: Platform.OS === 'android' ? { channelId: 'orders' } : null })
  } catch { /* no alert */ }
}

const ACTIVE = new Set(['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way'])
type Seen = Map<string, { status: string; code: string }>

/** Compares the new order list with the last one and raises an alert for what changed. */
export function alertChanges(prev: Seen | null, orders: any[], restaurant: string): Seen {
  const next: Seen = new Map(orders.map((o) => [o.id, { status: o.status, code: String(o.code ?? '') }]))
  if (!prev) return next // first load: nothing is "new"
  const from = restaurant ? ` from ${restaurant}` : ''
  for (const o of orders) {
    const was = prev.get(o.id), code = o.code ? `#${o.code}` : ''
    if (!was) {
      if (ACTIVE.has(o.status)) notifyRider(`New delivery ${code}`.trim(), `Pick it up${from}. Open EON Rider for the address.`)
    } else if (was.status !== o.status) {
      if (o.status === 'ready') notifyRider(`Order ${code} is ready`.trim(), `The food is packed. Pick it up${from}.`)
      else if (o.status === 'cancelled' || o.status === 'rejected') notifyRider(`Order ${code} was cancelled`.trim(), 'You don’t need to deliver it.')
    }
  }
  for (const [id, was] of prev) {
    if (!next.has(id) && ACTIVE.has(was.status)) notifyRider(`Order ${was.code ? `#${was.code}` : ''} was moved`.replace('  ', ' '), 'Your restaurant gave it to another rider.')
  }
  return next
}
