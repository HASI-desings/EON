import { clampNum, phoneInput } from '../lib/validate'
import { formatRs, maskPhone } from '@eon/shared'
import { AnimatedItem, SpotlightCard, ask } from '@eon/ui/web'
import { AnimatePresence, motion } from 'framer-motion'
import { Banknote, CircleAlert, Copy, KeyRound, Plus, ShieldOff, X } from 'lucide-react'
import QRCode from 'qrcode'
import { useCallback, useEffect, useState } from 'react'
import { PageHead, useRestaurant } from '../App'
import { errorText, rpc, sb, useLive } from '../lib/sb'

type Rider = Record<string, any>

export function Riders() {
  const { r, role } = useRestaurant()
  const canManage = role !== 'cashier'
  const [riders, setRiders] = useState<Rider[]>([])
  const [cash, setCash] = useState<Record<string, { amount: number; count: number }>>({})
  const [adding, setAdding] = useState(false)
  const [code, setCode] = useState<{ name: string; code: string } | null>(null)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const [{ data: rs }, { data: due }] = await Promise.all([
      sb.from('riders').select('*, rider_codes(expires_at, redeemed_at, revoked_at, code_hint, created_at)').eq('restaurant_id', r.id).is('revoked_at', null).order('created_at'),
      sb.from('orders').select('rider_id, total').eq('restaurant_id', r.id).eq('status', 'delivered').is('cash_handover_id', null).not('rider_id', 'is', null),
    ])
    setRiders(rs ?? [])
    const c: Record<string, { amount: number; count: number }> = {}
    for (const o of due ?? []) { c[o.rider_id] ??= { amount: 0, count: 0 }; c[o.rider_id].amount += o.total; c[o.rider_id].count++ }
    setCash(c)
  }, [r.id])
  useEffect(() => { load() }, [load])
  useLive(['riders', 'orders', 'rider_cash_handovers', 'rider_codes'].map((t) => t === 'rider_codes' ? t : [t, `restaurant_id=eq.${r.id}`] as const), load)

  async function act(f: () => Promise<unknown>) { setErr(''); try { await f(); await load() } catch (e) { setErr(errorText(e)) } }

  const status = (x: Rider) => {
    if (x.joined_at) return { t: 'Active', bg: 'var(--green-tint)', fg: 'var(--green-deep)' }
    const live = (x.rider_codes ?? []).find((c: any) => !c.redeemed_at && !c.revoked_at && new Date(c.expires_at) > new Date())
    return live ? { t: 'Waiting to join', bg: 'var(--sunshine-tint)', fg: '#6B4A00' } : { t: 'Code expired', bg: '#F1ECE7', fg: 'var(--ink-soft)' }
  }

  return (
    <div>
      <PageHead title="Riders">{canManage && <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden /> Add rider</button>}</PageHead>
      <div className="page">
        {err && <div className="err" role="alert" style={{ marginBottom: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        <p className="muted" style={{ marginTop: 0 }}>Riders join the EON Rider app with a one-time code (valid 48 hours, works once, on one phone). Removing a rider signs them out instantly.</p>
        <div className="grid3">
          <AnimatePresence>
            {riders.map((x, i) => {
              const s = status(x), due = cash[x.id]
              return (
                <AnimatedItem key={x.id} i={i}>
                  <SpotlightCard style={{ padding: 18 }}>
                    <div className="row between"><b style={{ fontSize: 17 }}>{x.full_name}</b><span className="chip" style={{ background: s.bg, color: s.fg }}>{s.t}</span></div>
                    <div className="muted" style={{ margin: '4px 0 10px' }}>{maskPhone(x.phone)} · {x.bike_number || 'No bike no.'}</div>
                    <div style={{ fontSize: 14 }}>{x.pay_type === 'per_delivery' ? `Per delivery · ${formatRs(x.per_delivery_rate)}` : `Salary · ${formatRs(x.salary_monthly ?? 0)}/month`}</div>
                    {due && <div className="row" style={{ marginTop: 10, background: 'var(--sunshine-tint)', padding: '8px 10px', borderRadius: 12 }}>
                      <Banknote size={16} aria-hidden /> Holding <b className="tabular">{formatRs(due.amount)}</b> from {due.count} order(s)
                    </div>}
                    {canManage && <div className="row" style={{ marginTop: 14, flexWrap: 'wrap' }}>
                      {due && <button className="btn btn-green btn-sm" onClick={() => act(() => rpc('mark_cash_handover', { p_rider: x.id }))}>Cash received</button>}
                      <button className="btn btn-ghost btn-sm" onClick={() => act(async () => setCode({ name: x.full_name, code: await rpc('reset_rider_code', { p_rider: x.id }) }))}><KeyRound size={14} aria-hidden /> New code</button>
                      {!x.revoked_at && <button className="btn btn-danger btn-sm" onClick={async () => { if (await ask({ title: `Remove ${x.full_name}?`, body: 'Their rider account and details are deleted and the Rider app signs out within seconds.', confirm: 'Remove rider', danger: true })) act(() => rpc('revoke_rider', { p_rider: x.id })) }}><ShieldOff size={14} aria-hidden /> Remove</button>}
                    </div>}
                  </SpotlightCard>
                </AnimatedItem>)
            })}
          </AnimatePresence>
        </div>
        {!riders.length && <div className="empty">No riders yet. Add your first rider — you need at least one to accept orders.</div>}
      </div>
      <AnimatePresence>
        {adding && <AddRider onClose={() => setAdding(false)} onCreated={(name, c) => { setAdding(false); setCode({ name, code: c }); load() }} />}
        {code && <CodeModal {...code} onClose={() => setCode(null)} />}
      </AnimatePresence>
    </div>
  )
}

function AddRider({ onClose, onCreated }: { onClose: () => void; onCreated: (name: string, code: string) => void }) {
  const { r } = useRestaurant()
  const [f, setF] = useState({ full_name: '', phone: '', bike_number: '', pay_type: 'salary', per_delivery_rate: '' as string | number, salary_monthly: '' as string | number })
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('')
    const phone = f.phone.replace(/\D/g, '')
    if (f.full_name.trim().length < 2) return setErr('Enter the rider’s full name.')
    if (!/^(92|0)?3\d{9}$/.test(phone)) return setErr('Enter a Pakistani mobile number, like 0300 1234567.')
    const rate = Number(f.per_delivery_rate), salary = Number(f.salary_monthly)
    if (f.pay_type === 'per_delivery' && (!Number.isFinite(rate) || rate < 10 || rate > 5000)) return setErr('Per-delivery pay must be between Rs 10 and Rs 5,000.')
    if (f.pay_type === 'salary' && (!Number.isFinite(salary) || salary < 1000 || salary > 500000)) return setErr('Monthly salary must be between Rs 1,000 and Rs 5,00,000.')
    setBusy(true)
    try {
      const p = { full_name: f.full_name.trim(), phone, bike_number: f.bike_number.trim(), pay_type: f.pay_type,
        per_delivery_rate: f.pay_type === 'per_delivery' ? Math.round(rate) : 0, salary_monthly: f.pay_type === 'salary' ? Math.round(salary) : 0 }
      const res = await rpc('add_rider', { p_restaurant: r.id, p }); onCreated(p.full_name, res.code)
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <motion.div className="drawer-bg" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.form className="card modal" noValidate onSubmit={save} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2 }}>
        <div className="row between"><h2 style={{ margin: 0 }}>Add rider</h2><button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <label className="label" htmlFor="rn" style={{ marginTop: 14 }}>Full name</label><input id="rn" className="input" maxLength={60} value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
        <div className="grid2" style={{ marginTop: 12 }}>
          <div><label className="label" htmlFor="rp">Phone</label><input id="rp" className="input" placeholder="03001234567" inputMode="numeric" maxLength={11} value={f.phone} onChange={(e) => setF({ ...f, phone: phoneInput(e.target.value) })} /></div>
          <div><label className="label" htmlFor="rb">Bike number</label><input id="rb" className="input" maxLength={12} value={f.bike_number} onChange={(e) => setF({ ...f, bike_number: e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, '') })} /></div>
        </div>
        <div className="label" style={{ marginTop: 12 }}>Pay</div>
        <div className="seg"><button type="button" className={f.pay_type === 'salary' ? 'on' : ''} onClick={() => setF({ ...f, pay_type: 'salary' })}>Salary</button><button type="button" className={f.pay_type === 'per_delivery' ? 'on' : ''} onClick={() => setF({ ...f, pay_type: 'per_delivery' })}>Per delivery</button></div>
        {f.pay_type === 'per_delivery'
          ? <div style={{ marginTop: 12 }}><label className="label" htmlFor="rr">How much per delivery? (Rs)</label><input id="rr" className="input" type="number" inputMode="numeric" min={10} max={5000} required placeholder="e.g. 100" value={f.per_delivery_rate} onChange={(e) => setF({ ...f, per_delivery_rate: clampNum(e.target.value, 0, 5000) })} /></div>
          : <div style={{ marginTop: 12 }}><label className="label" htmlFor="rs">Monthly salary (Rs)</label><input id="rs" className="input" type="number" inputMode="numeric" min={1000} max={500000} required placeholder="e.g. 25000" value={f.salary_monthly} onChange={(e) => setF({ ...f, salary_monthly: clampNum(e.target.value, 0, 500000) })} /></div>}
        {err && <div className="err" role="alert" style={{ marginTop: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        <button className="btn btn-primary" style={{ width: '100%', marginTop: 18 }} disabled={busy}>{busy ? 'Creating…' : 'Create rider & get join code'}</button>
      </motion.form>
    </>
  )
}

function CodeModal({ name, code, onClose }: { name: string; code: string; onClose: () => void }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  useEffect(() => { QRCode.toDataURL(`eonrider://join?code=${code}`, { margin: 1, width: 240, color: { dark: '#1F1A17', light: '#FFFFFF' } }).then(setQr) }, [code])
  return (
    <>
      <motion.div className="drawer-bg" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div className="card modal" style={{ textAlign: 'center' }} role="dialog" aria-label="Rider join code" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
        <h2 style={{ marginTop: 0 }}>Join code for {name}</h2>
        <p className="muted">Ask {name.split(' ')[0]} to open the EON Rider app and scan this, or type the code. It works once and expires in 48 hours.</p>
        {qr && <img src={qr} width={200} height={200} alt={`QR code for ${code}`} style={{ borderRadius: 16 }} />}
        <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '.06em', margin: '10px 0' }} className="tabular">{code}</div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn btn-ghost" onClick={() => { navigator.clipboard.writeText(code); setCopied(true) }}><Copy size={16} aria-hidden /> {copied ? 'Copied' : 'Copy code'}</button>
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>For security we never show this code again. Use “New code” if it is lost.</p>
      </motion.div>
    </>
  )
}
