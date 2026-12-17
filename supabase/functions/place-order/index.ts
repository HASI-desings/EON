// The only way to create an order. The client sends *what* it wants; the server decides *what it costs*.
// Prices, fees, promo, credit, minimum, hours, radius and stock are all re-checked here, and the
// idempotency key makes a double-tapped "Place order" create exactly one order.
import { admin, caller, rpcOrThrow } from '../_shared/clients.ts'
import { handle, json, need } from '../_shared/http.ts'
import { priceOrder, lineUnit, type FeeSettings, type PriceLine } from '../_shared/lib/pricing.ts'
import { isOpenAt, karachiParts, type Hours } from '../_shared/lib/hours.ts'
import { notify, staffIds } from '../_shared/push.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
function availableAt(from: string | null, to: string | null, at: Date) {
  if (!from || !to) return true
  const m = karachiParts(at).minutes, f = toMin(from), t = toMin(to)
  return f <= t ? m >= f && m < t : m >= f || m < t
}

Deno.serve(handle(async (req, b) => {
  const { user } = await caller(req)
  const sb = admin()

  // ── shape ──
  need(UUID.test(b.restaurant_id ?? '') && UUID.test(b.address_id ?? ''), 400, 'invalid_request')
  need(typeof b.idempotency_key === 'string' && b.idempotency_key.length >= 8 && b.idempotency_key.length <= 80, 400, 'idempotency_key_required')
  need(b.payment_method === 'cod', 400, 'payment_method_not_available')
  need(Array.isArray(b.lines) && b.lines.length >= 1 && b.lines.length <= 40, 400, 'cart_empty')

  // ── replay of the same tap? return the original order ──
  const { data: prior } = await sb.from('orders').select('*').eq('customer_id', user.id).eq('idempotency_key', b.idempotency_key).maybeSingle()
  if (prior) return json({ order: prior, replay: true })

  // ── restaurant + address (PostGIS) ──
  const ctx = await rpcOrThrow(sb, 'order_context', { p_restaurant: b.restaurant_id, p_address: b.address_id, p_user: user.id })
  need(ctx, 400, 'restaurant_or_address_not_found')
  need(ctx.customer_phone && String(ctx.customer_name).trim().length >= 2, 400, 'profile_incomplete')
  need(ctx.in_radius, 400, 'outside_delivery_area')
  const now = new Date()
  let when = now
  if (b.scheduled_for) {
    when = new Date(b.scheduled_for)
    need(!isNaN(when.getTime()), 400, 'invalid_schedule')
    need(when.getTime() >= now.getTime() + 30 * 60_000 && when.getTime() <= now.getTime() + 2 * 86400_000, 400, 'schedule_out_of_range')
    need(isOpenAt(ctx.hours as Hours, (ctx.holidays ?? []) as string[], when), 400, 'restaurant_closed_at_that_time')
    const { data: r } = await sb.from('restaurants').select('is_paused').eq('id', b.restaurant_id).single()
    need(!r?.is_paused, 400, 'restaurant_not_accepting')
    need(await rpcOrThrow(sb, 'restaurant_has_rider', { p_restaurant: b.restaurant_id }), 400, 'restaurant_not_accepting')
  } else {
    need(ctx.accepting, 400, 'restaurant_not_accepting')
  }

  // ── items, variants, add-ons from the database (client prices are ignored) ──
  const ids = [...new Set(b.lines.map((l: any) => l.item_id))] as string[]
  need(ids.every((i) => UUID.test(i)), 400, 'invalid_request')
  const { data: items } = await sb.from('menu_items')
    .select('id, name, base_price, in_stock, available_from, available_to, restaurant_id, item_variants(id, name, price), item_addons(id, name, price, max_qty)')
    .in('id', ids).eq('restaurant_id', b.restaurant_id)
  const byId = new Map((items ?? []).map((i: any) => [i.id, i]))

  const priceLines: PriceLine[] = []
  const orderItems: any[] = []
  for (const l of b.lines) {
    const it: any = byId.get(l.item_id)
    need(it, 400, 'item_not_found')
    need(it.in_stock, 409, `item_out_of_stock:${it.name}`)
    need(availableAt(it.available_from, it.available_to, when), 409, `item_not_available_now:${it.name}`)
    need(Number.isInteger(l.qty) && l.qty >= 1 && l.qty <= 50, 400, 'invalid_quantity')
    let unit = it.base_price, variantName: string | null = null
    if (it.item_variants.length) {
      const v = it.item_variants.find((v: any) => v.id === l.variant_id)
      need(v, 400, `choose_a_size:${it.name}`)
      unit = v.price; variantName = v.name
    }
    const addons: { id: string; name: string; price: number; qty: number }[] = []
    for (const a of l.addons ?? []) {
      const ad = it.item_addons.find((x: any) => x.id === a.id)
      need(ad, 400, 'addon_not_found')
      need(Number.isInteger(a.qty) && a.qty >= 1 && a.qty <= ad.max_qty, 400, 'invalid_addon_quantity')
      addons.push({ id: ad.id, name: ad.name, price: ad.price, qty: a.qty })
    }
    const pl: PriceLine = { unitPrice: unit, qty: l.qty, addons: addons.map((a) => ({ price: a.price, qty: a.qty })) }
    priceLines.push(pl)
    const u = lineUnit(pl)
    orderItems.push({
      item_id: it.id, name: it.name, variant_name: variantName, addons,
      spice_level: ['mild', 'medium', 'hot'].includes(l.spice_level) ? l.spice_level : null,
      instructions: String(l.instructions ?? '').slice(0, 200), qty: l.qty, unit_price: u, line_total: u * l.qty,
    })
  }

  // ── fees, promo, credit ──
  const [{ data: fees }, { data: rest }] = await Promise.all([
    sb.from('fee_settings').select('*').eq('id', 1).single(),
    sb.from('restaurants').select('free_delivery').eq('id', b.restaurant_id).single(),
  ])
  let promo = null, promoId: string | null = null
  if (b.promo_code) {
    const p = await rpcOrThrow(sb, 'validate_promo', { p_code: String(b.promo_code).toUpperCase().slice(0, 30), p_restaurant: b.restaurant_id, p_user: user.id })
    need(p?.ok, 400, `promo_${p?.reason ?? 'invalid'}`)
    promo = { kind: p.kind, value: p.value, max_discount: p.max_discount, min_order: p.min_order }
    promoId = p.id
  }
  const f = fees as FeeSettings & { commission_marketplace_pct: number; commission_own_delivery_pct: number }
  const price = priceOrder({
    lines: priceLines, fees: { ...f, delivery_included_km: Number(f.delivery_included_km) }, distanceKm: Number(ctx.distance_km),
    restaurantMinOrder: ctx.min_order, freeDelivery: !!rest?.free_delivery, promo, creditAvailable: ctx.credit_balance, useCredit: !!b.use_credit,
  })
  need(price.meetsMinimum, 400, `below_minimum_order:${price.minOrder}`)
  if (promo && b.promo_code) need(price.discount > 0, 400, 'promo_min_order_not_met')

  // ── write (atomic in Postgres: order + items + credit + promo redemption) ──
  const order = await rpcOrThrow(sb, 'create_order', { p: {
    customer_id: user.id, restaurant_id: b.restaurant_id, address_id: b.address_id,
    customer_name: ctx.customer_name, customer_phone: ctx.customer_phone,
    delivery_line: ctx.address_line, delivery_landmark: ctx.landmark, delivery_area: ctx.area, lat: ctx.lat, lng: ctx.lng,
    distance_km: ctx.distance_km, payment_method: 'cod',
    subtotal: price.subtotal, delivery_fee: price.deliveryFee, platform_fee: price.platformFee, discount: price.discount,
    credit_used: price.creditUsed, total: price.total,
    commission_pct: ctx.plan === 'marketplace' ? f.commission_marketplace_pct : f.commission_own_delivery_pct,
    promo_code_id: promoId, note_restaurant: String(b.note_restaurant ?? '').slice(0, 300), note_rider: String(b.note_rider ?? '').slice(0, 300),
    scheduled_for: b.scheduled_for ?? null, prep_time_min: ctx.prep_time_min, idempotency_key: b.idempotency_key, items: orderItems,
  } })

  await notify(await staffIds(b.restaurant_id), `New order ${order.code}`, `${orderItems.length} item(s) · Rs ${order.total}`,
    { order_id: order.id, type: 'new_order' }, { sound: 'new_order.wav' })
  return json({ order })
}))
