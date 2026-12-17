import { ALL_DAY } from '@eon/shared'
import { Aurora, OrbitMark, SplitText } from '@eon/ui/web'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRestaurant } from '../App'
import { errorText, sb } from '../lib/sb'
import { checkRestaurant, phoneInput, phoneOk } from '../lib/validate'
import { LocationPicker, geocodeArea } from '../components/LocationPicker'

/** First-run wizard: where you are, when you're open, how you deliver. */
export function Setup() {
  const { r, reload } = useRestaurant()
  const [step, setStep] = useState(0)
  const [areas, setAreas] = useState<any[]>([])
  const [f, setF] = useState({ phone: phoneOk(r.phone) ? r.phone ?? '' : '', area_id: '', address_line: '', lat: 32.1014, lng: 74.873, open: '12:00', close: '23:30', allDay: false, prep_time_min: 20, delivery_radius_m: 5000, min_order: 300, cuisines: '' })
  const [err, setErr] = useState(''), [finding, setFinding] = useState(false)
  useEffect(() => { sb.rpc('areas_with_coords').then(({ data }) => setAreas(data ?? [])) }, [])

  /** Preset picked → jump to its saved centre at once, then refine with OpenStreetMap's exact spot. */
  async function pickArea(id: string) {
    const a = areas.find((x) => x.id === id)
    setF((x) => ({ ...x, area_id: id, ...(a ? { lat: a.lat, lng: a.lng } : {}) }))
    if (!a) return
    setFinding(true)
    const hit = await geocodeArea(a.name, a.zone_name)
    setFinding(false)
    // only accept a result that is really in that town (within ~6 km of the preset)
    if (hit && Math.hypot(hit.lat - a.lat, (hit.lng - a.lng) * Math.cos(a.lat * Math.PI / 180)) * 111 < 6) setF((x) => (x.area_id === id ? { ...x, ...hit } : x))
  }

  const stepError = (i: number) =>
    i === 0 ? (!phoneOk(f.phone) ? 'Enter your restaurant’s phone number, like 0300 1234567 — riders and customers call this number.' : !f.area_id ? 'Choose your area from the list.' : f.address_line.trim().length < 4 ? 'Write your street address and a landmark, so riders can find you.' : checkRestaurant({ lat: f.lat, lng: f.lng }))
      : i === 1 ? (!f.allDay && (!f.open || !f.close) ? 'Choose your opening and closing time.' : null)
        : checkRestaurant({ prep_time_min: f.prep_time_min, delivery_radius_m: f.delivery_radius_m, min_order: f.min_order })
  function next() {
    const e = stepError(step); if (e) { setErr(e); return }
    setErr(''); if (step < steps.length - 1) setStep(step + 1); else finish()
  }

  async function finish() {
    setErr('')
    for (const i of [0, 1, 2]) { const e = stepError(i); if (e) { setStep(i); setErr(e); return } }
    const hours = f.allDay ? ALL_DAY : Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [[f.open, f.close]]]))
    const { error } = await sb.from('restaurants').update({
      phone: f.phone.trim(), area_id: f.area_id || null, address_line: f.address_line, location: `SRID=4326;POINT(${f.lng} ${f.lat})`, hours,
      prep_time_min: f.prep_time_min, delivery_radius_m: f.delivery_radius_m, min_order: f.min_order,
      cuisines: f.cuisines.split(',').map((s) => s.trim()).filter(Boolean), setup_complete: true, updated_at: new Date().toISOString(),
    }).eq('id', r.id)
    if (error) setErr(errorText(error)); else reload()
  }
  const steps = [
    <div key="where"><h2>Where is {r.name}?</h2>
      <label className="label" htmlFor="pn">Restaurant phone (riders &amp; customers call this)</label>
      <input id="pn" className="input" inputMode="numeric" autoComplete="tel" maxLength={11} value={f.phone} onChange={(e) => setF({ ...f, phone: phoneInput(e.target.value) })} placeholder="03001234567" />
      <label className="label" htmlFor="ar" style={{ marginTop: 12 }}>Area {finding && <span className="muted" style={{ fontWeight: 500 }}>· finding exact spot…</span>}</label>
      <select id="ar" className="input" value={f.area_id} onChange={(e) => pickArea(e.target.value)}><option value="">Choose…</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.zone_name} · {a.name}</option>)}</select>
      <label className="label" htmlFor="ad" style={{ marginTop: 12 }}>Street address & landmark</label><input id="ad" className="input" value={f.address_line} onChange={(e) => setF({ ...f, address_line: e.target.value })} placeholder="Railway Road, near Jamia Masjid" />
      <div style={{ marginTop: 12 }}><LocationPicker lat={f.lat} lng={f.lng} height={230} onChange={(p) => setF((x) => ({ ...x, ...p }))} /></div>
      <div className="grid2" style={{ marginTop: 10 }}>
        <div><label className="label" htmlFor="la">Latitude</label><input id="la" className="input tabular" type="number" step="0.000001" value={f.lat} onChange={(e) => setF({ ...f, lat: Number(e.target.value) })} /></div>
        <div><label className="label" htmlFor="lo">Longitude</label><input id="lo" className="input tabular" type="number" step="0.000001" value={f.lng} onChange={(e) => setF({ ...f, lng: Number(e.target.value) })} /></div>
      </div>
    </div>,
    <div key="when"><h2>When are you open?</h2>
      <label className="row"><input type="checkbox" checked={f.allDay} onChange={(e) => setF({ ...f, allDay: e.target.checked })} /> Open 24 hours</label>
      {!f.allDay && <div className="grid2" style={{ marginTop: 12 }}>
        <div><label className="label" htmlFor="op">Opens</label><input id="op" className="input" type="time" value={f.open} onChange={(e) => setF({ ...f, open: e.target.value })} /></div>
        <div><label className="label" htmlFor="cl">Closes</label><input id="cl" className="input" type="time" value={f.close} onChange={(e) => setF({ ...f, close: e.target.value })} /></div></div>}
      <p className="muted">You can set different hours per day later in Settings.</p>
    </div>,
    <div key="how"><h2>How do you deliver?</h2>
      <div className="grid2">
        <div><label className="label" htmlFor="pt">Usual prep time (min)</label><input id="pt" className="input" type="number" inputMode="numeric" min={5} max={120} value={Number.isFinite(f.prep_time_min) ? f.prep_time_min : ''} onChange={(e) => setF({ ...f, prep_time_min: e.target.value === '' ? NaN : Math.min(120, Math.max(0, Math.round(Number(e.target.value)))) })} /></div>
        <div><label className="label" htmlFor="rd">Delivery radius (km)</label><input id="rd" className="input" type="number" inputMode="decimal" step={0.5} min={0.5} max={30} value={Number.isFinite(f.delivery_radius_m) ? f.delivery_radius_m / 1000 : ''} onChange={(e) => setF({ ...f, delivery_radius_m: e.target.value === '' ? NaN : Math.round(Math.min(30, Math.max(0, Number(e.target.value))) * 1000) })} /></div>
        <div><label className="label" htmlFor="mo">Minimum order (Rs)</label><input id="mo" className="input" type="number" inputMode="numeric" min={0} max={50000} step={10} value={Number.isFinite(f.min_order) ? f.min_order : ''} onChange={(e) => setF({ ...f, min_order: e.target.value === '' ? NaN : Math.min(50000, Math.max(0, Math.round(Number(e.target.value)))) })} /></div>
        <div><label className="label" htmlFor="cu">Cuisines (comma separated)</label><input id="cu" className="input" maxLength={80} value={f.cuisines} onChange={(e) => setF({ ...f, cuisines: e.target.value })} placeholder="Burgers, Fast Food" /></div>
      </div>
      <p className="muted">Next: activate your restaurant with a code from EON, then add your riders and menu.</p>
    </div>,
  ]
  return (
    <div className="login"><Aurora />
      <div className="card" style={{ position: 'relative', padding: 30, width: 'min(600px, 94vw)', maxHeight: 'calc(100vh - 32px)', overflow: 'auto' }}>
        <div className="row between"><OrbitMark size={36} /><span className="muted">Step {step + 1} of {steps.length}</span></div>
        <div className="bar" style={{ width: `${((step + 1) / steps.length) * 100}%`, margin: '14px 0', transition: 'width .25s' }} />
        <h1 style={{ fontSize: 15, color: 'var(--saffron-deep)', margin: 0 }}><SplitText text="Let’s set up your kitchen" /></h1>
        <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>{steps[step]}</motion.div></AnimatePresence>
        {err && <div className="err" role="alert"><CircleAlert size={16} aria-hidden />{err}</div>}
        <div className="row" style={{ marginTop: 18 }}>
          {step > 0 && <button className="btn btn-ghost" onClick={() => { setErr(''); setStep(step - 1) }}>Back</button>}
          <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={next}>{step < steps.length - 1 ? 'Continue' : 'Finish setup'}</button>
        </div>
      </div>
    </div>
  )
}
