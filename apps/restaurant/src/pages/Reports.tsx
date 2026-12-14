import { formatRs } from '@eon/shared'
import { CountUp } from '@eon/ui/web'
import { motion } from 'framer-motion'
import { Download } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { PageHead, useRestaurant } from '../App'
import { errorText, rpc, useLive } from '../lib/sb'

const RANGES = { '7d': 7, '30d': 30, '90d': 90 } as const

export function Reports() {
  const { r } = useRestaurant()
  const [range, setRange] = useState<keyof typeof RANGES>('30d')
  const [d, setD] = useState<any>(null), [err, setErr] = useState('')
  const load = useCallback(() => {
    const to = new Date(), from = new Date(Date.now() - RANGES[range] * 86400_000)
    rpc('restaurant_report', { p_restaurant: r.id, p_from: from.toISOString(), p_to: to.toISOString() }).then(setD).catch((e) => setErr(errorText(e)))
  }, [r.id, range])
  useEffect(() => { load() }, [load])
  useLive(['orders'], load, `restaurant_id=eq.${r.id}`)

  function csv() {
    const rows = [['day', 'orders', 'sales_rs'], ...(d?.by_day ?? []).map((x: any) => [x.day, x.orders, x.sales])]
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `eon-${r.slug}-${range}.csv` })
    a.click(); URL.revokeObjectURL(a.href)
  }
  const maxSales = Math.max(1, ...(d?.by_day ?? []).map((x: any) => x.sales))
  const maxHour = Math.max(1, ...(d?.by_hour ?? []).map((x: any) => x.orders))
  const net = (d?.sales ?? 0) - (d?.commission ?? 0)

  return (
    <div>
      <PageHead title="Reports">
        <div className="seg">{(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((k) => <button key={k} className={range === k ? 'on' : ''} onClick={() => setRange(k)}>{k}</button>)}</div>
        <button className="btn btn-ghost" onClick={csv} disabled={!d}><Download size={16} aria-hidden /> CSV</button>
      </PageHead>
      <div className="page">
        {err && <div className="err" role="alert">{err}</div>}
        {d && <>
          <div className="grid4">
            <div className="card stat"><div className="k">Delivered orders</div><div className="v"><CountUp to={d.delivered} /></div></div>
            <div className="card stat"><div className="k">Food sales</div><div className="v"><CountUp to={d.sales} format={formatRs} /></div></div>
            <div className="card stat"><div className="k">EON commission</div><div className="v"><CountUp to={d.commission} format={formatRs} /></div></div>
            <div className="card stat"><div className="k">Your net</div><div className="v" style={{ color: 'var(--green-deep)' }}><CountUp to={net} format={formatRs} /></div></div>
          </div>
          <div className="grid2" style={{ marginTop: 14 }}>
            <div className="card" style={{ padding: 18 }}>
              <b>Sales by day</b>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 180, marginTop: 14 }}>
                {d.by_day.map((x: any, i: number) => (
                  <motion.div key={x.day} title={`${x.day}: ${formatRs(x.sales)} · ${x.orders} orders`} style={{ flex: 1, background: 'var(--saffron)', borderRadius: '6px 6px 2px 2px' }}
                    initial={{ height: 0 }} animate={{ height: `${(x.sales / maxSales) * 100}%` }} transition={{ duration: 0.28, delay: i * 0.01 }} />))}
                {!d.by_day.length && <div className="empty" style={{ width: '100%' }}>No delivered orders in this range.</div>}
              </div>
            </div>
            <div className="card" style={{ padding: 18 }}>
              <b>Busiest hours</b>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 180, marginTop: 14 }}>
                {Array.from({ length: 24 }, (_, h) => { const v = d.by_hour.find((x: any) => x.hour === h)?.orders ?? 0
                  return <motion.div key={h} title={`${h}:00 — ${v} orders`} style={{ flex: 1, background: 'var(--green)', borderRadius: 4, opacity: v ? 1 : 0.15 }} initial={{ height: 0 }} animate={{ height: `${Math.max(3, (v / maxHour) * 100)}%` }} transition={{ duration: 0.28 }} /> })}
              </div>
              <div className="row between muted" style={{ fontSize: 12 }}><span>12am</span><span>12pm</span><span>11pm</span></div>
            </div>
          </div>
          <div className="card" style={{ padding: 18, marginTop: 14 }}>
            <b>Top dishes</b>
            <table className="t" style={{ marginTop: 8 }}><thead><tr><th>Dish</th><th>Sold</th><th>Sales</th></tr></thead>
              <tbody>{d.top_items.map((x: any) => <tr key={x.name}><td>{x.name}</td><td className="tabular">{x.qty}</td><td className="tabular">{formatRs(x.sales)}</td></tr>)}</tbody></table>
            <p className="muted" style={{ fontSize: 13 }}>Average kitchen time: {d.avg_prep_min ?? '—'} min</p>
          </div>
        </>}
      </div>
    </div>
  )
}
