import * as maplibregl from 'maplibre-gl'
// MapLibre 6 runs its renderer in a module worker; let Vite bundle it and tell MapLibre where it is.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
maplibregl.setWorkerUrl(workerUrl)
import { CircleAlert, Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Head } from '../App'
import { errorText, sb, useLive } from '../lib/sb'

/** Zones and areas on an OpenStreetMap basemap. Click the map to drop a new area pin. */
export function Zones() {
  const el = useRef<HTMLDivElement>(null), map = useRef<maplibregl.Map | null>(null), markers = useRef<maplibregl.Marker[]>([])
  const [zones, setZones] = useState<any[]>([]), [areas, setAreas] = useState<any[]>([]), [rest, setRest] = useState<any[]>([])
  const [draft, setDraft] = useState<{ lat: number; lng: number; name: string; zone_id: string } | null>(null), [err, setErr] = useState('')

  const load = useCallback(async () => {
    const [z, a, r] = await Promise.all([
      sb.from('zones').select('id, name, active'), sb.rpc('admin_areas_geo').then((x) => x, () => ({ data: null })),
      sb.from('restaurants').select('id, name, status'),
    ])
    setZones(z.data ?? []); setRest(r.data ?? [])
    if (a?.data) setAreas(a.data as any[])
    else { const { data } = await sb.from('areas').select('id, name, zone_id, sort'); setAreas(data ?? []) }
  }, [])
  useEffect(() => { load() }, [load])
  useLive(['zones', 'areas'], load)

  useEffect(() => {
    if (!el.current || map.current) return
    map.current = new maplibregl.Map({
      container: el.current, center: [74.98, 32.22], zoom: 9.4,
      style: { version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '© OpenStreetMap contributors' } }, layers: [{ id: 'osm', type: 'raster', source: 'osm' }] },
    })
    map.current.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.current.on('click', (e: maplibregl.MapMouseEvent) => setDraft({ lat: +e.lngLat.lat.toFixed(5), lng: +e.lngLat.lng.toFixed(5), name: '', zone_id: '' }))
    return () => { map.current?.remove(); map.current = null }
  }, [])
  useEffect(() => {
    markers.current.forEach((m) => m.remove()); markers.current = []
    for (const a of areas) if (a.lat) {
      const dot = Object.assign(document.createElement('div'), { title: a.name })
      Object.assign(dot.style, { width: '14px', height: '14px', borderRadius: '50%', background: '#FF7A1A', border: '3px solid #fff', boxShadow: '0 2px 6px rgba(0,0,0,.3)' })
      markers.current.push(new maplibregl.Marker({ element: dot }).setLngLat([a.lng, a.lat]).setPopup(new maplibregl.Popup().setText(a.name)).addTo(map.current!))
    }
  }, [areas])

  async function addArea() {
    if (!draft?.name || !draft.zone_id) return setErr('Pick a zone and name the area')
    const { error } = await sb.from('areas').insert({ zone_id: draft.zone_id, name: draft.name, center: `SRID=4326;POINT(${draft.lng} ${draft.lat})` })
    if (error) setErr(errorText(error)); else { setDraft(null); load() }
  }
  return (
    <div>
      <Head title="Zones & areas" />
      <div className="page" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 14 }}>
        <div className="card" style={{ overflow: 'hidden', height: 620 }}><div ref={el} style={{ width: '100%', height: '100%' }} aria-label="Map of service areas" /></div>
        <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          {err && <div className="err" role="alert"><CircleAlert size={16} aria-hidden />{err}</div>}
          {draft && <div className="card" style={{ padding: 14 }}>
            <b>New area at {draft.lat}, {draft.lng}</b>
            <select className="input" style={{ marginTop: 8 }} aria-label="Zone" value={draft.zone_id} onChange={(e) => setDraft({ ...draft, zone_id: e.target.value })}><option value="">Zone…</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select>
            <input className="input" style={{ marginTop: 8 }} placeholder="Area name" aria-label="Area name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <button className="btn btn-primary" style={{ marginTop: 8, width: '100%' }} onClick={addArea}><Plus size={16} aria-hidden /> Add area</button>
          </div>}
          {zones.map((z) => (
            <div key={z.id} className="card" style={{ padding: 14 }}>
              <div className="row between"><b>{z.name}</b>
                <button className={`toggle ${z.active ? 'on' : ''}`} role="switch" aria-checked={z.active} aria-label={`${z.name} active`} onClick={async () => { await sb.from('zones').update({ active: !z.active }).eq('id', z.id); load() }} /></div>
              <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>{areas.filter((a) => a.zone_id === z.id).map((a) => a.name).join(' · ') || 'No areas'}</div>
              <div className="muted" style={{ fontSize: 13 }}>{rest.length} restaurants on EON</div>
            </div>))}
          <p className="muted" style={{ fontSize: 13 }}>Click anywhere on the map to add a delivery area.</p>
        </div>
      </div>
    </div>
  )
}
