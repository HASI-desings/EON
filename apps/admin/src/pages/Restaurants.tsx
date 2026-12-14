import { formatRs } from '@eon/shared'
import { CircleAlert, Star } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Head } from '../App'
import { errorText, rpc, sb, useLive } from '../lib/sb'

const FILTERS = ['pending', 'approved', 'suspended', 'rejected'] as const
export function Restaurants() {
  const [list, setList] = useState<any[]>([]), [f, setF] = useState<(typeof FILTERS)[number]>('pending'), [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const load = useCallback(() => { sb.from('restaurants').select('id, name, slug, status, plan, phone, address_line, rating_avg, rating_count, min_order, created_at, riders(count), menu_items(count)').eq('status', f).order('created_at', { ascending: false }).then(({ data }) => setList(data ?? [])) }, [f])
  useEffect(() => { load() }, [load])
  useLive(['restaurants', 'riders', 'menu_items'], load)
  const act = async (fnName: string, args: Record<string, unknown>) => { setErr(''); try { await rpc(fnName, args); load() } catch (e) { setErr(errorText(e)) } }
  const shown = list.filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <Head title="Restaurants"><input className="input" style={{ width: 240 }} placeholder="Search…" aria-label="Search restaurants" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg">{FILTERS.map((x) => <button key={x} className={f === x ? 'on' : ''} onClick={() => setF(x)} style={{ textTransform: 'capitalize' }}>{x}</button>)}</div></Head>
      <div className="page">
        {err && <div className="err" role="alert"><CircleAlert size={16} aria-hidden />{err}</div>}
        <div className="card"><table className="t">
          <thead><tr><th>Restaurant</th><th>Plan</th><th>Riders · Items</th><th>Rating</th><th>Min order</th><th /></tr></thead>
          <tbody>{shown.map((r) => (
            <tr key={r.id}>
              <td><b>{r.name}</b><div className="muted" style={{ fontSize: 13 }}>{r.address_line || '—'} · {r.phone || 'no phone'}</div></td>
              <td><select className="input" style={{ minHeight: 36 }} aria-label={`Plan for ${r.name}`} value={r.plan} onChange={(e) => act('admin_set_plan', { p_restaurant: r.id, p_plan: e.target.value })}><option value="marketplace">Marketplace</option><option value="own_delivery">Own delivery</option></select></td>
              <td>{r.riders?.[0]?.count ?? 0} · {r.menu_items?.[0]?.count ?? 0}</td>
              <td className="row"><Star size={14} fill="#FFC83D" color="#E0A800" aria-hidden />{Number(r.rating_avg).toFixed(1)} <span className="muted">({r.rating_count})</span></td>
              <td>{formatRs(r.min_order)}</td>
              <td style={{ whiteSpace: 'nowrap' }}>
                {r.status !== 'approved' && <button className="btn btn-green btn-sm" onClick={() => act('admin_set_restaurant_status', { p_restaurant: r.id, p_status: 'approved', p_reason: null })}>Approve</button>}{' '}
                {r.status === 'approved' && <button className="btn btn-danger btn-sm" onClick={() => { const why = prompt('Reason for suspending?'); if (why) act('admin_set_restaurant_status', { p_restaurant: r.id, p_status: 'suspended', p_reason: why }) }}>Suspend</button>}{' '}
                {r.status === 'pending' && <button className="btn btn-ghost btn-sm" onClick={() => { const why = prompt('Reason for rejecting?'); if (why) act('admin_set_restaurant_status', { p_restaurant: r.id, p_status: 'rejected', p_reason: why }) }}>Reject</button>}
              </td>
            </tr>))}</tbody></table>
          {!shown.length && <div className="empty">No {f} restaurants.</div>}
        </div>
      </div>
    </div>
  )
}
