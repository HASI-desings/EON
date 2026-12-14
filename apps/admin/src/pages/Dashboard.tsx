import { formatRs } from '@eon/shared'
import { CountUp, SpotlightCard } from '@eon/ui/web'
import { Bell, Wrench } from 'lucide-react'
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
