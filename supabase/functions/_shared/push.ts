import { admin } from './clients.ts'

/**
 * Inbox row + Expo push to each user. Push is best-effort: an order must never fail
 * because a phone is offline, so errors are logged and swallowed.
 */
export async function notify(userIds: string[], title: string, body: string, data: Record<string, unknown> = {}, opts: { inbox?: boolean; sound?: string } = {}) {
  const ids = [...new Set(userIds.filter(Boolean))]
  if (!ids.length) return
  const sb = admin()
  if (opts.inbox) await sb.from('notifications').insert(ids.map((user_id) => ({ user_id, title, body, data })))
  const { data: profs } = await sb.from('profiles').select('expo_push_token').in('id', ids).not('expo_push_token', 'is', null)
  const messages = (profs ?? []).map((p) => ({ to: p.expo_push_token, title, body, data, sound: opts.sound ?? 'default', priority: 'high', channelId: 'orders' }))
  if (!messages.length) return
  try {
    const r = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(messages) })
    if (!r.ok) console.error('expo push', r.status, await r.text())
  } catch (e) { console.error('expo push failed', e) }
}

export async function staffIds(restaurantId: string): Promise<string[]> {
  const { data } = await admin().from('restaurant_staff').select('user_id').eq('restaurant_id', restaurantId)
  return (data ?? []).map((r) => r.user_id)
}
export async function riderUserId(riderId: string | null): Promise<string | null> {
  if (!riderId) return null
  const { data } = await admin().from('riders').select('user_id').eq('id', riderId).maybeSingle()
  return data?.user_id ?? null
}
