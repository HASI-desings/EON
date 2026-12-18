import { ask } from '@eon/ui/web'
import { CircleAlert, CircleCheck, Download, FilePlus2, FileSignature, Printer, Save, Trash2, Ban } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Head } from '../App'
import { contractPdf } from '../lib/contractPdf'
import { agreementNo, contractHtml, fmtDate, pkr, registration, type ContractData } from '../lib/contractDoc'
import { errorText, sb, useLive } from '../lib/sb'

type Row = ContractData & { id?: string; restaurant_id?: string | null; created_at?: string; signed_at?: string | null }

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' })
const BLANK: Row = {
  company_type: 'restaurant', company_name: '', client_name: '', client_cnic: '', client_phone: '', client_email: '', location: '',
  start_date: today(), registration_fee: 0, registration_discount_pct: 0, monthly_fee: 0, due_day: 5, grace_days: 5,
  min_term_months: 3, notice_days: 30, platform_fee_per_order: 20, featured: false, featured_fee: 0, featured_days: 30,
  pricing_plan: 'per_order', free_trial_months: 0, payment_method: 'bank', payment_details: '', court_city: 'Narowal', eon_signatory: 'Hussnain Sohail', notes: '', status: 'draft', restaurant_id: null,
}
const COLS = Object.keys(BLANK).filter((k) => k !== 'status') as (keyof Row)[]
const digits = (v: string, n: number) => v.replace(/\D/g, '').slice(0, n)
const int = (v: string, max: number) => (v === '' ? 0 : Math.min(max, Math.max(0, Math.round(Number(digits(v, 9)) || 0))))

/**
 * ProSol partner agreements. Fill the form on the left, the agreement updates live on the right in the
 * ProSol template. Print / Save as PDF from the preview. "Mark as signed" (with a linked company) starts billing:
 * registration (after discount), monthly fees and platform fees then show on the Revenue page.
 */
export function Contracts() {
  const [list, setList] = useState<Row[]>([]), [f, setF] = useState<Row>(BLANK), [companies, setCompanies] = useState<any[]>([])
  const [busy, setBusy] = useState(''), [err, setErr] = useState(''), [msg, setMsg] = useState(''), [dirty, setDirty] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)

  const load = useCallback(async () => {
    const [c, r] = await Promise.all([
      sb.from('contracts').select('*').order('created_at', { ascending: false }),
      sb.from('restaurants').select('id, name, phone, address_line').order('name'),
    ])
    if (c.error) setErr(errorText(c.error)); else setList((c.data ?? []) as Row[])
    setCompanies(r.data ?? [])
  }, [])
  useEffect(() => { load() }, [load])
  useLive(['contracts'], load)

  const set = <K extends keyof Row>(k: K, v: Row[K]) => { setF((x) => ({ ...x, [k]: v })); setDirty(true); setMsg('') }
  const html = useMemo(() => contractHtml({ ...f, issued_on: f.created_at ? f.created_at.slice(0, 10) : today() }), [f])
  const reg = registration(f)

  async function open(r: Row) {
    if (dirty && !(await ask({ title: 'Discard unsaved changes?', confirm: 'Discard', cancel: 'Keep editing' }))) return
    setF({ ...BLANK, ...r }); setDirty(false); setErr(''); setMsg('')
  }
  async function fresh() {
    if (dirty && !(await ask({ title: 'Discard unsaved changes?', confirm: 'Discard', cancel: 'Keep editing' }))) return
    setF({ ...BLANK, start_date: today() }); setDirty(false); setErr(''); setMsg('')
  }
  function check(): string {
    if ((f.company_name ?? '').trim().length < 2) return 'Enter the company name.'
    if ((f.client_name ?? '').trim().length < 2) return 'Enter the owner’s name.'
    if (f.client_cnic && !/^\d{13}$/.test(f.client_cnic)) return 'CNIC must be 13 digits.'
    if (f.client_phone && !/^03\d{9}$/.test(f.client_phone)) return 'Phone must be 11 digits, like 03001234567.'
    if (f.client_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.client_email)) return 'Enter a valid email or leave it empty.'
    if (!f.start_date) return 'Choose the start date.'
    return ''
  }
  async function save(extra: Partial<Row> = {}): Promise<Row | null> {
    const bad = check(); if (bad) { setErr(bad); return null }
    setBusy('save'); setErr('')
    const p: any = Object.fromEntries(COLS.map((k) => [k, (f as any)[k]]))
    for (const k of ['client_cnic', 'client_phone', 'client_email', 'location', 'payment_details', 'notes']) p[k] = (p[k] ?? '').trim() || null
    p.company_name = f.company_name!.trim(); p.client_name = f.client_name!.trim()
    Object.assign(p, extra, { updated_at: new Date().toISOString() })
    const q = f.id ? sb.from('contracts').update(p).eq('id', f.id).select().single() : sb.from('contracts').insert(p).select().single()
    const { data, error } = await q
    setBusy('')
    if (error) { setErr(errorText(error)); return null }
    setF({ ...BLANK, ...(data as Row) }); setDirty(false); setMsg('Saved'); load()
    return data as Row
  }
  async function sign() {
    if (!f.restaurant_id) { setErr('Link this agreement to a company on EON first, so its fees can be tracked.'); return }
    const other = list.find((x) => x.restaurant_id === f.restaurant_id && x.status === 'signed' && x.id !== f.id)
    if (!(await ask({ title: 'Mark as signed?', body: `Billing starts from ${fmtDate(f.start_date)}${other ? `. ${agreementNo(other.no)} for this company will be ended.` : '.'}`, confirm: 'Mark as signed' }))) return
    if (other) await sb.from('contracts').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', other.id!)
    const r = await save({ status: 'signed', signed_at: new Date().toISOString() } as any)
    if (r) setMsg('Signed — fees now show on the Revenue page.')
  }
  async function end() {
    if (!(await ask({ title: 'End this agreement?', body: 'No new monthly fees are added after this month. Money already owed stays owed.', confirm: 'End agreement', danger: true }))) return
    if (await save({ status: 'ended', ended_at: new Date().toISOString() } as any)) setMsg('Agreement ended.')
  }
  async function remove() {
    if (!f.id || !(await ask({ title: `Delete ${agreementNo(f.no)}?`, body: 'Only drafts can be deleted.', confirm: 'Delete', danger: true }))) return
    const { error } = await sb.from('contracts').delete().eq('id', f.id).eq('status', 'draft')
    if (error) setErr(errorText(error)); else { setF({ ...BLANK, start_date: today() }); setDirty(false); load() }
  }
  const print = () => { const w = frame.current?.contentWindow; if (w) { w.focus(); w.print() } }
  // Saves a real PDF file: downloads on a computer, opens "Save to Files" on iPhone / iPad.
  async function savePdf() {
    setBusy('pdf'); setErr('')
    try {
      const who = (f.company_name || 'Blank').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const how = await contractPdf(html, `ProSol-Agreement-${f.no ? agreementNo(f.no) : 'draft'}-${who}.pdf`)
      setMsg(how === 'downloaded' ? 'PDF saved to your Downloads' : 'PDF ready')
    } catch (e) { setErr(`Could not make the PDF: ${(e as Error).message}`) } finally { setBusy('') }
  }
  function linkCompany(id: string) {
    const c = companies.find((x) => x.id === id)
    setF((x) => ({ ...x, restaurant_id: id || null, ...(c && !x.company_name ? { company_name: c.name } : {}),
      ...(c && !x.client_phone && /^03\d{9}$/.test(c.phone ?? '') ? { client_phone: c.phone } : {}),
      ...(c && !x.location ? { location: c.address_line ?? '' } : {}) }))
    setDirty(true)
  }

  const field = (label: string, el: React.ReactNode, hint?: string) => <div><label className="label">{label}</label>{el}{hint && <div className="muted" style={{ fontSize: 12, marginTop: 3 }}>{hint}</div>}</div>
  const money = (k: keyof Row, max = 10_000_000) => <div style={{ position: 'relative' }}><span className="muted" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontWeight: 700, fontSize: 13 }}>Rs</span>
    <input className="input tabular" style={{ paddingLeft: 38 }} inputMode="numeric" maxLength={8} value={String((f as any)[k] ?? 0)} onChange={(e) => set(k, int(e.target.value, max) as any)} /></div>
  const small = (k: keyof Row, max: number, min = 0) => <input className="input tabular" inputMode="numeric" maxLength={3} value={String((f as any)[k] ?? '')} onChange={(e) => set(k, Math.max(min, int(e.target.value, max)) as any)} />
  const seg = <T extends string>(k: keyof Row, opts: [T, string][]) => <div className="seg" style={{ display: 'flex' }}>{opts.map(([v, l]) => <button key={v} type="button" style={{ flex: 1 }} className={(f as any)[k] === v ? 'on' : ''} onClick={() => set(k, v as any)}>{l}</button>)}</div>
  const signed = f.status === 'signed', ended = f.status === 'ended'

  return (
    <div>
      <Head title="Contracts">
        <select className="input" style={{ width: 260 }} aria-label="Open agreement" value={f.id ?? ''} onChange={(e) => { const r = list.find((x) => x.id === e.target.value); if (r) open(r); else fresh() }}>
          <option value="">New agreement…</option>
          {list.map((r) => <option key={r.id} value={r.id}>{agreementNo(r.no)} · {r.company_name} · {r.status}</option>)}
        </select>
        <button className="btn btn-ghost" onClick={fresh}><FilePlus2 size={16} aria-hidden /> New</button>
      </Head>
      <div className="page" style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 430px) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="card" style={{ padding: 16, display: 'grid', gap: 10 }}>
            <div className="row between"><b>{f.id ? agreementNo(f.no) : 'New agreement'}</b>
              <span className="chip" style={{ background: signed ? 'var(--green-tint)' : ended ? 'rgba(118,118,128,.14)' : 'var(--sunshine-tint)', color: signed ? '#15803D' : ended ? 'var(--ink-soft)' : '#6B4A00', textTransform: 'capitalize' }}>{f.status}</span></div>
            {field('Company on EON (for billing)', <select className="input" value={f.restaurant_id ?? ''} onChange={(e) => linkCompany(e.target.value)}>
              <option value="">Not linked yet</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>, 'Fees are tracked for the linked company once the agreement is signed.')}
            {field('Business type', seg('company_type', [['restaurant', 'Restaurant'], ['mart', 'Mart'], ['other', 'Other']]))}
            {field('Company name', <input className="input" maxLength={80} value={f.company_name ?? ''} onChange={(e) => set('company_name', e.target.value)} />)}
            {field('Owner name', <input className="input" maxLength={80} value={f.client_name ?? ''} onChange={(e) => set('client_name', e.target.value)} />)}
            <div className="grid2" style={{ gap: 10 }}>
              {field('CNIC (13 digits)', <input className="input tabular" inputMode="numeric" maxLength={13} value={f.client_cnic ?? ''} onChange={(e) => set('client_cnic', digits(e.target.value, 13))} />)}
              {field('Phone', <input className="input tabular" inputMode="numeric" maxLength={11} placeholder="03001234567" value={f.client_phone ?? ''} onChange={(e) => set('client_phone', digits(e.target.value, 11))} />)}
            </div>
            {field('Email (optional)', <input className="input" type="email" maxLength={120} value={f.client_email ?? ''} onChange={(e) => set('client_email', e.target.value.replace(/\s/g, ''))} />)}
            {field('Address / location', <input className="input" maxLength={160} value={f.location ?? ''} onChange={(e) => set('location', e.target.value)} />)}
          </div>

          <div className="card" style={{ padding: 16, display: 'grid', gap: 10 }}>
            <b>Fees</b>
            {field('Registration fee', money('registration_fee'))}
            <div>
              <label className="label">Discount on registration</label>
              <div className="seg" style={{ display: 'flex' }}>{[0, 10, 25, 50, 100].map((p) => <button key={p} type="button" style={{ flex: 1 }} className={f.registration_discount_pct === p ? 'on' : ''} onClick={() => set('registration_discount_pct', p)}>{p === 0 ? 'None' : `${p}%`}</button>)}</div>
              <div className="row" style={{ marginTop: 6, gap: 8 }}><span className="muted" style={{ fontSize: 13 }}>Custom %</span><input className="input tabular" style={{ width: 80 }} inputMode="numeric" maxLength={3} value={String(f.registration_discount_pct ?? 0)} onChange={(e) => set('registration_discount_pct', int(e.target.value, 100))} />
                <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 14 }}>{reg.waived ? 'Waived — nothing paid' : reg.net !== null ? `Pays ${pkr(reg.net)}` : ''}</span></div>
            </div>
            <div className="row between"><b style={{ fontSize: 14 }}>Free trial</b><button type="button" className={`toggle ${(f.free_trial_months ?? 0) > 0 ? 'on' : ''}`} role="switch" aria-checked={(f.free_trial_months ?? 0) > 0} aria-label="Free trial" onClick={() => set('free_trial_months', (f.free_trial_months ?? 0) > 0 ? 0 : 1)} /></div>
            {(f.free_trial_months ?? 0) > 0 && field('Free trial (months)', small('free_trial_months', 24, 1), 'Registration fee is due this many months after the agreement is signed. The platform fee is still paid on every order during the trial.')}
            <div className="grid2" style={{ gap: 10 }}>
              {field('Due day of month', small('due_day', 28, 1), '1–28')}
              {field('Grace days', small('grace_days', 30), 'Before hiding')}
              {field('Minimum period (months)', small('min_term_months', 36))}
              {field('Notice (days)', small('notice_days', 180))}
            </div>
            {field('Platform fee per order', money('platform_fee_per_order', 10000), 'Paid by customers, collected by the company’s riders.')}
            <div className="row between"><b style={{ fontSize: 14 }}>Featured listing</b><button type="button" className={`toggle ${f.featured ? 'on' : ''}`} role="switch" aria-checked={!!f.featured} aria-label="Featured listing" onClick={() => set('featured', !f.featured)} /></div>
            {f.featured && <div className="grid2" style={{ gap: 10 }}>{field('Featured fee', money('featured_fee'))}{field('For how many days', small('featured_days', 365, 1))}</div>}
          </div>

          <div className="card" style={{ padding: 16, display: 'grid', gap: 10 }}>
            <b>Payment & dates</b>
            {field('How the company pays', seg('payment_method', [['bank', 'Bank transfer'], ['wallet', 'JazzCash / Easypaisa']]))}
            {field('Account details', <input className="input" maxLength={200} placeholder="Account title · number" value={f.payment_details ?? ''} onChange={(e) => set('payment_details', e.target.value)} />)}
            <div className="grid2" style={{ gap: 10 }}>
              {field('Start date', <input className="input" type="date" value={f.start_date ?? ''} onChange={(e) => set('start_date', e.target.value)} />)}
              {field('Courts of (city)', <input className="input" maxLength={40} value={f.court_city ?? ''} onChange={(e) => set('court_city', e.target.value)} />)}
            </div>
            {field('Signing for ProSol', <input className="input" maxLength={80} value={f.eon_signatory ?? ''} onChange={(e) => set('eon_signatory', e.target.value)} />)}
            {field('Notes (optional)', <textarea className="input" rows={3} maxLength={600} style={{ resize: 'none', height: 80 }} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />)}
          </div>

          {err && <div className="err" role="alert"><CircleAlert size={16} aria-hidden />{err}</div>}
          {msg && <div className="chip" role="status" style={{ background: 'var(--green-tint)', color: '#15803D', padding: 10 }}><CircleCheck size={16} aria-hidden />{msg}</div>}
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <button className="btn btn-primary" disabled={!!busy} onClick={() => save()}><Save size={16} aria-hidden /> {busy ? 'Saving…' : 'Save'}</button>
            {!signed && !ended && <button className="btn btn-green" disabled={!!busy} onClick={sign}><FileSignature size={16} aria-hidden /> Mark as signed</button>}
            {signed && <button className="btn btn-ghost" disabled={!!busy} onClick={end}><Ban size={16} aria-hidden /> End agreement</button>}
            {f.id && f.status === 'draft' && <button className="btn btn-ghost" onClick={remove} aria-label="Delete draft"><Trash2 size={16} aria-hidden /></button>}
          </div>
        </div>

        <div className="card" style={{ padding: 12, position: 'sticky', top: 12 }}>
          <div className="row between" style={{ marginBottom: 8 }}><b>Preview</b><div className="row" style={{ gap: 6 }}>
            <button className="btn btn-ghost btn-sm" onClick={print}><Printer size={15} aria-hidden /> Print</button>
            <button className="btn btn-primary btn-sm" onClick={savePdf} disabled={busy === 'pdf'}><Download size={15} aria-hidden /> {busy === 'pdf' ? 'Making PDF…' : 'Save PDF'}</button></div></div>
          <iframe ref={frame} title="Agreement preview" srcDoc={html} style={{ width: '100%', height: 'calc(100vh - 150px)', border: 0, borderRadius: 12, background: '#EDEDF0' }} />
        </div>
      </div>
    </div>
  )
}
