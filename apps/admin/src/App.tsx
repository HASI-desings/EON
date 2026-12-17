import { Aurora, OrbitMark, ShinyText, SplitText } from '@eon/ui/web'
import { BadgePercent, Download, ChefHat, CircleAlert, FileClock, Gauge, Image, Map, MessageSquareWarning, Settings2, Store, Tags, LogOut, Fingerprint, ShieldCheck, KeyRound, FileSignature, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { errorText, rpc, sb, useSession } from './lib/sb'
import { Dashboard } from './pages/Dashboard'
import { Restaurants } from './pages/Restaurants'
import { Complaints } from './pages/Complaints'
import { Zones } from './pages/Zones'
import { Crud } from './pages/Crud'
import { Apps } from './pages/Apps'
import { Codes } from './pages/Codes'
import { Contracts } from './pages/Contracts'
import { Revenue } from './pages/Revenue'
import { MfaGate, Security, authErr } from './pages/Security'

const PAGES = [
  { id: 'dash', label: 'Dashboard', icon: Gauge, el: () => <Dashboard /> },
  { id: 'rest', label: 'Restaurants', icon: Store, el: () => <Restaurants /> },
  { id: 'revenue', label: 'Revenue', icon: Wallet, el: () => <Revenue /> },
  { id: 'contracts', label: 'Contracts', icon: FileSignature, el: () => <Contracts /> },
  { id: 'codes', label: 'Codes', icon: KeyRound, el: () => <Codes /> },
  { id: 'comp', label: 'Complaints', icon: MessageSquareWarning, el: () => <Complaints /> },
  { id: 'promo', label: 'Promo codes', icon: BadgePercent, el: () => <Crud table="promo_codes" title="Promo codes" order="created_at" fields={[
    { k: 'code', t: 'text', upper: true }, { k: 'kind', t: 'select', opts: ['flat', 'percent'] }, { k: 'value', t: 'number' }, { k: 'max_discount', t: 'number', nullable: true },
    { k: 'min_order', t: 'number' }, { k: 'usage_limit', t: 'number', nullable: true }, { k: 'per_user_limit', t: 'number' }, { k: 'ends_at', t: 'datetime', nullable: true }, { k: 'active', t: 'bool' }]} /> },
  { id: 'ban', label: 'Banners', icon: Image, el: () => <Crud table="banners" title="Home banners" order="sort" fields={[
    { k: 'title', t: 'text' }, { k: 'title_ur', t: 'text', nullable: true }, { k: 'subtitle', t: 'text' }, { k: 'image_url', t: 'image', nullable: true }, { k: 'bg_color', t: 'color' },
    { k: 'deeplink', t: 'text', nullable: true }, { k: 'ends_at', t: 'datetime', nullable: true }, { k: 'sort', t: 'number' }, { k: 'active', t: 'bool' }]} /> },
  { id: 'feat', label: 'Featured slots', icon: ChefHat, el: () => <Crud table="featured_slots" title="Featured slots" order="starts_at" fields={[
    { k: 'restaurant_id', t: 'restaurant' }, { k: 'starts_at', t: 'datetime' }, { k: 'ends_at', t: 'datetime' }]} /> },
  { id: 'tax', label: 'Food Finder', icon: Tags, el: () => <Crud table="dish_types" title="Food Finder dish types" order="sort" fields={[
    { k: 'group_id', t: 'select', opts: ['fast_food', 'desi', 'dessert'] }, { k: 'slug', t: 'text' }, { k: 'name_en', t: 'text' }, { k: 'name_ur', t: 'text' },
    { k: 'icon', t: 'text' }, { k: 'sort', t: 'number' }, { k: 'active', t: 'bool' }]} note="Every menu item must carry at least one active dish type. Deactivate instead of deleting types that are in use." /> },
  { id: 'zones', label: 'Zones & areas', icon: Map, el: () => <Zones /> },
  { id: 'fees', label: 'Fees', icon: Settings2, el: () => <Crud table="fee_settings" title="Fees & commission" order="id" single fields={[
    { k: 'platform_fee', t: 'number' }, { k: 'delivery_base_fee', t: 'number' }, { k: 'delivery_included_km', t: 'number' }, { k: 'delivery_per_km', t: 'number' },
    { k: 'delivery_max_fee', t: 'number' }, { k: 'commission_own_delivery_pct', t: 'number' }, { k: 'commission_marketplace_pct', t: 'number' },
    { k: 'featured_slot_fee_monthly', t: 'number' }, { k: 'global_min_order', t: 'number' }]} /> },
  { id: 'apps', label: 'Download app', icon: Download, el: () => <Apps /> },
  { id: 'sec', label: 'Settings', icon: ShieldCheck, el: () => <Security /> },
  { id: 'audit', label: 'Audit log', icon: FileClock, el: () => <Crud table="audit_log" title="Audit log" order="created_at" readonly fields={[{ k: 'created_at', t: 'datetime' }, { k: 'action', t: 'text' }, { k: 'entity', t: 'text' }, { k: 'entity_id', t: 'text' }, { k: 'details', t: 'json' }]} /> },
] as const

export function App() {
  const session = useSession()
  if (session === undefined) return null
  if (!session) return <Login />
  return <MfaGate key={session.user.id}><Shell /></MfaGate>
}

function Shell() {
  const session = useSession()
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [page, setPage] = useState<string>('dash')
  useEffect(() => { if (session) rpc<boolean>('is_admin').then(setIsAdmin).catch(() => setIsAdmin(false)); else setIsAdmin(null) }, [session])
  if (!session) return null
  if (isAdmin === false) return <div className="login"><div className="card" style={{ padding: 28 }}><h2>Admins only</h2><p className="muted">This account is not an EON admin.</p><button className="btn btn-ghost" onClick={() => sb.auth.signOut()}>Sign out</button></div></div>
  if (isAdmin === null) return null
  const P = PAGES.find((p) => p.id === page)!.el
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><OrbitMark size={30} /> EON <span style={{ color: '#FFB27A', fontWeight: 600 }}>Admin</span></div>
        {PAGES.map((p) => <button key={p.id} className={`nav ${page === p.id ? 'on' : ''}`} onClick={() => setPage(p.id)} aria-current={page === p.id}><p.icon size={18} aria-hidden /> {p.label}</button>)}
        <button className="nav" style={{ marginTop: 'auto' }} onClick={() => sb.auth.signOut()}><LogOut size={18} aria-hidden /> Sign out</button>
      </aside>
      <main className="main"><P /></main>
    </div>
  )
}

function Login() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const passkey = async () => {
    setErr(''); setBusy(true)
    const { error } = await sb.auth.signInWithPasskey()
    setBusy(false); if (error) setErr(authErr(error))
  }
  return (
    <div className="login"><Aurora />
      {/* method=post + name/autocomplete attributes let Safari, Chrome and iCloud Keychain offer to save the password */}
      <form className="card" method="post" action="#" style={{ padding: 30, width: 400, position: 'relative' }} onSubmit={async (e) => { e.preventDefault(); setErr(''); setBusy(true); const { error } = await sb.auth.signInWithPassword({ email, password: pw }); setBusy(false); if (error) setErr(errorText(error)) }}>
        <OrbitMark size={44} />
        <h1 style={{ margin: '14px 0 4px', letterSpacing: '-.02em' }}><SplitText text="EON " /><ShinyText>Control</ShinyText></h1>
        <p className="muted" style={{ marginTop: 0 }}>Restaurants, fees and Food Finder for Narowal, Shakargarh & Zafarwal.</p>
        <label className="label" htmlFor="em">Email</label><input id="em" name="email" className="input" type="email" autoComplete="username webauthn" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="label" htmlFor="pw" style={{ marginTop: 12 }}>Password</label><input id="pw" name="password" className="input" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <div className="err" role="alert" style={{ marginTop: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        <button className="btn btn-primary" style={{ width: '100%', marginTop: 18 }} disabled={busy}>Sign in</button>
        <button type="button" className="btn btn-ghost" style={{ width: '100%', marginTop: 10 }} onClick={passkey} disabled={busy}><Fingerprint size={18} aria-hidden /> Sign in with passkey</button>
      </form>
    </div>
  )
}

export const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => <div className="top"><h1><SplitText text={title} /></h1><div className="row" style={{ marginLeft: 'auto' }}>{children}</div></div>
