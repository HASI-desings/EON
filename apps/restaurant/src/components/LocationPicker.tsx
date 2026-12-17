import L from 'leaflet'
import { LocateFixed, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

// Leaflet draws plain image tiles with the DOM — no WebGL/GPU needed, so the map shows on every PC
// (MapLibre needs WebGL2 and stayed blank on machines whose graphics driver Chromium blocks).
const TILES = [
  { url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', subdomains: 'abcd', attribution: '© OpenStreetMap contributors © CARTO' },
  { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', subdomains: 'abc', attribution: '© OpenStreetMap contributors' },
]

/**
 * Looks a preset area up on OpenStreetMap (Nominatim) for its exact coordinates.
 * Returns null when offline or not found; the caller then keeps the area's saved centre.
 */
export async function geocodeArea(area: string, city: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const q = encodeURIComponent(`${area}, ${city}, Punjab, Pakistan`)
    const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1&countrycodes=pk`, { headers: { 'Accept-Language': 'en' } })
    if (!r.ok) return null
    const [hit] = await r.json()
    return hit ? { lat: +Number(hit.lat).toFixed(6), lng: +Number(hit.lon).toFixed(6) } : null
  } catch { return null }
}

/** Map with a draggable pin. Click anywhere or drag the pin to set the exact spot. */
export function LocationPicker({ lat, lng, onChange, height = 260 }: { lat: number; lng: number; onChange: (p: { lat: number; lng: number }) => void; height?: number }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null), pin = useRef<L.Marker | null>(null)
  const cb = useRef(onChange); cb.current = onChange
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { center: [lat, lng], zoom: 16, zoomControl: true, attributionControl: true })
    m.attributionControl.setPrefix(false)
    // Primary tiles; if they fail a few times (blocked network, outage) switch to the backup server once.
    let which = 0, fails = 0
    const layer = (i: number) => L.tileLayer(TILES[i].url, { subdomains: TILES[i].subdomains, attribution: TILES[i].attribution, maxZoom: 19, crossOrigin: false })
    let tiles = layer(0).addTo(m)
    const onErr = () => { if (which === 0 && ++fails >= 4) { which = 1; m.removeLayer(tiles); tiles = layer(1).addTo(m); tiles.on('tileerror', onErr) } }
    tiles.on('tileerror', onErr)
    const icon = L.divIcon({ className: 'map-pin-wrap', html: '<div class="map-pin"></div>', iconSize: [26, 34], iconAnchor: [13, 36] })
    const mk = L.marker([lat, lng], { draggable: true, icon, keyboard: true, title: 'Drag to your door' }).addTo(m)
    const emit = (p: L.LatLng) => cb.current({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })
    mk.on('dragend', () => emit(mk.getLatLng()))
    m.on('click', (e: L.LeafletMouseEvent) => { mk.setLatLng(e.latlng); emit(e.latlng) })
    // The picker often mounts inside an animating card; re-measure whenever its box changes size.
    const ro = new ResizeObserver(() => m.invalidateSize())
    ro.observe(el.current)
    map.current = m; pin.current = mk
    return () => { ro.disconnect(); m.remove(); map.current = null; pin.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Follow outside changes (preset picked, coordinates typed).
  useEffect(() => {
    const mk = pin.current, m = map.current; if (!mk || !m || !Number.isFinite(lat) || !Number.isFinite(lng)) return
    const cur = mk.getLatLng()
    if (Math.abs(cur.lat - lat) > 1e-6 || Math.abs(cur.lng - lng) > 1e-6) { mk.setLatLng([lat, lng]); m.flyTo([lat, lng], Math.max(m.getZoom(), 15), { duration: 0.6 }) }
  }, [lat, lng])

  return (
    <div style={{ position: 'relative' }}>
      <div ref={el} className="map-box" style={{ height }} aria-label="Map — click or drag the pin to your restaurant’s exact spot" />
      <button type="button" className="btn btn-ghost btn-sm map-locate" disabled={locating} onClick={() => {
        setLocating(true)
        navigator.geolocation.getCurrentPosition((p) => { setLocating(false); cb.current({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }) }, () => setLocating(false), { enableHighAccuracy: true, timeout: 10000 })
      }}><LocateFixed size={14} aria-hidden /> {locating ? 'Finding you…' : 'My location'}</button>
      <div className="muted" style={{ fontSize: 12, marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}><MapPin size={12} aria-hidden /> Click the map or drag the pin to your exact door.</div>
    </div>
  )
}
