import { DAY_NAMES, formatRs } from '@eon/shared'
import { SpotlightCard } from '@eon/ui/web'
import { CircleAlert, CircleCheck, Crown, ImagePlus, Loader2, Phone, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { PageHead, useRestaurant } from '../App'
import { errorText, fn, rpc, sb, uploadImage, useLive } from '../lib/sb'
import { checkRestaurant, clampNum, phoneInput, phoneOk } from '../lib/validate'

export function Settings() {
  const { r, role, reload } = useRestaurant()
  const isOwner = role === 'owner'
  const [f, setF] = useState<any>(r)
  const [msg, setMsg] = useState(''), [err, setErr] = useState('')
  const [fees, setFees] = useState<any>(null)
  // Load the form once per restaurant. Reloads (phone saved, live updates) must not wipe what's being typed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setF(r) }, [r.id])
  const loadFees = useCallback(() => { sb.from('fee_settings').select('*').eq('id', 1).single().then(({ data }) => setFees(data)) }, [])
  useEffect(() => { loadFees() }, [loadFees])
  useLive(['fee_settings'], loadFees)

  async function flags(p: { p_busy?: boolean; p_paused?: boolean }) {
    try { await rpc('set_restaurant_flags', { p_restaurant: r.id, p_busy: p.p_busy ?? null, p_paused: p.p_paused ?? null }); await reload() } catch (e) { setErr(errorText(e)) }
  }
  async function freeDelivery() {
    setErr('')
    const { error } = await sb.from('restaurants').update({ free_delivery: !r.free_delivery, updated_at: new Date().toISOString() }).eq('id', r.id)
    if (error) setErr(errorText(error)); else reload()
  }
  async function save() {
    setErr(''); setMsg('')
    const bad = checkRestaurant({ name: f.name, min_order: f.min_order, prep_time_min: f.prep_time_min, delivery_radius_m: f.delivery_radius_m })
    if (bad) { setErr(bad); return }
    const { error } = await sb.from('restaurants').update({
      name: f.name, description: f.description, min_order: Number(f.min_order), prep_time_min: Number(f.prep_time_min),
      delivery_radius_m: Number(f.delivery_radius_m), hours: f.hours, auto_print: f.auto_print, updated_at: new Date().toISOString(),
    }).eq('id', r.id)
    if (error) setErr(errorText(error)); else { setMsg('Saved'); reload() }
  }
  const setHours = (d: number, i: 0 | 1, v: string) => setF((x: any) => ({ ...x, hours: { ...x.hours, [d]: [[i === 0 ? v : x.hours?.[d]?.[0]?.[0] ?? '12:00', i === 1 ? v : x.hours?.[d]?.[0]?.[1] ?? '23:00']] } }))

  return (
    <div>
      <PageHead title="Settings" />
      <div className="page" style={{ display: 'grid', gap: 14, maxWidth: 980 }}>
        <PhoneCard />
        <div className="card" style={{ padding: 18 }}>
          <b>Right now</b>
          <div className="row between" style={{ marginTop: 12 }}><div><b>Busy mode</b><div className="muted" style={{ fontSize: 14 }}>Customers see longer delivery times.</div></div><button className={`toggle ${r.is_busy ? 'on' : ''}`} role="switch" aria-checked={r.is_busy} aria-label="Busy mode" onClick={() => flags({ p_busy: !r.is_busy })} /></div>
          <div className="row between" style={{ marginTop: 12 }}><div><b>Pause new orders</b><div className="muted" style={{ fontSize: 14 }}>You disappear from EON until you resume.</div></div><button className={`toggle ${r.is_paused ? 'on' : ''}`} role="switch" aria-checked={r.is_paused} aria-label="Pause new orders" onClick={() => flags({ p_paused: !r.is_paused })} /></div>
          {role !== 'cashier' && <div className="row between" style={{ marginTop: 12 }}><div><b>Free delivery</b><div className="muted" style={{ fontSize: 14 }}>Customers pay no delivery charge — orders show delivery as “Free”.</div></div><button className={`toggle ${r.free_delivery ? 'on' : ''}`} role="switch" aria-checked={!!r.free_delivery} aria-label="Free delivery" onClick={freeDelivery} /></div>}
          <div className="row between" style={{ marginTop: 12 }}><div><b>Auto-print receipt on accept</b><div className="muted" style={{ fontSize: 14 }}>Uses your default 80 mm printer.</div></div><button className={`toggle ${f.auto_print ? 'on' : ''}`} role="switch" aria-checked={!!f.auto_print} aria-label="Auto print" onClick={() => setF({ ...f, auto_print: !f.auto_print })} /></div>
        </div>
        {isOwner && <Pictures />}
        {isOwner && <div className="card" style={{ padding: 18 }}>
          <b>Restaurant</b>
          <div className="grid2" style={{ marginTop: 12 }}>
            <div><label className="label" htmlFor="sn">Name</label><input id="sn" className="input" maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="sm">Minimum order (Rs)</label><input id="sm" className="input" type="number" min={0} max={50000} step={10} value={f.min_order} onChange={(e) => setF({ ...f, min_order: clampNum(e.target.value, 0, 50000) })} /></div>
            <div><label className="label" htmlFor="st">Usual prep time (min)</label><input id="st" className="input" type="number" min={5} max={120} value={f.prep_time_min} onChange={(e) => setF({ ...f, prep_time_min: clampNum(e.target.value, 0, 120) })} /></div>
            <div><label className="label" htmlFor="sr">Delivery radius (km)</label><input id="sr" className="input" type="number" inputMode="decimal" step={0.5} value={Number.isFinite(Number(f.delivery_radius_m)) && f.delivery_radius_m !== '' ? f.delivery_radius_m / 1000 : ''} min={0.5} max={30} onChange={(e) => setF({ ...f, delivery_radius_m: e.target.value === '' ? '' : Math.round(Math.min(30, Math.max(0, Number(e.target.value))) * 1000) })} /></div>
          </div>
          <label className="label" htmlFor="sd" style={{ marginTop: 12 }}>Description</label><textarea id="sd" className="input" rows={3} maxLength={300} style={{ resize: 'none', height: 92 }} value={f.description ?? ''} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div className="muted" style={{ fontSize: 12, textAlign: 'right' }}>{(f.description ?? '').length}/300</div>
          <div className="label" style={{ marginTop: 14 }}>Opening hours (Pakistan time · close before open = past midnight · 00:00–00:00 = 24 h)</div>
          {DAY_NAMES.map((d, i) => (
            <div key={d} className="row" style={{ marginBottom: 6 }}><span style={{ width: 110 }}>{d}</span>
              <input className="input" style={{ width: 140 }} type="time" aria-label={`${d} opens`} value={f.hours?.[i]?.[0]?.[0] ?? ''} onChange={(e) => setHours(i, 0, e.target.value)} />
              <span>–</span><input className="input" style={{ width: 140 }} type="time" aria-label={`${d} closes`} value={f.hours?.[i]?.[0]?.[1] ?? ''} onChange={(e) => setHours(i, 1, e.target.value)} />
              <button className="btn btn-ghost btn-sm" onClick={() => setF((x: any) => ({ ...x, hours: { ...x.hours, [i]: [] } }))}>Closed</button></div>))}
        </div>}
        {(err || msg) && <div className={err ? 'err' : 'chip'} role="status" style={msg ? { background: 'var(--green-tint)', color: 'var(--green-deep)', padding: 10 } : undefined}>{err ? <><CircleAlert size={16} aria-hidden />{err}</> : <><CircleCheck size={16} aria-hidden />{msg}</>}</div>}
        <div><button className="btn btn-primary" onClick={save}>Save changes</button></div>

        <PlanBilling plan={r.plan} fees={fees} />
        {isOwner && <Staff />}
      </div>
    </div>
  )
}

/** The number riders and customers call. First thing on the page, and any staff member on shift can fix it. */
function PhoneCard() {
  const { r, reload } = useRestaurant()
  const [v, setV] = useState(r.phone ?? ''), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState('')
  useEffect(() => { setV(r.phone ?? '') }, [r.phone])
  const ok = phoneOk(r.phone), changed = v.trim() !== (r.phone ?? '')
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setMsg('')
    if (!phoneOk(v)) { setErr('Enter a number people can dial, like 0300 1234567 or 0542 123456.'); return }
    setBusy(true)
    try { await rpc('set_restaurant_phone', { p_restaurant: r.id, p_phone: v.trim() }); await reload(); setMsg('Saved — riders and customers will call this number.') }
    catch (x) { setErr(errorText(x)) } finally { setBusy(false) }
  }
  return (
    <form id="phone" className="card" onSubmit={save} style={{ padding: 18, border: ok ? undefined : '2px solid var(--coral, #E5484D)' }}>
      <div className="row between"><b className="row" style={{ gap: 8 }}><Phone size={18} aria-hidden /> Active phone number</b>
        {ok ? <span className="chip" style={{ background: 'var(--green-tint)', color: 'var(--green-deep)' }}><CircleCheck size={13} aria-hidden /> Working</span>
          : <span className="chip" style={{ background: 'var(--coral-tint)', color: '#8E1B1F' }}><CircleAlert size={13} aria-hidden /> Missing or wrong</span>}</div>
      <p className="muted" style={{ margin: '6px 0 12px', fontSize: 14 }}>The number on duty right now. Riders and customers tap it to call you — change it whenever a different phone is at the counter.</p>
      <div className="row" style={{ gap: 10 }}>
        <input className="input tabular" style={{ flex: 1, fontSize: 18, letterSpacing: '.02em' }} inputMode="tel" autoComplete="tel" placeholder="03001234567" aria-label="Active phone number" maxLength={11}
          value={v} onChange={(e) => { setV(phoneInput(e.target.value)); setMsg('') }} />
        <button className="btn btn-primary" disabled={busy || !changed} style={{ minWidth: 120 }}>{busy ? <><Loader2 size={16} className="spin" aria-hidden /> Saving</> : 'Save number'}</button>
      </div>
      {(err || msg) && <div className={err ? 'err' : 'chip'} role="status" style={{ marginTop: 10, ...(msg ? { background: 'var(--green-tint)', color: 'var(--green-deep)', padding: 10 } : {}) }}>{err ? <><CircleAlert size={16} aria-hidden />{err}</> : <><CircleCheck size={16} aria-hidden />{msg}</>}</div>}
    </form>
  )
}

function PlanBilling({ plan, fees }: { plan: string; fees: any }) {
  const plans = [
    { id: 'own_delivery', name: 'Own Delivery', price: `${fees?.commission_own_delivery_pct ?? 0}% commission`, perks: ['Your own ordering link', 'Your riders deliver', 'Kitchen + rider apps'] },
    { id: 'marketplace', name: 'Marketplace', price: `${fees?.commission_marketplace_pct ?? 10}% commission`, perks: ['Listed in the EON customer app', 'Shown in Food Finder', 'Promos & featured slots'] },
  ]
  return (
    <div className="card" style={{ padding: 18 }}>
      <b>Plan & billing</b>
      <div className="grid2" style={{ marginTop: 12 }}>
        {plans.map((p) => (
          <SpotlightCard key={p.id} style={{ padding: 16, border: plan === p.id ? '2px solid var(--saffron)' : undefined }}>
            <div className="row between"><b style={{ fontSize: 18 }}>{p.name}</b>{plan === p.id && <span className="chip" style={{ background: 'var(--saffron-tint)', color: 'var(--saffron-deep)' }}><Crown size={13} aria-hidden /> Current</span>}</div>
            <div className="muted" style={{ margin: '4px 0 8px' }}>{p.price}</div>
            {p.perks.map((x) => <div key={x} className="row" style={{ fontSize: 14 }}><CircleCheck size={14} color="var(--green)" aria-hidden /> {x}</div>)}
          </SpotlightCard>))}
      </div>
      <p className="muted" style={{ fontSize: 14 }}>Featured slot: {formatRs(fees?.featured_slot_fee_monthly ?? 5000)}/month. To switch plans, message EON support on WhatsApp — plan changes are confirmed by our team.</p>
    </div>
  )
}

function Staff() {
  const { r } = useRestaurant()
  const [list, setList] = useState<any[]>([]), [f, setF] = useState({ email: '', password: '', full_name: '', role: 'cashier' }), [err, setErr] = useState('')
  const load = useCallback(() => { sb.from('restaurant_staff').select('user_id, role, profiles(full_name)').eq('restaurant_id', r.id).then(({ data }) => setList(data ?? [])) }, [r.id])
  useEffect(() => { load() }, [load])
  return (
    <div className="card" style={{ padding: 18 }}>
      <b>Staff logins</b>
      <table className="t" style={{ marginTop: 8 }}><tbody>{list.map((s) => <tr key={s.user_id}><td>{s.profiles?.full_name ?? '—'}</td><td style={{ textTransform: 'capitalize' }}>{s.role}</td>
        <td style={{ textAlign: 'right' }}>{s.role !== 'owner' && <button className="btn btn-ghost btn-sm" aria-label="Remove" onClick={async () => { try { await fn('restaurant-admin', { action: 'remove_staff', restaurant_id: r.id, user_id: s.user_id }); load() } catch (e) { setErr(errorText(e)) } }}><Trash2 size={14} /></button>}</td></tr>)}</tbody></table>
      <form className="grid4" style={{ marginTop: 12, alignItems: 'end' }} onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await fn('restaurant-admin', { action: 'add_staff', restaurant_id: r.id, ...f }); setF({ email: '', password: '', full_name: '', role: 'cashier' }); load() } catch (e) { setErr(errorText(e)) } }}>
        <input className="input" placeholder="Name" aria-label="Staff name" maxLength={60} value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
        <input className="input" placeholder="Email" aria-label="Staff email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" placeholder="Password (8+)" aria-label="Staff password" type="password" minLength={8} maxLength={72} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <div className="row"><select className="input" aria-label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="cashier">Cashier</option><option value="manager">Manager</option></select><button className="btn btn-primary" aria-label="Add staff"><Plus size={16} /></button></div>
      </form>
      {err && <div className="err" role="alert" style={{ marginTop: 10 }}><CircleAlert size={16} aria-hidden />{err}</div>}
    </div>
  )
}

/** Background (cover) and logo pictures customers see on the restaurant's page and card. Saved the moment they upload. */
function Pictures() {
  const { r, reload } = useRestaurant()
  const [busy, setBusy] = useState(''), [preview, setPreview] = useState(''), [err, setErr] = useState('')
  async function put(kind: 'cover_url' | 'logo_url', file?: File | null) {
    if (!file || busy) return
    setErr(''); setBusy(kind)
    const local = URL.createObjectURL(file); setPreview(local)
    try {
      const url = await uploadImage(`restaurants/${r.id}`, file)
      await new Promise<void>((res) => { const im = new Image(); im.onload = im.onerror = () => res(); im.src = url })
      const { error } = await sb.from('restaurants').update({ [kind]: url, updated_at: new Date().toISOString() }).eq('id', r.id)
      if (error) throw error
      await reload()
    } catch (e) { setErr(errorText(e)) } finally { setBusy(''); setPreview(''); URL.revokeObjectURL(local) }
  }
  async function clear(kind: 'cover_url' | 'logo_url') {
    setErr('')
    const { error } = await sb.from('restaurants').update({ [kind]: null }).eq('id', r.id)
    if (error) setErr(errorText(error)); else reload()
  }
  const slot = ({ kind, title, hint, wide }: { kind: 'cover_url' | 'logo_url'; title: string; hint: string; wide?: boolean }) => (
    <div>
      <div className="label">{title}</div>
      <label className={`pic-drop ${busy === kind ? 'uploading' : ''}`} aria-busy={busy === kind} style={{ aspectRatio: wide ? '16 / 7' : '1 / 1', backgroundImage: busy === kind && preview ? `url(${preview})` : r[kind] ? `url(${r[kind]})` : undefined }}>
        <input type="file" accept="image/png,image/jpeg,image/webp,.jpg,.jpeg,.png,.webp" hidden disabled={!!busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; put(kind, file) }} />
        {busy === kind && <span className="thumb-spin" aria-hidden />}
        {!r[kind] && busy !== kind && <span className="row muted"><ImagePlus size={18} aria-hidden /> Choose a picture</span>}
        {(r[kind] || busy === kind) && <span className="pic-change">{busy === kind ? 'Uploading…' : 'Change'}</span>}
      </label>
      <div className="row between" style={{ marginTop: 6 }}><span className="muted" style={{ fontSize: 13 }}>{hint}</span>
        {r[kind] && <button className="btn btn-ghost btn-sm" onClick={() => clear(kind)}>Remove</button>}</div>
    </div>
  )
  return (
    <div className="card" style={{ padding: 18 }}>
      <b>Pictures customers see</b>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2.2fr) minmax(0,1fr)', gap: 16, marginTop: 12 }}>
        {slot({ kind: 'cover_url', title: 'Background picture', hint: 'Shown behind your name on your page and card. Wide photo works best.', wide: true })}
        {slot({ kind: 'logo_url', title: 'Logo', hint: 'Square works best.' })}
      </div>
      {err && <div className="err" role="alert" style={{ marginTop: 10 }}><CircleAlert size={16} aria-hidden />{err}</div>}
    </div>
  )
}
