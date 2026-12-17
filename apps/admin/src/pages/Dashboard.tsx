import { formatRs } from '@eon/shared'
import { CountUp, SpotlightCard } from '@eon/ui/web'
import { Apple, Bell, Smartphone, Users, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Head } from '../App'
import { errorText, rpc, sb } from '../lib/sb'

export function Dashboard() {
  const [s, setS] = useState<any>(null), [err, setErr] = useState('')
  const [recent, setRecent] = useState<any[]>([])
  useEffect(() => {
    const load = () => {
      rpc('admin_stats').then(setS).catch((e) => setErr(errorText(e)))
      sb.from('orders').select('id, code, status, total, placed_at, restaurants(name)').order('placed_at', { ascending: false }).limit(12).then(({ data }) => setRecent(data ?? []))
    }
    load()
    const ch = sb.channel('admin-dash')
    for (const table of ['orders', 'restaurants', 'complaints', 'profiles']) ch.on('postgres_changes', { event: '*', schema: 'public', table }, load)
    ch.subscribe()
    return () => { sb.removeChannel(ch) }
  }, [])
  const tiles = s ? [
    ['Orders today', s.orders_today, String], ['Delivered value today', s.gmv_today, formatRs], ['Active orders', s.active_orders, String],
    ['Restaurants awaiting approval', s.pending_restaurants, String], ['Open complaints', s.open_complaints, String], ['Customers', s.customers, String],
  ] as const : []
  return (
    <div>
      <Head title="Dashboard" />
      <div className="page">
        {err && <div className="err">{err}</div>}
        <div className="grid3">{tiles.map(([k, v, f]) => <SpotlightCard key={k} className="stat"><div className="k">{k}</div><div className="v"><CountUp to={Number(v)} format={(n) => (f as (n: number) => string)(Math.round(n))} /></div></SpotlightCard>)}</div>
        {s && <Customers s={s} />}
        {s && <div className="grid2" style={{ marginTop: 14 }}>
          <div className="card" style={{ padding: 18 }}>
            <b className="row"><Bell size={16} aria-hidden /> “Notify me” waitlist</b>
            <div className="grid2" style={{ marginTop: 12 }}>
              <div className="stat" style={{ background: 'var(--saffron-tint)', borderRadius: 16 }}><div className="k">EON Mart</div><div className="v"><CountUp to={s.waitlist?.mart ?? 0} /></div></div>
              <div className="stat" style={{ background: 'var(--blue-tint)', borderRadius: 16 }}><div className="k row"><Wrench size={13} aria-hidden /> EON Services</div><div className="v"><CountUp to={s.waitlist?.services ?? 0} /></div></div>
            </div>
          </div>
          <div className="card" style={{ padding: 18 }}>
            <b>Latest orders</b>
            <table className="t"><tbody>{recent.map((o) => <tr key={o.id}><td>{o.code}</td><td>{o.restaurants?.name}</td><td style={{ textTransform: 'capitalize' }}>{o.status.replace(/_/g, ' ')}</td><td className="tabular">{formatRs(o.total)}</td></tr>)}</tbody></table>
          </div>
        </div>}
      </div>
    </div>
  )
}

/** How many people use the customer app, split by phone. The phone type comes from the app's sign-in. */
export function Customers({ s }: { s: any }) {
  const total = Number(s.customers ?? 0), android = Number(s.customers_android ?? 0), ios = Number(s.customers_ios ?? 0)
  const other = Math.max(0, total - android - ios)
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0)
  const rows = [
    { k: 'Android', n: android, icon: Smartphone, color: '#3DDC84', tint: 'var(--green-tint)' },
    { k: 'iPhone', n: ios, icon: Apple, color: '#1F1A17', tint: 'rgba(31,26,23,.07)' },
  ]
  return (
    <div className="card" style={{ padding: 18, marginTop: 14 }}>
      <div className="row between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <b className="row"><Users size={16} aria-hidden /> Customers</b>
        <span className="muted" style={{ fontSize: 13 }}>People signed in to the customer app · updates live</span>
      </div>
      <div className="grid3" style={{ marginTop: 12 }}>
        <div className="stat" style={{ background: 'var(--saffron-tint)', borderRadius: 16 }}><div className="k">All customers</div><div className="v"><CountUp to={total} /></div></div>
        {rows.map((r) => (
          <div key={r.k} className="stat" style={{ background: r.tint, borderRadius: 16 }}>
            <div className="k row"><r.icon size={13} aria-hidden /> {r.k} users</div>
            <div className="v"><CountUp to={r.n} /> <span className="muted" style={{ fontSize: 15, fontWeight: 600 }}>{pct(r.n)}%</span></div>
          </div>))}
      </div>
      <div role="img" aria-label={`Android ${pct(android)} percent, iPhone ${pct(ios)} percent`} style={{ display: 'flex', height: 10, borderRadius: 99, overflow: 'hidden', background: 'rgba(118,118,128,.14)', marginTop: 14 }}>
        <div style={{ width: `${pct(android)}%`, background: '#3DDC84', transition: 'width .6s cubic-bezier(.2,.8,.2,1)' }} />
        <div style={{ width: `${pct(ios)}%`, background: '#1F1A17', transition: 'width .6s cubic-bezier(.2,.8,.2,1)' }} />
      </div>
      {other > 0 && <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>{other} not identified yet — they’re counted as soon as they next open the app.</div>}
    </div>
  )
}
