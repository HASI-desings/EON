import { Aurora, OrbitMark, SplitText, DialogHost } from '@eon/ui/web'
import { BarChart3, CircleAlert, ClipboardList, LifeBuoy, LogOut, Settings as Cog, Star, UtensilsCrossed, Users, WifiOff } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { sb, useLive, useSession } from './lib/sb'
import { openSupport } from './lib/support'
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
          <Page onNewCount={setNewCount} />
        </main>
      </div>
    </RestaurantCtx.Provider>
  )
}

export const PageHead = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="top"><h1><SplitText text={title} /></h1><div className="row" style={{ marginLeft: 'auto' }}>{children}</div></div>
)
