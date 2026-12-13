import { ALL_DAY } from '@eon/shared'
import { Aurora, OrbitMark, SplitText } from '@eon/ui/web'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert, LocateFixed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRestaurant } from '../App'
import { errorText, sb } from '../lib/sb'

/** First-run wizard: where you are, when you're open, how you deliver. */
export function Setup() {
  const { r, reload } = useRestaurant()
  const [step, setStep] = useState(0)
  const [areas, setAreas] = useState<any[]>([])
  const [f, setF] = useState({ area_id: '', address_line: '', lat: 32.1014, lng: 74.873, open: '12:00', close: '23:30', allDay: false, prep_time_min: 20, delivery_radius_m: 5000, min_order: 300, cuisines: '' })
  const [err, setErr] = useState('')
  useEffect(() => { sb.from('areas').select('id, name, center, zones(name)').order('sort').then(({ data }) => setAreas(data ?? [])) }, [])

  async function finish() {
    setErr('')
    const hours = f.allDay ? ALL_DAY : Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [[f.open, f.close]]]))
    const { error } = await sb.from('restaurants').update({
      area_id: f.area_id || null, address_line: f.address_line, location: `SRID=4326;POINT(${f.lng} ${f.lat})`, hours,
      prep_time_min: f.prep_time_min, delivery_radius_m: f.delivery_radius_m, min_order: f.min_order,
      cuisines: f.cuisines.split(',').map((s) => s.trim()).filter(Boolean), setup_complete: true, updated_at: new Date().toISOString(),
    }).eq('id', r.id)
    if (error) setErr(errorText(error)); else reload()
  }
  const steps = [
    <div key="where"><h2>Where is {r.name}?</h2>
      <label className="label" htmlFor="ar">Area</label>
      <select id="ar" className="input" value={f.area_id} onChange={(e) => setF({ ...f, area_id: e.target.value })}><option value="">Choose…</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.zones?.name} · {a.name}</option>)}</select>
      <label className="label" htmlFor="ad" style={{ marginTop: 12 }}>Street address & landmark</label><input id="ad" className="input" value={f.address_line} onChange={(e) => setF({ ...f, address_line: e.target.value })} placeholder="Railway Road, near Jamia Masjid" />
      <div className="grid2" style={{ marginTop: 12 }}>
        <div><label className="label" htmlFor="la">Latitude</label><input id="la" className="input" type="number" step="0.0001" value={f.lat} onChange={(e) => setF({ ...f, lat: Number(e.target.value) })} /></div>
        <div><label className="label" htmlFor="lo">Longitude</label><input id="lo" className="input" type="number" step="0.0001" value={f.lng} onChange={(e) => setF({ ...f, lng: Number(e.target.value) })} /></div>
      </div>
      <button className="btn btn-ghost btn-sm" style={{ marginTop: 10 }} onClick={() => navigator.geolocation.getCurrentPosition((p) => setF((x) => ({ ...x, lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) })))}><LocateFixed size={14} aria-hidden /> Use this computer’s location</button>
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
        <div><label className="label" htmlFor="pt">Usual prep time (min)</label><input id="pt" className="input" type="number" min={5} max={120} value={f.prep_time_min} onChange={(e) => setF({ ...f, prep_time_min: Number(e.target.value) })} /></div>
        <div><label className="label" htmlFor="rd">Delivery radius (km)</label><input id="rd" className="input" type="number" min={0.5} max={30} step={0.5} value={f.delivery_radius_m / 1000} onChange={(e) => setF({ ...f, delivery_radius_m: Math.round(Number(e.target.value) * 1000) })} /></div>
        <div><label className="label" htmlFor="mo">Minimum order (Rs)</label><input id="mo" className="input" type="number" min={0} value={f.min_order} onChange={(e) => setF({ ...f, min_order: Number(e.target.value) })} /></div>
        <div><label className="label" htmlFor="cu">Cuisines (comma separated)</label><input id="cu" className="input" value={f.cuisines} onChange={(e) => setF({ ...f, cuisines: e.target.value })} placeholder="Burgers, Fast Food" /></div>
      </div>
      <p className="muted">Next: add your riders and menu. You need at least one joined rider to receive orders.</p>
    </div>,
  ]
  return (
    <div className="login"><Aurora />
      <div className="card" style={{ position: 'relative', padding: 30, width: 'min(560px, 92vw)' }}>
        <div className="row between"><OrbitMark size={36} /><span className="muted">Step {step + 1} of {steps.length}</span></div>
        <div className="bar" style={{ width: `${((step + 1) / steps.length) * 100}%`, margin: '14px 0', transition: 'width .25s' }} />
        <h1 style={{ fontSize: 15, color: 'var(--saffron-deep)', margin: 0 }}><SplitText text="Let’s set up your kitchen" /></h1>
        <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>{steps[step]}</motion.div></AnimatePresence>
        {err && <div className="err" role="alert"><CircleAlert size={16} aria-hidden />{err}</div>}
        <div className="row" style={{ marginTop: 18 }}>
          {step > 0 && <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
          <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => (step < steps.length - 1 ? setStep(step + 1) : finish())}>{step < steps.length - 1 ? 'Continue' : 'Finish setup'}</button>
        </div>
      </div>
    </div>
  )
}
