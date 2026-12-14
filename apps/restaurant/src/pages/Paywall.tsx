import { Aurora, OrbitMark } from '@eon/ui/web'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, CircleAlert, KeyRound, LifeBuoy, LockKeyhole, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRestaurant } from '../App'
import { errorText, rpc, sb } from '../lib/sb'
import { openSupport, waUrl } from '../lib/support'

/** Reads a PostGIS point (hex EWKB like 0101000020E6100000… or WKT POINT(lng lat)) → {lat, lng}. */
export function readPoint(v: unknown): { lat: number; lng: number } | null {
  const s = String(v ?? '')
  const wkt = /POINT\(([-\d.]+) ([-\d.]+)\)/.exec(s)
  if (wkt) return { lng: +wkt[1], lat: +wkt[2] }
  if (!/^[0-9a-fA-F]{42,}$/.test(s)) return null
  const bytes = new Uint8Array(s.match(/../g)!.map((h) => parseInt(h, 16)))
  const dv = new DataView(bytes.buffer), le = bytes[0] === 1
  const type = dv.getUint32(1, le), off = type & 0x20000000 ? 9 : 5
  return { lng: dv.getFloat64(off, le), lat: dv.getFloat64(off + 8, le) }
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
function hoursText(h: Record<string, string[][]> | null | undefined) {
  if (!h || !Object.keys(h).length) return 'Not set'
  const spans = [0, 1, 2, 3, 4, 5, 6].map((d) => (h[d] ?? []).map(([a, b]) => `${a}–${b}`).join(', ') || 'Closed')
  return spans.every((x) => x === spans[0]) ? `Every day ${spans[0]}` : spans.map((x, i) => `${DAYS[i]} ${x}`).join('; ')
}

/**
 * Activation paywall, shown after "Finish setup" until EON's code is entered.
 * Nothing here unlocks the restaurant by itself: the database only sets status = 'approved' when
 * redeem_activation_code() receives the exact single-use code the admin issued (5 tries per hour).
 */
export function Paywall() {
  const { r, reload } = useRestaurant()
  const [view, setView] = useState<'code' | 'contact'>('code')
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [details, setDetails] = useState('')

  useEffect(() => {
    (async () => {
      const [{ data: u }, { data: area }] = await Promise.all([
        sb.auth.getUser(),
        r.area_id ? sb.from('areas').select('name, zones(name)').eq('id', r.area_id).maybeSingle() : Promise.resolve({ data: null }),
      ])
      const p = readPoint(r.location)
      const map = p ? `https://maps.google.com/?q=${p.lat.toFixed(6)},${p.lng.toFixed(6)}` : ''
      const zone = (area as any)?.zones?.name
      setDetails([
        `Restaurant: ${r.name}`,
        `Owner: ${u.user?.user_metadata?.full_name || '—'} (${u.user?.email ?? '—'})`,
        `Phone: ${r.phone || '—'}`,
        `City / area: ${zone ? `${zone} · ` : ''}${(area as any)?.name ?? '—'}`,
        `Address: ${r.address_line || '—'}`,
        map && `Location: ${map}`,
        `Hours: ${hoursText(r.hours)}`,
        `Prep time: ${r.prep_time_min} min · Delivery radius: ${(r.delivery_radius_m / 1000).toLocaleString()} km · Minimum order: Rs ${Number(r.min_order).toLocaleString()}`,
        r.cuisines?.length ? `Cuisines: ${r.cuisines.join(', ')}` : '',
        `Plan: ${r.plan === 'marketplace' ? 'EON riders (marketplace)' : 'Own delivery'}`,
      ].filter(Boolean).join('\n'))
    })()
  }, [r])

  const message = `Assalam o Alaikum EON team!\nI want to register my restaurant on EON.\n\n${details}\n\nPlease tell me the price and payment details, and the procedure for getting my activation code.`
  const whatsapp = waUrl(message)

  // "Get code" → this page → WhatsApp opens by itself after a short moment.
  const [count, setCount] = useState(3)
  useEffect(() => {
    if (view !== 'contact' || !details) return
    setCount(3)
    const t = setInterval(() => setCount((c) => {
      if (c <= 1) { clearInterval(t); window.open(whatsapp, '_blank'); return 0 }
      return c - 1
    }), 1000)
    return () => clearInterval(t)
  }, [view, details, whatsapp])

  async function redeem(e: React.FormEvent) {
    e.preventDefault(); setErr('')
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (clean.length !== 10) { setErr('The activation code has 10 letters and numbers, like ABCDE-23456.'); return }
    setBusy(true)
    try {
      const res = await rpc<{ ok: boolean; reason?: string; left?: number }>('redeem_activation_code', { p_restaurant: r.id, p_code: clean })
      if (res.ok) { await reload(); return }
      setErr(res.reason === 'too_many_attempts'
        ? 'Too many wrong codes. For security, please wait one hour or message EON on WhatsApp.'
        : `That code isn’t right for ${r.name}.${res.left != null ? ` ${Math.max(res.left, 0)} ${res.left === 1 ? 'try' : 'tries'} left this hour.` : ''}`)
    } catch (x) { setErr(errorText(x)) } finally { setBusy(false) }
  }
  const pretty = (v: string) => { const c = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); return c.length > 5 ? `${c.slice(0, 5)}-${c.slice(5)}` : c }

  return (
    <div className="login"><Aurora />
      <div className="card" style={{ position: 'relative', padding: 30, width: 'min(520px, 94vw)', maxHeight: 'calc(100vh - 32px)', overflow: 'auto' }}>
        <AnimatePresence mode="wait">
          {view === 'code' ? (
            <motion.form key="code" onSubmit={redeem} noValidate initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              <div className="row between"><OrbitMark size={36} /><span className="chip" style={{ background: 'var(--sunshine-tint)', color: '#6B4A00' }}><LockKeyhole size={12} aria-hidden /> Locked</span></div>
              <h2 style={{ margin: '16px 0 6px' }}>Activate {r.name}</h2>
              <p className="muted" style={{ marginTop: 0 }}>Setup is done. Enter the activation code from EON to go live — until then customers can’t see your restaurant.</p>
              <label className="label" htmlFor="ac">Activation code</label>
              <input id="ac" className="input tabular" autoFocus autoComplete="off" spellCheck={false} placeholder="ABCDE-23456"
                style={{ fontSize: 24, letterSpacing: '.12em', textAlign: 'center', fontWeight: 800 }} value={code} onChange={(e) => setCode(pretty(e.target.value))} />
              {err && <div className="err" role="alert" style={{ marginTop: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
              <button className="btn btn-primary" style={{ width: '100%', marginTop: 16 }} disabled={busy}><KeyRound size={18} aria-hidden />{busy ? 'Checking…' : 'Activate'}</button>
              <button type="button" className="btn btn-ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => setView('contact')}><MessageCircle size={18} aria-hidden /> Get code</button>
              <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => openSupport(r.name)}><LifeBuoy size={14} aria-hidden /> Reach Support</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => sb.auth.signOut()}>Sign out</button>
              </div>
            </motion.form>
          ) : (
            <motion.div key="contact" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setView('code')}><ArrowLeft size={14} aria-hidden /> Back</button>
              <h2 style={{ margin: '16px 0 6px' }}>Get your activation code</h2>
              <p className="muted" style={{ marginTop: 0 }}>Message <b>EON (+92 314 1481275)</b> on WhatsApp. We’ll reply with the price, payment details and how you receive your code. Your restaurant details are already in the message.</p>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, background: 'rgba(118,118,128,.1)', borderRadius: 14, padding: 14, maxHeight: 220, overflow: 'auto', margin: '10px 0' }}>{details ? message : 'Preparing your details…'}</pre>
              <a className="btn btn-green" style={{ width: '100%', textDecoration: 'none' }} href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden /> {count > 0 ? `Opening WhatsApp in ${count}…` : 'Open WhatsApp again'}</a>
              <button className="btn btn-ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => setView('code')}><KeyRound size={18} aria-hidden /> I have my code</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
