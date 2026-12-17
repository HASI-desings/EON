import { formatRs, pkDate } from '@eon/shared'
import { CircleAlert } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Head } from '../App'
import { errorText, rpc, sb, useLive } from '../lib/sb'

export function Complaints() {
  const [list, setList] = useState<any[]>([]), [open, setOpen] = useState<string | null>(null), [err, setErr] = useState('')
  const [form, setForm] = useState({ status: 'resolved', resolution: '', refund: 0, credit: 0 })
  const [st, setSt] = useState<'open' | 'all'>('open')
  const load = useCallback(() => {
    let q = sb.from('complaints').select('*, orders(code, total, restaurants(name)), profiles:customer_id(full_name, phone)').order('created_at', { ascending: false }).limit(100)
    if (st === 'open') q = q.in('status', ['open', 'in_review'])
    q.then(({ data }) => setList(data ?? []))
  }, [st])
  useEffect(() => { load() }, [load])
  useLive(['complaints'], load)
  return (
    <div>
      <Head title="Complaints"><div className="seg"><button className={st === 'open' ? 'on' : ''} onClick={() => setSt('open')}>Open</button><button className={st === 'all' ? 'on' : ''} onClick={() => setSt('all')}>All</button></div></Head>
      <div className="page" style={{ display: 'grid', gap: 10 }}>
        {err && <div className="err" role="alert"><CircleAlert size={16} aria-hidden />{err}</div>}
        {list.map((c) => (
          <div key={c.id} className="card" style={{ padding: 16 }}>
            <div className="row between"><b style={{ textTransform: 'capitalize' }}>{c.category.replace(/_/g, ' ')} · {c.orders?.code} · {c.orders?.restaurants?.name}</b><span className="muted">{pkDate(c.created_at)} · {c.status.replace('_', ' ')}</span></div>
            <p style={{ margin: '6px 0' }}>{c.description}</p>
            <div className="muted" style={{ fontSize: 13 }}>{c.profiles?.full_name} · {c.profiles?.phone} · order total {formatRs(c.orders?.total ?? 0)}</div>
            {c.resolution && <p style={{ background: 'var(--green-tint)', padding: 8, borderRadius: 10 }}>{c.resolution} {c.credit_amount ? `· credit ${formatRs(c.credit_amount)}` : ''}{c.refund_amount ? ` · refund ${formatRs(c.refund_amount)}` : ''}</p>}
            {open === c.id ? (
              <form className="grid4" style={{ alignItems: 'end', marginTop: 10 }} onSubmit={async (e) => { e.preventDefault(); try { await rpc('admin_resolve_complaint', { p_id: c.id, p_status: form.status, p_resolution: form.resolution, p_refund: form.refund, p_credit: form.credit }); setOpen(null); load() } catch (e) { setErr(errorText(e)) } }}>
                <select className="input" aria-label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="in_review">In review</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select>
                <input className="input" placeholder="Reply to customer" aria-label="Resolution" required value={form.resolution} onChange={(e) => setForm({ ...form, resolution: e.target.value })} />
                <div className="row"><input className="input" type="number" min={0} max={10000} aria-label="EON credit (Rs)" placeholder="Credit" value={form.credit} onChange={(e) => setForm({ ...form, credit: Number(e.target.value) })} /><input className="input" type="number" min={0} aria-label="Cash refund (Rs)" placeholder="Refund" value={form.refund} onChange={(e) => setForm({ ...form, refund: Number(e.target.value) })} /></div>
                <button className="btn btn-primary">Save</button>
              </form>) : c.status !== 'resolved' && <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => { setOpen(c.id); setForm({ status: 'resolved', resolution: '', refund: 0, credit: 0 }) }}>Resolve…</button>}
          </div>))}
        {!list.length && <div className="empty">No complaints. 🎉</div>}
      </div>
    </div>
  )
}
