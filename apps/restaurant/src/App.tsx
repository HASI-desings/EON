import { Aurora, OrbitMark, SplitText } from '@eon/ui/web'
import { BarChart3, ClipboardList, LogOut, Settings as Cog, Star, UtensilsCrossed, Users, WifiOff } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { sb, useSession } from './lib/sb'
import { Login } from './pages/Login'
import { Orders } from './pages/Orders'
import { Riders } from './pages/Riders'
import { Menu } from './pages/Menu'
import { Reviews } from './pages/Reviews'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'
import { Setup } from './pages/Setup'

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
          <div style={{ marginTop: 'auto', padding: 8, fontSize: 13, color: '#B9AA9B' }}>
            <div style={{ color: '#fff', fontWeight: 700 }}>{state.r.name}</div>
            <div style={{ textTransform: 'capitalize' }}>{state.role} · {state.r.plan === 'marketplace' ? 'Marketplace' : 'Own delivery'}</div>
          </div>
          <button className="nav" onClick={() => sb.auth.signOut()}><LogOut size={18} aria-hidden /> Sign out</button>
        </aside>
        <main className="main">
          {!online && <div className="offline" role="status"><WifiOff size={16} aria-hidden /> Offline — showing the last known orders. We will re-sync automatically.</div>}
          {state.r.status !== 'approved' && <div className="offline" role="status">Your restaurant is <b>{state.r.status}</b>. EON will approve it shortly — customers can’t see you until then.</div>}
          <Page onNewCount={setNewCount} />
        </main>
      </div>
    </RestaurantCtx.Provider>
  )
}

export const PageHead = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="top"><h1><SplitText text={title} /></h1><div className="row" style={{ marginLeft: 'auto' }}>{children}</div></div>
)
