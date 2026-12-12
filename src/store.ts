/**
 * EON demo store
 * ─────────────
 * One plain JS state object shared by every window/tab of the demo.
 *  • update(fn) clones the state, lets fn mutate the clone, then commits it.
 *  • commit() saves to localStorage and posts to a BroadcastChannel, so every
 *    other open window receives the new state instantly (storage event = fallback).
 *  • Last-writer-wins by `updatedAt`.
 *  • The autopilot is a list of STEPS. Only the window that pressed "Run" (the
 *    leader) owns the timer; everyone else just renders the synced state.
 *  • Rider movement is NOT streamed. We sync only `drive.startedAt` and every
 *    window computes progress locally per frame → smooth 60fps, near-zero traffic.
 */
import { useEffect, useState, useSyncExternalStore } from 'react'
import type { CustomerScreen, Order, Payment, Plan, RiderStatus } from './types'
import { MENU } from './data/menu'
import { makePastOrders } from './data/orders'

export interface Trip { id: string; area: string; amount: number; at: number }
export interface State {
  v: 1
  plan: Plan
  commission: number
  orders: Order[]
  activeId: string | null
  menu: Record<string, { price: number; inStock: boolean }>
  riderStatus: Record<string, RiderStatus>
  riderDeliveries: Record<string, number>
  earnings: { today: number; week: number; month: number }
  riderOnline: boolean
  riderEarnToday: number
  riderTrips: Trip[]
  cart: Record<string, number>
  customerScreen: CustomerScreen
  payment: Payment
  address: string
  demo: { running: boolean; step: number; leader: string | null }
  updatedAt: number
}

const KEY = 'eon-demo-state-v1'
export const TAB_ID = Math.random().toString(36).slice(2, 10)
export const DRIVE_MS = 22_000
export const RIDER_FEE = 120
export const DELIVERY_FEE = 70

function initialState(plan: Plan = 'paid', commission = 10): State {
  const now = Date.now()
  const menu: State['menu'] = {}
  MENU.forEach((m) => (menu[m.id] = { price: m.price, inStock: m.id !== 'white-handi' }))
  return {
    v: 1, plan, commission,
    orders: makePastOrders(now),
    activeId: null, menu,
    riderStatus: { r1: 'online', r2: 'online', r3: 'offline', r4: 'delivery' },
    riderDeliveries: { r1: 6, r2: 4, r3: 0, r4: 5 },
    earnings: { today: 18450, week: 143550, month: 512800 },
    riderOnline: true,
    riderEarnToday: 720,
    riderTrips: [
      { id: 'EON-2398', area: 'Civil Lines', amount: 120, at: now - 50 * 60_000 },
      { id: 'EON-2395', area: 'Railway Road', amount: 120, at: now - 130 * 60_000 },
      { id: 'EON-2391', area: 'Sadar Bazaar', amount: 120, at: now - 210 * 60_000 },
    ],
    cart: {},
    customerScreen: plan === 'free' ? 'link' : 'home',
    payment: 'cod', address: 'Model Town',
    demo: { running: false, step: 0, leader: null },
    updatedAt: now,
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      if (s.v === 1) {
        if (s.demo.running && Date.now() - s.updatedAt > 60_000) s.demo.running = false
        return s
      }
    }
  } catch { /* ignore */ }
  return initialState()
}

let state: State = load()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

let bc: BroadcastChannel | null = null
try { bc = new BroadcastChannel('eon-demo') } catch { bc = null }

function receive(s: State) {
  if (!s || s.v !== 1 || s.updatedAt < state.updatedAt) return
  state = s
  emit()
}
bc?.addEventListener('message', (e) => { if (e.data?.from !== TAB_ID) receive(e.data.state) })
window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { receive(JSON.parse(e.newValue)) } catch { /* ignore */ } } })

function commit(next: State) {
  next.updatedAt = Date.now()
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  try { bc?.postMessage({ from: TAB_ID, state: next }) } catch { /* ignore */ }
  emit()
}

export function update(fn: (d: State) => void) {
  const d = structuredClone(state)
  fn(d)
  commit(d)
}
export const getState = () => state
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/* ───────────── hooks ───────────── */
export const useStore = () => useSyncExternalStore(subscribe, () => state)
export function useActiveOrder() {
  const s = useStore()
  return s.orders.find((o) => o.id === s.activeId) ?? null
}
export function driveProgress(o: Order, now = Date.now()) {
  if (o.drive.startedAt == null) return o.drive.frozen
  return Math.min(1, Math.max(0, (now - o.drive.startedAt) / o.drive.duration))
}
/** Re-renders every animation frame while `active` is true. */
export function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    let raf = 0
    const f = () => { setNow(Date.now()); raf = requestAnimationFrame(f) }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [active])
  return now
}
export function useDriveProgress(o: Order | null) {
  const moving = !!o && o.drive.startedAt != null && driveProgress(o) < 1
  const now = useNow(moving)
  return o ? driveProgress(o, now) : 0
}

/* ───────────── mutations (pure on a draft) ───────────── */
const find = (d: State, id: string | null) => d.orders.find((o) => o.id === id)

function placeFromCart(d: State, customer = 'Ahmed Raza') {
  const items = Object.entries(d.cart).filter(([, q]) => q > 0).map(([id, qty]) => {
    const m = MENU.find((x) => x.id === id)!
    return { id, name: m.name, qty, price: d.menu[id]?.price ?? m.price }
  })
  if (!items.length) return
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0)
  const o: Order = {
    id: `EON-${2401 + d.orders.length - 15}`,
    customer, area: d.address, phone: '0300 4521987', items, payment: d.payment,
    subtotal, deliveryFee: DELIVERY_FEE, total: subtotal + DELIVERY_FEE,
    status: 'new', riderId: null, riderStage: 'none', createdAt: Date.now(),
    rating: null, tags: [], source: d.plan === 'paid' ? 'marketplace' : 'link',
    drive: { startedAt: null, frozen: 0, duration: DRIVE_MS },
  }
  d.orders.unshift(o)
  d.activeId = o.id
  d.cart = {}
  d.customerScreen = 'tracking'
}
function mAssign(d: State, o: Order, riderId: string) {
  o.riderId = riderId
  o.riderStage = 'requested'
  d.activeId = o.id
}
function mRiderAccept(d: State, o: Order) {
  o.riderStage = 'accepted'
  if (o.riderId && o.riderId !== 'fleet') d.riderStatus[o.riderId] = 'delivery'
}
function mPickup(o: Order) {
  o.status = 'out'
  o.riderStage = 'pickedup'
  o.drive = { startedAt: Date.now(), frozen: 0, duration: DRIVE_MS }
}
function mArrive(o: Order) {
  o.riderStage = 'arrived'
  o.drive = { ...o.drive, startedAt: null, frozen: 1 }
}
function mDeliver(d: State, o: Order) {
  if (o.status === 'delivered') return
  o.status = 'delivered'
  o.riderStage = 'delivered'
  o.drive = { ...o.drive, startedAt: null, frozen: 1 }
  d.earnings.today += o.subtotal
  d.earnings.week += o.subtotal
  d.earnings.month += o.subtotal
  d.riderEarnToday += RIDER_FEE
  d.riderTrips.unshift({ id: o.id, area: o.area, amount: RIDER_FEE, at: Date.now() })
  if (o.riderId && o.riderId !== 'fleet') {
    d.riderDeliveries[o.riderId] = (d.riderDeliveries[o.riderId] ?? 0) + 1
    d.riderStatus[o.riderId] = 'online'
  }
  d.customerScreen = 'rating'
}

/* ───────────── public actions (manual clicks) ───────────── */
const onActive = (fn: (d: State, o: Order) => void) => update((d) => { const o = find(d, d.activeId); if (o) fn(d, o) })
const onOrder = (id: string, fn: (d: State, o: Order) => void) => update((d) => { const o = find(d, id); if (o) fn(d, o) })

export const actions = {
  setPlan: (p: Plan) => update((d) => {
    d.plan = p
    if (!['tracking', 'rating', 'checkout'].includes(d.customerScreen)) d.customerScreen = p === 'free' ? 'link' : 'home'
  }),
  setCommission: (n: number) => update((d) => { d.commission = Math.max(0, Math.min(40, n || 0)) }),
  setScreen: (s: CustomerScreen) => update((d) => { d.customerScreen = s }),
  addToCart: (id: string, delta: number) => update((d) => {
    const q = Math.max(0, (d.cart[id] ?? 0) + delta)
    if (q === 0) delete d.cart[id]; else d.cart[id] = q
  }),
  setPayment: (p: Payment) => update((d) => { d.payment = p }),
  setAddress: (a: string) => update((d) => { d.address = a }),
  placeOrder: () => update((d) => placeFromCart(d)),
  accept: (id: string) => onOrder(id, (_, o) => { o.status = 'preparing' }),
  reject: (id: string) => onOrder(id, (_, o) => { o.status = 'rejected' }),
  ready: (id: string) => onOrder(id, (_, o) => { o.status = 'ready' }),
  assign: (id: string, riderId: string) => onOrder(id, (d, o) => mAssign(d, o, riderId)),
  open: (id: string) => update((d) => { d.activeId = id }),
  riderAccept: () => onActive(mRiderAccept),
  riderDecline: () => onActive((_, o) => { o.riderStage = 'none'; o.riderId = null }),
  pickup: () => onActive((_, o) => mPickup(o)),
  arrive: () => onActive((_, o) => mArrive(o)),
  deliver: () => onActive(mDeliver),
  rate: (stars: number, tags: string[]) => onActive((_, o) => { o.rating = stars; o.tags = tags }),
  toggleStock: (id: string) => update((d) => { d.menu[id].inStock = !d.menu[id].inStock }),
  setPrice: (id: string, p: number) => update((d) => { d.menu[id].price = Math.max(0, Math.round(p || 0)) }),
  setRiderOnline: (b: boolean) => update((d) => { d.riderOnline = b; d.riderStatus.r1 = b ? 'online' : 'offline' }),
}

/* ───────────── autopilot ───────────── */
export interface Step { label: string; wait: number; run: (d: State) => void }
const act = (d: State, fn: (o: Order) => void) => { const o = find(d, d.activeId); if (o) fn(o) }

export const STEPS: Step[] = [
  { label: 'Customer opens Shahi Karahi House, adds Chicken Karahi + 4 Naan', wait: 3200, run: (d) => {
    d.cart = { 'chicken-karahi-full': 1, naan: 4 }
    d.customerScreen = d.plan === 'free' ? 'link' : 'restaurant'
  } },
  { label: 'Checkout — Cash on Delivery to Model Town', wait: 2800, run: (d) => {
    d.payment = 'cod'; d.address = 'Model Town'; d.customerScreen = 'checkout'
  } },
  { label: 'Order placed — lands on the restaurant board', wait: 4000, run: (d) => placeFromCart(d) },
  { label: 'Restaurant accepts — kitchen starts preparing', wait: 5000, run: (d) => act(d, (o) => { o.status = 'preparing' }) },
  { label: 'Karahi ready — rider request sent', wait: 4500, run: (d) => act(d, (o) => { o.status = 'ready'; mAssign(d, o, 'r1') }) },
  { label: 'Rider Bilal accepts the trip', wait: 3500, run: (d) => act(d, (o) => mRiderAccept(d, o)) },
  { label: 'Picked up — customer watches the rider live', wait: DRIVE_MS, run: (d) => act(d, mPickup) },
  { label: 'Rider arrived at Model Town', wait: 3000, run: (d) => act(d, mArrive) },
  { label: 'Delivered — cash collected, earnings updated', wait: 4500, run: (d) => act(d, (o) => mDeliver(d, o)) },
  { label: 'Customer rates 5★ — "Garam khana, fast delivery"', wait: 0, run: (d) => act(d, (o) => { o.rating = 5; o.tags = ['Garam khana', 'Fast delivery'] }) },
]

let timer: number | undefined
function runStep(i: number) {
  update((d) => {
    const st = STEPS[i]
    if (!st) return
    st.run(d)
    d.demo.step = i + 1
    if (i + 1 >= STEPS.length) d.demo.running = false
  })
}
function schedule(ms: number) { window.clearTimeout(timer); timer = window.setTimeout(tick, ms) }
function tick() {
  timer = undefined
  const s = state
  if (!s.demo.running || s.demo.leader !== TAB_ID) return
  const i = s.demo.step
  if (i >= STEPS.length) { update((d) => { d.demo.running = false }); return }
  runStep(i)
  if (state.demo.running) schedule(STEPS[i].wait)
}

export const demo = {
  start() {
    if (state.demo.step >= STEPS.length) commit(initialState(state.plan, state.commission))
    let resumeMs = 600
    update((d) => {
      d.demo.running = true
      d.demo.leader = TAB_ID
      const o = find(d, d.activeId)
      if (o && o.riderStage === 'pickedup' && o.drive.startedAt == null && o.drive.frozen < 1) {
        o.drive.startedAt = Date.now() - o.drive.frozen * o.drive.duration
        resumeMs = (1 - o.drive.frozen) * o.drive.duration
      }
    })
    schedule(resumeMs)
  },
  pause() {
    window.clearTimeout(timer)
    update((d) => {
      d.demo.running = false
      const o = find(d, d.activeId)
      if (o && o.drive.startedAt != null && o.riderStage === 'pickedup') { o.drive.frozen = driveProgress(o); o.drive.startedAt = null }
    })
  },
  next() {
    window.clearTimeout(timer)
    const i = state.demo.step
    if (i >= STEPS.length) return
    runStep(i)
    if (state.demo.running) { update((d) => { d.demo.leader = TAB_ID }); schedule(STEPS[i].wait) }
  },
  reset() {
    window.clearTimeout(timer)
    commit(initialState(state.plan, state.commission))
  },
}
