import { formatRs } from '@eon/shared'
import { CountUp, SpotlightCard, ask } from '@eon/ui/web'
import { CircleAlert, CircleCheck, Loader2, MessageCircle, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Head } from '../App'
import { errorText, rpc, useLive } from '../lib/sb'
import { Customers } from './Dashboard'

type Charge = { id: string; kind: 'registration' | 'monthly' | 'platform_fee'; period: string; amount: number; due_on: string; status: 'due' | 'paid' | 'waived'; paid_at: string | null }
type Company = { id: string; name: string; status: string; phone: string | null; owed: number; running_platform_fee: number; charges: Charge[]
  contract: { id: string; no: number; monthly_fee: number; due_day: number; start_date: string; status: string; pricing_plan?: 'monthly' | 'per_order'; platform_fee_per_order?: number } | null }
type Rev = { outstanding: number; upcoming: number; received_month: number; received_all: number; running_platform_fee: number; companies: Company[] }

const KIND = { registration: 'Registration fee', monthly: 'Monthly fee', platform_fee: 'Platform fees' } as const
const pkt = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' })
const month = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
const date = (d: string) => new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const label = (c: Charge) => `${KIND[c.kind]}${c.kind === 'registration' ? '' : ` · ${month(c.period)}`}`
const waLink = (phone: string | null, text: string) => {
  const d = String(phone ?? '').replace(/\D/g, ''); const intl = d.startsWith('92') ? d : d.startsWith('0') ? `92${d.slice(1)}` : d
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`
}

/**
 * Revenue: customers by phone, and what every company owes ProSol — registration (only if something is owed
 * after the discount), monthly fees and the platform fees its riders collected. "Received" is the only way a
 * charge is cleared; until then the company's app keeps showing a payment reminder.
 */
export function Revenue() {
  const [r, setR] = useState<Rev | null>(null), [stats, setStats] = useState<any>(null), [err, setErr] = useState('')
  const [tab, setTab] = useState<'owes' | 'all'>('owes'), [busy, setBusy] = useState('')
  const load = useCallback(async () => {
    try { const [a, b] = await Promise.all([rpc<Rev>('admin_revenue'), rpc('admin_stats')]); setR(a); setStats(b); setErr('') }
    catch (e) { setErr(errorText(e)) }
  }, [])
  useEffect(() => { load() }, [load])
  useLive(['billing_charges', 'contracts', 'restaurants', 'profiles'], load)

  async function mark(c: Charge, company: Company, status: 'paid' | 'waived' | 'due') {
    if (status === 'waived' && !(await ask({ title: `Waive ${label(c)}?`, body: `${company.name} will no longer owe ${formatRs(c.amount)} for this.`, confirm: 'Waive', danger: true }))) return
    if (status === 'due' && !(await ask({ title: 'Mark as not received?', body: `${company.name}’s app will show the reminder again.`, confirm: 'Undo' }))) return
    setBusy(c.id); setErr('')
    try { await rpc('admin_mark_charge', { p_charge: c.id, p_status: status }); await load() }
    catch (e) { setErr(errorText(e)) } finally { setBusy('') }
  }

  const today = pkt()
  const companies = (r?.companies ?? []).filter((c) => tab === 'all' || c.owed > 0)
  const tiles = r ? [
    ['Owed to you now', r.outstanding], ['Coming due', r.upcoming], ['Received this month', r.received_month], ['Platform fees this month (so far)', r.running_platform_fee],
  ] as const : []

  return (
    <div>
      <Head title="Revenue">
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === 'owes'} className={tab === 'owes' ? 'on' : ''} onClick={() => setTab('owes')}>Owes money · {(r?.companies ?? []).filter((c) => c.owed > 0).length}</button>
          <button role="tab" aria-selected={tab === 'all'} className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>All companies · {r?.companies.length ?? 0}</button>
        </div>
      </Head>
      <div className="page">
        {err && <div className="err" role="alert" style={{ marginBottom: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        {stats && <div style={{ marginTop: -14 }}><Customers s={stats} /></div>}
        {!r && !err && <div className="empty"><Loader2 className="spin" size={20} aria-hidden /> Loading revenue…</div>}
        {r && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14, marginTop: 14 }}>
          {tiles.map(([k, v]) => <SpotlightCard key={k} className="stat"><div className="k">{k}</div><div className="v"><CountUp to={Number(v)} format={(n) => formatRs(Math.round(n))} /></div></SpotlightCard>)}
        </div>}

        {r && <div style={{ display: 'grid', gap: 14, marginTop: 16 }}>
          {companies.map((co) => {
            const open = co.charges.filter((c) => c.status === 'due' && c.due_on <= today)
            const later = co.charges.filter((c) => c.status === 'due' && c.due_on > today)
            const done = co.charges.filter((c) => c.status !== 'due').slice(0, 6)
            const reminder = `Assalam o Alaikum! A reminder from ProSol: ${co.name} has ${formatRs(co.owed)} due — ${open.map(label).join(', ')}. Please pay and send the receipt here. Thank you!`
            return (
              <div key={co.id} className="card" style={{ padding: 18 }}>
                <div className="row between" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <div><b style={{ fontSize: 17 }}>{co.name}</b>
                    <div className="muted" style={{ fontSize: 13 }}>{co.contract ? `Agreement A-${String(co.contract.no).padStart(5, '0')} · ${co.contract.pricing_plan === 'per_order' ? `${formatRs(co.contract.platform_fee_per_order ?? 20)} per order` : `${formatRs(co.contract.monthly_fee)}/month`} · due on the ${co.contract.due_day}${co.contract.status === 'ended' ? ' · ended' : ''}` : 'No signed agreement — only platform fees are tracked'}
                      {co.running_platform_fee > 0 && ` · platform fees this month so far ${formatRs(co.running_platform_fee)}`}</div></div>
                  <div className="row" style={{ gap: 10 }}>
                    <div style={{ textAlign: 'right' }}><div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Owes now</div>
                      <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: co.owed > 0 ? '#B42318' : '#15803D' }}>{formatRs(co.owed)}</div></div>
                    {co.owed > 0 && co.phone && <a className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }} target="_blank" rel="noreferrer" href={waLink(co.phone, reminder)}><MessageCircle size={15} aria-hidden /> Remind</a>}
                  </div>
                </div>
                {(open.length > 0 || later.length > 0 || done.length > 0) ? (
                  <table className="t" style={{ marginTop: 10 }}><tbody>
                    {[...open, ...later, ...done].map((c) => (
                      <tr key={c.id} style={{ opacity: c.status === 'due' && c.due_on > today ? 0.6 : 1 }}>
                        <td>{label(c)}</td>
                        <td className="tabular">{formatRs(c.amount)}</td>
                        <td className="muted" style={{ fontSize: 13 }}>{c.status === 'paid' ? `Received ${date(c.paid_at!)}` : c.status === 'waived' ? 'Waived' : c.due_on > today ? `Due ${date(c.due_on)}` : `Due since ${date(c.due_on)}`}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {c.status === 'due'
                            ? <><button className="btn btn-green btn-sm" disabled={!!busy} onClick={() => mark(c, co, 'paid')}>{busy === c.id ? <Loader2 size={14} className="spin" aria-hidden /> : <CircleCheck size={14} aria-hidden />} Received</button>
                                <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => mark(c, co, 'waived')}>Waive</button></>
                            : <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => mark(c, co, 'due')}><RotateCcw size={14} aria-hidden /> Undo</button>}
                        </td>
                      </tr>))}
                  </tbody></table>
                ) : <div className="muted" style={{ marginTop: 8, fontSize: 14 }}>Nothing billed yet.</div>}
              </div>)
          })}
          {!companies.length && <div className="empty">{tab === 'owes' ? 'Nobody owes you money right now.' : 'No companies yet.'}</div>}
        </div>}
      </div>
    </div>
  )
}
