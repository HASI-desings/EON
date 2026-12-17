import { ErrorBoundary } from './components/ErrorBoundary'
import { Aurora, OrbitMark, SplitText, DialogHost } from '@eon/ui/web'
import { BarChart3, Bike, CircleAlert, Clock, Flame, PauseCircle, Wallet, ClipboardList, LifeBuoy, LogOut, Settings as Cog, Star, UtensilsCrossed, Users, WifiOff } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { errorText, rpc, sb, useLive, useSession } from './lib/sb'
import { openSupport, waUrl } from './lib/support'
import { phoneOk } from './lib/validate'
import { Login } from './pages/Login'
import { Orders } from './pages/Orders'
import { Riders } from './pages/Riders'
import { Menu } from './pages/Menu'
import { Reviews } from './pages/Reviews'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'
import { Setup } from './pages/Setup'
import { Paywall } from './pages/Paywall'

export type Restaurant = Record<string, any> & { id: string; name: string; status: string; plan: string; setup_complete: boolean }
type Ctx = { r: Restaurant; role: 'owner' | 'manager' | 'cashier'; reload: () => Promise<void>; online: boolean }
const RestaurantCtx = createContext<Ctx>(null!)
export const useRestaurant = () => useContext(RestaurantCtx)

const PAGES = [
  { id: 'orders', label: 'Orders', icon: ClipboardList, el: Orders },
  { id: 'riders', label: 'Riders', icon: Users, el: Riders },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed, el: Menu },
  { id: 'reviews', label: 'Reviews', icon: Star, el: Reviews },
  { id: 'reports', label: 'Reports', icon: BarChart3, el: Reports },
  { id: 'settings', label: 'Settings', icon: Cog, el: Settings },
] as const

export function App() {
  const session = useSession()
  if (session === undefined) return <Splash />
  if (!session) return <Login />
  return <Authed userId={session.user.id} />
}

function Splash() {
  return <div className="login"><Aurora /><div style={{ position: 'relative' }}><OrbitMark size={64} /></div></div>
}

function Authed({ userId }: { userId: string }) {
  const [state, setState] = useState<{ r: Restaurant; role: Ctx['role'] } | null | 'none'>(null)
  const [page, setPage] = useState<(typeof PAGES)[number]['id']>('orders')
  const [online, setOnline] = useState(navigator.onLine)
  const [newCount, setNewCount] = useState(0)

  const load = useCallback(async () => {
    const { data } = await sb.from('restaurant_staff').select('role, restaurants(*)').eq('user_id', userId).limit(1).maybeSingle()
    setState(data?.restaurants ? { r: data.restaurants as unknown as Restaurant, role: data.role } : 'none')
  }, [userId])
  useEffect(() => { load() }, [load])
  // Live: approval, plan changes, staff removal etc. show up without a refresh.
  const rid = state && state !== 'none' ? state.r.id : null
  useLive(['restaurants'], load, rid ? `id=eq.${rid}` : undefined)
  useLive(['restaurant_staff'], load, `user_id=eq.${userId}`)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    addEventListener('online', on); addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])

  if (state === null) return <Splash />
  if (state === 'none') return (
    <div className="login"><Aurora /><div className="card" style={{ padding: 28, maxWidth: 420, position: 'relative' }}>
      <h2>No restaurant on this account</h2><p className="muted">This login is not linked to a restaurant. Ask the owner to add you as staff.</p>
      <button className="btn btn-ghost" onClick={() => sb.auth.signOut()}>Sign out</button></div></div>)

  const ctx: Ctx = { r: state.r, role: state.role, reload: load, online }
  if (!state.r.setup_complete && state.role === 'owner') return <RestaurantCtx.Provider value={ctx}><Setup /></RestaurantCtx.Provider>
  // Paywall: everything stays locked until EON's activation code is redeemed (checked in the database).
  if (state.r.status === 'pending' && state.role === 'owner') return <RestaurantCtx.Provider value={ctx}><Paywall /></RestaurantCtx.Provider>
  if (state.r.status !== 'approved') return (
    <div className="login"><Aurora /><div className="card" style={{ padding: 28, maxWidth: 440, position: 'relative' }}>
      <h2 style={{ marginTop: 0 }}>{state.r.status === 'pending' ? `${state.r.name} isn’t active yet` : `${state.r.name} is ${state.r.status}`}</h2>
      <p className="muted">{state.r.status === 'pending' ? 'The owner needs to activate the restaurant with a code from EON.' : 'Please contact EON support to get your restaurant back online.'}</p>
      <div className="row"><button className="btn btn-primary" onClick={() => openSupport(state.r.name)}><LifeBuoy size={16} aria-hidden /> Reach Support</button>
        <button className="btn btn-ghost" onClick={() => sb.auth.signOut()}>Sign out</button></div></div></div>)
  const Page = PAGES.find((p) => p.id === page)!.el
  const visible = PAGES.filter((p) => state.role !== 'cashier' || ['orders', 'reviews'].includes(p.id))

  return (
    <RestaurantCtx.Provider value={ctx}>
      <div className="shell">
        <aside className="side">
          <div className="brand"><OrbitMark size={30} /> EON <span style={{ color: '#FFB27A', fontWeight: 600 }}>Kitchen</span></div>
          {visible.map((p) => (
            <button key={p.id} className={`nav ${page === p.id ? 'on' : ''}`} onClick={() => setPage(p.id)} aria-current={page === p.id}>
              <p.icon size={18} aria-hidden /> {p.label}
              {p.id === 'orders' && newCount > 0 && <span className="count" aria-label={`${newCount} new`}>{newCount}</span>}
            </button>))}
          <div style={{ marginTop: 'auto', padding: 8, fontSize: 13, color: 'var(--ink-soft)' }}>
            <div style={{ color: 'var(--ink)', fontWeight: 700 }}>{state.r.name}</div>
            <div style={{ textTransform: 'capitalize' }}>{state.role} · {state.r.plan === 'marketplace' ? 'Marketplace' : 'Own delivery'}</div>
          </div>
          <button className="nav" onClick={() => openSupport(state.r.name)}><LifeBuoy size={18} aria-hidden /> Reach Support</button>
          <button className="nav" onClick={() => sb.auth.signOut()}><LogOut size={18} aria-hidden /> Sign out</button>
        </aside>
        <main className="main">
          <DialogHost />
          {!online && <div className="offline" role="status"><WifiOff size={16} aria-hidden /> Offline — showing the last known orders. We will re-sync automatically.</div>}
          {!phoneOk(state.r.phone) && page !== 'settings' && <div className="offline" role="alert" style={{ background: 'var(--coral-tint)', color: '#8E1B1F' }}>
            <CircleAlert size={16} aria-hidden /> Your phone number is missing or wrong, so riders and customers can’t call you.
            <button className="btn btn-sm btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => setPage('settings')}>Fix in Settings</button></div>}
          <ErrorBoundary><PaymentReminder /></ErrorBoundary>
          <ErrorBoundary><Readiness go={setPage} page={page} /></ErrorBoundary>
          <ErrorBoundary resetKey={page}><Page onNewCount={setNewCount} /></ErrorBoundary>
        </main>
      </div>
    </RestaurantCtx.Provider>
  )
}

export const PageHead = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="top"><h1><SplitText text={title} /></h1><div className="row" style={{ marginLeft: 'auto' }}>{children}</div></div>
)

type Ready = { accepting: boolean; paused: boolean; busy: boolean; open_now: boolean; riders_added: number; riders_joined: number }

/** Says in plain words why customers can't order right now — and offers the fix — instead of them silently seeing "Busy". */
function Readiness({ go, page }: { go: (p: (typeof PAGES)[number]['id']) => void; page: string }) {
  const { r, role } = useRestaurant()
  const [s, setS] = useState<Ready | null>(null), [working, setWorking] = useState(false), [err, setErr] = useState('')
  const load = useCallback(async () => { try { setS(await rpc('restaurant_readiness', { p_restaurant: r.id })) } catch { /* keep the last answer */ } }, [r.id])
  useEffect(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t) }, [load, r.updated_at])
  useLive(['riders'], load, `restaurant_id=eq.${r.id}`)
  if (!s) return null
  async function flag(p: { p_busy?: boolean; p_paused?: boolean }) {
    setWorking(true); setErr('')
    try { await rpc('set_restaurant_flags', { p_restaurant: r.id, p_busy: p.p_busy ?? null, p_paused: p.p_paused ?? null }); await load() }
    catch (e) { setErr(errorText(e)) } finally { setWorking(false) }
  }
  const canManage = role !== 'cashier'
  let icon = CircleAlert, text = '', action: React.ReactNode = null
  if (s.paused) {
    icon = PauseCircle; text = 'New orders are paused — customers can’t see your restaurant.'
    action = <button className="btn btn-sm btn-primary" disabled={working} onClick={() => flag({ p_paused: false })}>{working ? 'Resuming…' : 'Resume orders'}</button>
  } else if (s.riders_joined === 0) {
    icon = Bike
    text = s.riders_added === 0
      ? 'Customers can’t order yet: add a rider. Every order needs one of your riders to deliver it.'
      : 'Customers can’t order yet: your rider hasn’t joined. Ask them to open the EON Rider app and enter the join code.'
    action = canManage && page !== 'riders' ? <button className="btn btn-sm btn-primary" onClick={() => go('riders')}>{s.riders_added === 0 ? 'Add a rider' : 'See join code'}</button> : null
  } else if (!s.open_now) {
    icon = Clock; text = 'You’re closed right now by your opening hours, so customers can’t order.'
    action = role === 'owner' && page !== 'settings' ? <button className="btn btn-sm btn-ghost" onClick={() => go('settings')}>Opening hours</button> : null
  } else if (s.busy) {
    icon = Flame; text = 'Busy mode is on — customers see “Busy” and longer delivery times. Orders still come in.'
    action = <button className="btn btn-sm btn-ghost" disabled={working} onClick={() => flag({ p_busy: false })}>{working ? 'Turning off…' : 'Turn off'}</button>
  } else return null
  const Icon = icon, blocking = !s.accepting
  return (
    <div className="offline" role={blocking ? 'alert' : 'status'} style={blocking ? { background: 'var(--coral-tint)', color: '#8E1B1F' } : { background: 'var(--saffron-tint)', color: '#7A3B00' }}>
      <Icon size={16} aria-hidden /> <span>{err || text}</span>
      {action && <span style={{ marginLeft: 'auto' }}>{action}</span>}
    </div>
  )
}

type Due = { id: string; kind: 'registration' | 'monthly' | 'platform_fee'; period: string; amount: number; due_on: string; overdue: boolean }
type Dues = { due: Due[]; due_total: number; payment_method: 'bank' | 'wallet' | null; payment_details: string | null }
const DUE_LABEL = { registration: 'Registration fee', monthly: 'Monthly fee', platform_fee: 'Platform fees' } as const
const dueName = (d: Due) => `${DUE_LABEL[d.kind]}${d.kind === 'registration' ? '' : ` · ${new Date(`${d.period}T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`}`

/**
 * Unpaid fees. Stays on every page of this restaurant's app — for owners, managers and cashiers — until EON marks
 * the payment as received in the admin panel (then it disappears live). Other restaurants never see it.
 */
function PaymentReminder() {
  const { r } = useRestaurant()
  const [d, setD] = useState<Dues | null>(null), [open, setOpen] = useState(false)
  const load = useCallback(async () => { try { setD(await rpc('restaurant_dues', { p_restaurant: r.id })) } catch { /* keep the last answer */ } }, [r.id])
  useEffect(() => { load(); const t = setInterval(load, 5 * 60_000); return () => clearInterval(t) }, [load])
  useLive(['billing_charges'], load, `restaurant_id=eq.${r.id}`)
  // once per app start, overdue money also opens as a pop-up so it can't be missed
  useEffect(() => { if (d?.due.some((x) => x.overdue) && !sessionStorage.getItem('eon-dues-seen')) { setOpen(true); sessionStorage.setItem('eon-dues-seen', '1') } }, [d])
  if (!d || !d.due.length) return null
  const overdue = d.due.some((x) => x.overdue)
  const rs = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`
  const how = d.payment_method === 'wallet' ? 'JazzCash / Easypaisa' : d.payment_method === 'bank' ? 'bank transfer' : ''
  const receipt = () => window.open(waUrl(`Assalam o Alaikum! ${r.name} has paid ${rs(d.due_total)} for: ${d.due.map(dueName).join(', ')}. Sending the receipt.`), '_blank')
  return (
    <>
      <div className="offline" role="alert" style={{ background: overdue ? 'var(--coral-tint)' : 'var(--saffron-tint)', color: overdue ? '#8E1B1F' : '#7A3B00', flexWrap: 'wrap' }}>
        <Wallet size={16} aria-hidden />
        <span><b>{overdue ? 'Payment overdue' : 'Payment due'}: {rs(d.due_total)}</b> — {d.due.map(dueName).join(', ')}.{overdue ? ' Pay now to stay visible to customers.' : ''}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button className="btn btn-sm btn-ghost" onClick={() => setOpen(true)}>Details</button>
          <button className="btn btn-sm btn-primary" onClick={receipt}>Send receipt</button>
        </span>
      </div>
      {open && <div className="eon-dialog-bg" role="presentation" onClick={() => setOpen(false)}>
        <div className="eon-dialog card" role="dialog" aria-label="Payment due" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
          <h2 style={{ marginTop: 0 }}>{overdue ? 'Payment overdue' : 'Payment due'}</h2>
          <table className="t"><tbody>{d.due.map((x) => <tr key={x.id}><td>{dueName(x)}<div className="muted" style={{ fontSize: 12 }}>Due {new Date(`${x.due_on}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div></td><td className="tabular" style={{ textAlign: 'right' }}>{rs(x.amount)}</td></tr>)}
            <tr><td><b>Total</b></td><td className="tabular" style={{ textAlign: 'right' }}><b>{rs(d.due_total)}</b></td></tr></tbody></table>
          {how && <p className="muted" style={{ marginBottom: 0 }}>Pay by {how}{d.payment_details ? `: ${d.payment_details}` : ''}.</p>}
          <p className="muted">After paying, send the receipt. This reminder goes away as soon as the payment is confirmed.</p>
          <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>Later</button>
            <button className="btn btn-primary" onClick={receipt}>Send receipt on WhatsApp</button>
          </div>
        </div>
      </div>}
    </>
  )
}
