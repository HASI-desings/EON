import { ask } from '@eon/ui/web'
import { BadgeCheck, CircleAlert, Copy, KeyRound, MessageCircle, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Head } from '../App'
import { errorText, rpc, sb, useLive } from '../lib/sb'

type Row = { id: string; name: string; phone: string | null; status: string; address_line: string; created_at: string;
  activation_codes: { code: string; amount_paid: number; note: string; created_at: string; redeemed_at: string | null } | null }

const waLink = (phone: string | null, text: string) => {
  const d = String(phone ?? '').replace(/\D/g, '')
  const intl = d.startsWith('92') ? d : d.startsWith('0') ? `92${d.slice(1)}` : d.length === 10 ? `92${d}` : d
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`
}

/**
 * Activation codes. A new restaurant stays hidden from customers until its owner enters the code
 * issued here. Flow: owner messages you on WhatsApp → you agree a price and receive payment →
 * "Payment verified — create code" → send the code. The database checks every code (single use,
 * 5 wrong tries per hour), so it can't be skipped from the restaurant app.
 */
export function Codes() {
  const [rows, setRows] = useState<Row[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState('')
  const [amount, setAmount] = useState<Record<string, string>>({}), [copied, setCopied] = useState('')
  const [tab, setTab] = useState<'waiting' | 'issued' | 'active'>('waiting')
  const load = useCallback(async () => {
    const { data, error } = await sb.from('restaurants').select('id, name, phone, status, address_line, created_at, activation_codes(code, amount_paid, note, created_at, redeemed_at)').order('created_at', { ascending: false })
    if (error) setErr(errorText(error)); else setRows((data ?? []) as unknown as Row[])
  }, [])
  useEffect(() => { load() }, [load])
  useLive(['restaurants', 'activation_codes'], load)

  const issue = async (r: Row) => {
    const amt = Number(amount[r.id] || 0)
    if (!Number.isFinite(amt) || amt < 0) { setErr('Enter the amount paid in rupees (0 if free).'); return }
    if (r.activation_codes && !(await ask({ title: `New code for ${r.name}?`, body: 'The old code stops working.', confirm: 'Make new code' }))) return
    setBusy(r.id); setErr('')
    try { await rpc('admin_issue_activation_code', { p_restaurant: r.id, p_amount: Math.round(amt), p_note: '' }); await load(); setTab('issued') }
    catch (e) { setErr(errorText(e)) } finally { setBusy('') }
  }
  const copy = async (c: string) => { await navigator.clipboard.writeText(c); setCopied(c); setTimeout(() => setCopied(''), 1600) }

  const list = rows.filter((r) => tab === 'active' ? r.status === 'approved' : tab === 'issued' ? r.status !== 'approved' && r.activation_codes && !r.activation_codes.redeemed_at : r.status !== 'approved' && !r.activation_codes)
  const count = (t: typeof tab) => rows.filter((r) => t === 'active' ? r.status === 'approved' : t === 'issued' ? r.status !== 'approved' && r.activation_codes && !r.activation_codes.redeemed_at : r.status !== 'approved' && !r.activation_codes).length

  return (
    <div>
      <Head title="Activation codes">
        <div className="seg" role="tablist">
          {(['waiting', 'issued', 'active'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t === 'waiting' ? 'Waiting for payment' : t === 'issued' ? 'Code sent' : 'Live'} · {count(t)}</button>)}
        </div>
      </Head>
      <div className="page">
        <p className="muted" style={{ marginTop: 0 }}>Restaurants stay hidden from customers until the owner enters the code you create here. Create a code only after the payment is in your account.</p>
        {err && <div className="err" role="alert" style={{ marginBottom: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
          {list.map((r) => {
            const ac = r.activation_codes
            return (
              <div key={r.id} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="row between"><b style={{ fontSize: 17 }}>{r.name}</b>
                  <span className="chip" style={{ background: r.status === 'approved' ? 'var(--green-tint)' : 'var(--sunshine-tint)', color: r.status === 'approved' ? '#15803D' : '#6B4A00' }}>{r.status === 'approved' ? 'Live' : 'Locked'}</span></div>
                <div className="muted" style={{ fontSize: 13 }}>{r.phone || 'No phone'} · {r.address_line || 'Address not set'}<br />Signed up {new Date(r.created_at).toLocaleDateString('en-PK')}</div>
                {ac && <div style={{ background: 'rgba(118,118,128,.1)', borderRadius: 14, padding: '12px 14px' }}>
                  <div className="row between">
                    <code style={{ fontSize: 22, fontWeight: 800, letterSpacing: '.08em' }}>{ac.code}</code>
                    <button className="btn btn-ghost btn-sm" onClick={() => copy(ac.code)} aria-label="Copy code"><Copy size={14} aria-hidden />{copied === ac.code ? 'Copied' : 'Copy'}</button>
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>Paid Rs {ac.amount_paid.toLocaleString()} · made {new Date(ac.created_at).toLocaleString('en-PK')}{ac.redeemed_at && <> · <BadgeCheck size={12} aria-hidden /> used {new Date(ac.redeemed_at).toLocaleString('en-PK')}</>}</div>
                </div>}
                {r.status !== 'approved' && <>
                  {ac && r.phone && <a className="btn btn-green" style={{ textDecoration: 'none' }} target="_blank" rel="noreferrer"
                    href={waLink(r.phone, `Assalam o Alaikum! Your EON activation code for ${r.name} is: ${ac.code}\nOpen the EON Restaurant app → enter this code to go live.`)}><MessageCircle size={18} aria-hidden /> Send code on WhatsApp</a>}
                  <div className="row">
                    <input className="input" type="number" min={0} max={1000000} placeholder="Amount paid (Rs)" aria-label={`Amount paid by ${r.name}`} value={amount[r.id] ?? ''} onChange={(e) => setAmount({ ...amount, [r.id]: e.target.value })} />
                    <button className={`btn ${ac ? 'btn-ghost' : 'btn-primary'}`} style={{ whiteSpace: 'nowrap' }} disabled={busy === r.id} onClick={() => issue(r)}>
                      {ac ? <><RefreshCw size={16} aria-hidden /> New code</> : <><KeyRound size={16} aria-hidden /> Payment verified — create code</>}</button>
                  </div>
                </>}
              </div>)
          })}
        </div>
        {!list.length && <div className="empty">{tab === 'waiting' ? 'No restaurants waiting for payment.' : tab === 'issued' ? 'No unused codes.' : 'No live restaurants yet.'}</div>}
      </div>
    </div>
  )
}
