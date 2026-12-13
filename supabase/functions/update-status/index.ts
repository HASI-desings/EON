// Every status change goes through transition_order (row-locked, actor-checked, trigger-validated).
import { caller, rpcOrThrow } from '../_shared/clients.ts'
import { handle, json, need } from '../_shared/http.ts'
const ORDER_STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'rejected', 'cancelled']
import { notify, riderUserId, staffIds } from '../_shared/push.ts'

const CUSTOMER_COPY: Record<string, [string, string]> = {
  accepted: ['Order accepted', 'The restaurant is preparing your food'],
  ready: ['Your order is ready', 'Waiting for the rider to pick it up'],
  picked_up: ['Rider picked up your order', 'Track them live in the app'],
  on_the_way: ['Rider is on the way', 'Keep your phone close'],
  delivered: ['Delivered — enjoy your meal!', 'Tap to rate your order'],
  rejected: ['Restaurant could not accept your order', 'Nothing was charged'],
  cancelled: ['Order cancelled', 'Nothing was charged'],
}

Deno.serve(handle(async (req, b) => {
  const { sb, user } = await caller(req)
  need(b.order_id && ORDER_STATUSES.includes(b.to), 400, 'invalid_request')
  const order = await rpcOrThrow(sb, 'transition_order', {
    p_order_id: b.order_id, p_to: b.to, p_note: b.note ? String(b.note).slice(0, 300) : null,
    p_prep_time: Number.isInteger(b.prep_time) ? b.prep_time : null,
  })
  const copy = CUSTOMER_COPY[order.status]
  if (copy && order.customer_id !== user.id) await notify([order.customer_id], copy[0], `${order.code} · ${copy[1]}`, { order_id: order.id, status: order.status })
  if (order.status === 'cancelled' && order.customer_id === user.id)
    await notify(await staffIds(order.restaurant_id), `Order ${order.code} cancelled`, 'The customer cancelled before you accepted', { order_id: order.id })
  if (order.status === 'ready' || order.status === 'cancelled') {
    const uid = await riderUserId(order.rider_id)
    if (uid) await notify([uid], order.status === 'ready' ? `Pickup ready: ${order.code}` : `Order ${order.code} cancelled`, order.status === 'ready' ? 'Head to the counter' : 'No pickup needed', { order_id: order.id })
  }
  return json({ order })
}))
