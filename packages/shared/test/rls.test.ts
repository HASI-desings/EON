/**
 * LIVE backend test — runs against the real Supabase project (needs the root .env).
 * Drives the deployed edge functions + RLS through the golden path and the nasty cases:
 * isolation between customers/restaurants, direct-write attempts, double-tap idempotency,
 * single-use rider codes, out-of-stock, reject, cancel rules and revoking a rider.
 * Run: pnpm test:rls
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { beforeAll, describe, expect, it } from 'vitest'
import { findRestaurants, type FinderItem, type FinderRestaurant } from '../src'

const env = Object.fromEntries(readFileSync(resolve(__dirname, '../../../.env'), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const URL = process.env.SUPABASE_URL ?? env.VITE_SUPABASE_URL
const KEY = process.env.SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY
const mk = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })

async function fn(sb: SupabaseClient, name: string, body: unknown) {
  const { data: s } = await sb.auth.getSession()
  const r = await fetch(`${URL}/functions/v1/${name}`, {
    method: 'POST', body: JSON.stringify(body),
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...(s.session ? { Authorization: `Bearer ${s.session.access_token}` } : {}) },
  })
  return { status: r.status, body: await r.json() as any }
}
async function phoneLogin(phone: string) {
  const sb = mk()
  const r = await fn(sb, 'otp-login', { phone, code: '123456' })
  expect(r.status, JSON.stringify(r.body)).toBe(200)
  await sb.auth.setSession(r.body.session)
  return sb
}
async function emailLogin(email: string, password: string) {
  const sb = mk()
  const { error } = await sb.auth.signInWithPassword({ email, password })
  expect(error).toBeNull()
  return sb
}
const uid = async (sb: SupabaseClient) => (await sb.auth.getUser()).data.user!.id
const key = () => `t-${crypto.randomUUID()}`

let ahmed: SupabaseClient, ayesha: SupabaseClient, owner: SupabaseClient, otherOwner: SupabaseClient, guest: SupabaseClient
let rid: string, addressId: string, burger: any, fries: any

beforeAll(async () => {
  guest = mk()
  ahmed = await phoneLogin('0300 1000000')
  ayesha = await phoneLogin('0300 1001111')
  owner = await emailLogin('burger-junction@eon-demo.pk', 'EonDemo#2026')
  otherOwner = await emailLogin('shawarma-point@eon-demo.pk', 'EonDemo#2026')
  const { data: r } = await guest.from('restaurants').select('id').eq('slug', 'burger-junction').single()
  rid = r!.id
  const { data: a } = await ahmed.from('addresses').select('id').limit(1).single()
  addressId = a!.id
  const { data: items } = await guest.from('menu_items').select('id, name, base_price, item_addons(id, price)').eq('restaurant_id', rid)
  burger = items!.find((i) => i.name === 'Classic Chicken Burger')
  fries = items!.find((i) => i.name === 'Loaded Fries')
  await owner.rpc('set_item_stock', { p_item: fries.id, p_in_stock: true })
}, 60_000)

const orderBody = (lines: any[], k = key()) => ({ restaurant_id: rid, address_id: addressId, payment_method: 'cod', idempotency_key: k, lines, note_restaurant: 'automated test' })

describe('RLS isolation', () => {
  it('guests see approved restaurants and menus but no private data', async () => {
    expect((await guest.from('restaurants').select('id')).data!.length).toBeGreaterThanOrEqual(10)
    expect((await guest.from('orders').select('id')).data).toEqual([])
    expect((await guest.from('profiles').select('id')).data).toEqual([])
    expect((await guest.from('addresses').select('id')).data).toEqual([])
  })
  it('customers only see their own profile, addresses and orders', async () => {
    const me = await uid(ahmed)
    const profs = (await ahmed.from('profiles').select('id')).data!
    expect(profs.map((p) => p.id)).toEqual([me])
    expect((await ahmed.from('addresses').select('user_id')).data!.every((a) => a.user_id === me)).toBe(true)
    expect((await ahmed.from('orders').select('customer_id')).data!.every((o) => o.customer_id === me)).toBe(true)
  })
  it('clients cannot write orders, prices or their own role/credit directly', async () => {
    const me = await uid(ahmed)
    const ins = await ahmed.from('orders').insert({ customer_id: me, restaurant_id: rid, total: 1 } as any)
    expect(ins.error).not.toBeNull()
    const upd = await ahmed.from('profiles').update({ credit_balance: 99999 } as any).eq('id', me)
    expect(upd.error).not.toBeNull()
    const role = await ahmed.from('profiles').update({ role: 'admin' } as any).eq('id', me)
    expect(role.error).not.toBeNull()
    const price = await owner.from('menu_items').update({ base_price: 1 }).eq('id', burger.id)
    expect(price.error).not.toBeNull() // menu writes go through upsert_menu_item only
  })
  it('a customer cannot call staff RPCs', async () => {
    const r = await ahmed.rpc('add_rider', { p_restaurant: rid, p: { full_name: 'X', phone: '+923000000000', pay_type: 'salary' } })
    expect(r.error?.message).toMatch(/forbidden/)
  })
  it('admin-only RPCs refuse everyone else', async () => {
    expect((await owner.rpc('admin_stats')).error).not.toBeNull()
  })
  it('service-only RPCs are not reachable from clients', async () => {
    expect((await ahmed.rpc('create_order', { p: {} })).error).not.toBeNull()
    expect((await guest.rpc('consume_rider_code', { p_hash: 'x', p_device: 'y' })).error).not.toBeNull()
  })
})

describe('golden path through the edge functions', () => {
  let riderSb: SupabaseClient, riderId: string, orderId: string, code: string
  const device = `test-device-${crypto.randomUUID()}`

  it('owner adds a rider and gets a single-use code', async () => {
    const r = await owner.rpc('add_rider', { p_restaurant: rid, p: { full_name: 'Test Rider', phone: '+923009999999', pay_type: 'per_delivery', per_delivery_rate: 100 } })
    expect(r.error).toBeNull()
    riderId = r.data.rider_id; code = r.data.code
    expect(code).toMatch(/^EON-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/)
  })
  it('rider redeems the code (sloppy input accepted); reusing it fails', async () => {
    riderSb = mk()
    const r = await fn(riderSb, 'redeem-rider-code', { code: code.toLowerCase().replace(/-/g, ' '), device_id: device })
    expect(r.status, JSON.stringify(r.body)).toBe(200)
    await riderSb.auth.setSession(r.body.session)
    expect((await riderSb.rpc('rider_session_check', { p_device: device })).data.ok).toBe(true)
    expect((await riderSb.rpc('rider_session_check', { p_device: 'another-phone-123' })).data.reason).toBe('other_device')
    const again = await fn(mk(), 'redeem-rider-code', { code, device_id: `x-${crypto.randomUUID()}` })
    expect(again.status).toBe(400)
    expect(again.body.error).toBe('code_invalid')
  })
  it('double-tapping Place order creates exactly one order with server-side prices', async () => {
    const k = key()
    const lines = [{ item_id: burger.id, qty: 2, variant_id: null, addons: [{ id: burger.item_addons[0].id, qty: 1 }] }, { item_id: fries.id, qty: 1, variant_id: null }]
    const [a, b] = await Promise.all([fn(ahmed, 'place-order', orderBody(lines, k)), fn(ahmed, 'place-order', orderBody(lines, k))])
    expect(a.status, JSON.stringify(a.body)).toBe(200)
    expect(b.status, JSON.stringify(b.body)).toBe(200)
    expect(a.body.order.id).toBe(b.body.order.id)
    orderId = a.body.order.id
    const sub = (burger.base_price + burger.item_addons[0].price) * 2 + fries.base_price
    expect(a.body.order.subtotal).toBe(sub)
    expect(a.body.order.total).toBe(sub + a.body.order.delivery_fee + a.body.order.platform_fee - a.body.order.discount)
    const { count } = await ahmed.from('orders').select('*', { count: 'exact', head: true }).eq('idempotency_key', k)
    expect(count).toBe(1)
  })
  it('other customers and other restaurants cannot see the order', async () => {
    expect((await ayesha.from('orders').select('id').eq('id', orderId)).data).toEqual([])
    expect((await otherOwner.from('orders').select('id').eq('id', orderId)).data).toEqual([])
    expect((await owner.from('orders').select('id').eq('id', orderId)).data!.length).toBe(1)
  })
  it('rider cannot touch an order before it is assigned to them', async () => {
    expect((await riderSb.from('orders').select('id').eq('id', orderId)).data).toEqual([])
    expect((await fn(riderSb, 'update-status', { order_id: orderId, to: 'picked_up' })).status).toBe(400)
  })
  it('restaurant accepts (→ preparing), assigns the rider and marks ready', async () => {
    const acc = await fn(owner, 'update-status', { order_id: orderId, to: 'accepted', prep_time: 20 })
    expect(acc.status, JSON.stringify(acc.body)).toBe(200)
    expect(acc.body.order.status).toBe('preparing')
    expect((await fn(owner, 'assign-rider', { order_id: orderId, rider_id: riderId })).status).toBe(200)
    expect((await fn(owner, 'update-status', { order_id: orderId, to: 'ready' })).body.order.status).toBe('ready')
  })
  it('customer can no longer cancel once accepted', async () => {
    const r = await fn(ahmed, 'update-status', { order_id: orderId, to: 'cancelled' })
    expect(r.status).toBe(400)
    expect(r.body.error).toMatch(/invalid_transition/)
  })
  it('location sharing is only allowed while the order is with the rider', async () => {
    const loc = { rider_id: riderId, order_id: orderId, location: 'SRID=4326;POINT(74.875 32.101)' }
    expect((await riderSb.from('rider_locations').insert(loc)).error).not.toBeNull() // still "ready"
    expect((await fn(riderSb, 'update-status', { order_id: orderId, to: 'picked_up' })).body.order.status).toBe('picked_up')
    expect((await riderSb.from('rider_locations').insert(loc)).error).toBeNull()
    expect((await ahmed.from('rider_locations').select('id').eq('order_id', orderId)).data!.length).toBe(1)
    expect((await ayesha.from('rider_locations').select('id').eq('order_id', orderId)).data).toEqual([])
  })
  it('rider completes the delivery; events record every step', async () => {
    expect((await fn(riderSb, 'update-status', { order_id: orderId, to: 'on_the_way' })).status).toBe(200)
    expect((await fn(riderSb, 'update-status', { order_id: orderId, to: 'delivered' })).body.order.status).toBe('delivered')
    const { data: ev } = await ahmed.from('order_events').select('from_status, to_status, note').eq('order_id', orderId).order('created_at')
    expect(ev!.find((e) => e.note?.startsWith('rider_assigned'))).toBeTruthy() // timeline entry, status unchanged
    expect(ev!.filter((e) => e.from_status !== e.to_status).map((e) => e.to_status)).toEqual(['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered'])
    expect((await fn(riderSb, 'update-status', { order_id: orderId, to: 'on_the_way' })).status).toBe(400) // no going back
  })
  it('revoking the rider signs them out', async () => {
    expect((await owner.rpc('revoke_rider', { p_rider: riderId })).error).toBeNull()
    const { data: s } = await riderSb.auth.getSession()
    const { error } = await mk().auth.getUser(s.session!.access_token)
    expect(error).not.toBeNull()
  })
})

describe('edge cases', () => {
  it('out-of-stock items cannot be ordered and leave the Food Finder', async () => {
    // The Finder runs the shared ranking code on live RPC rows — exactly what the app does.
    const finder = async () => {
      const { data } = await guest.rpc('food_finder_candidates', { p_lat: 32.1014, p_lng: 74.873 })
      const items: FinderItem[] = data.map((c: any) => ({ id: c.item_id, name: c.item_name, price: c.price, image_url: c.image_url, restaurant_id: c.restaurant_id, in_stock: c.in_stock, available_now: c.available_now, dish_type_ids: c.dish_type_ids }))
      const rs = new Map<string, FinderRestaurant>()
      for (const c of data) rs.set(c.restaurant_id, { id: c.restaurant_id, name: c.restaurant_name, rating_avg: Number(c.rating_avg), rating_count: c.rating_count, eta_min: 30, distance_km: 1, delivery_fee: 60, accepting: true, delivers: true })
      return { items, restaurants: [...rs.values()] }
    }
    const friesType = (await guest.from('dish_types').select('id').eq('slug', 'fries').single()).data!.id
    const before = await finder()
    expect(findRestaurants([friesType], before.items, before.restaurants).some((r) => r.restaurant.id === rid)).toBe(true)
    await owner.rpc('set_item_stock', { p_item: fries.id, p_in_stock: false })
    try {
      const after = await finder()
      expect(after.items.find((i) => i.id === fries.id)?.in_stock).toBe(false)
      const res = findRestaurants([friesType], after.items, after.restaurants)
      expect(res.some((r) => r.items.some((i) => i.id === fries.id))).toBe(false)
      const r = await fn(ahmed, 'place-order', orderBody([{ item_id: fries.id, qty: 2, variant_id: null }]))
      expect(r.status).toBe(409)
      expect(r.body.error).toMatch(/item_out_of_stock/)
    } finally {
      await owner.rpc('set_item_stock', { p_item: fries.id, p_in_stock: true })
    }
  })
  it('customer can cancel while placed; restaurant can reject', async () => {
    const lines = [{ item_id: burger.id, qty: 1, variant_id: null }]
    const a = await fn(ahmed, 'place-order', orderBody(lines))
    expect((await fn(ahmed, 'update-status', { order_id: a.body.order.id, to: 'cancelled' })).body.order.status).toBe('cancelled')
    const b = await fn(ahmed, 'place-order', orderBody(lines))
    expect((await fn(otherOwner, 'update-status', { order_id: b.body.order.id, to: 'rejected' })).status).toBe(400)
    expect((await fn(owner, 'update-status', { order_id: b.body.order.id, to: 'rejected', note: 'Kitchen closing' })).body.order.status).toBe('rejected')
  })
  it('below-minimum, tampered quantities and foreign addresses are refused', async () => {
    const sp = (await guest.from('restaurants').select('id').eq('slug', 'shawarma-point').single()).data!.id
    const mint = (await guest.from('menu_items').select('id').eq('restaurant_id', sp).eq('name', 'Mint Margarita').single()).data!.id
    const small = await fn(ahmed, 'place-order', { ...orderBody([{ item_id: mint, qty: 1, variant_id: null }]), restaurant_id: sp })
    expect(small.body.error).toMatch(/below_minimum_order/)
    expect((await fn(ahmed, 'place-order', orderBody([{ item_id: burger.id, qty: 0, variant_id: null }]))).status).toBe(400)
    const foreign = await fn(ayesha, 'place-order', orderBody([{ item_id: burger.id, qty: 2, variant_id: null }]))
    expect(foreign.body.error).toBe('restaurant_or_address_not_found')
  })
  it('wrong OTP is refused', async () => {
    expect((await fn(mk(), 'otp-login', { phone: '03001000000', code: '111111' })).body.error).toBe('wrong_code')
  })
})
