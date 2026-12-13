import { caller, rpcOrThrow } from '../_shared/clients.ts'
import { handle, json, need } from '../_shared/http.ts'
import { notify, riderUserId } from '../_shared/push.ts'

Deno.serve(handle(async (req, b) => {
  const { sb } = await caller(req)
  need(b.order_id && b.rider_id, 400, 'invalid_request')
  // assign_rider runs as the caller: is_staff_of(auth.uid()) and the status rules apply.
  const order = await rpcOrThrow(sb, 'assign_rider', { p_order_id: b.order_id, p_rider_id: b.rider_id })
  const uid = await riderUserId(order.rider_id)
  if (uid) await notify([uid], `New delivery ${order.code}`, `${order.delivery_area || order.delivery_line} · collect Rs ${order.total}`, { order_id: order.id, type: 'assigned' }, { sound: 'new_order.wav' })
  return json({ order })
}))
