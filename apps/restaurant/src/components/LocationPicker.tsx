import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { LocateFixed, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

maplibregl.setWorkerUrl(workerUrl)

const STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: { carto: { type: 'raster', tileSize: 256, attribution: '© OpenStreetMap contributors © CARTO',
    tiles: ['a', 'b', 'c', 'd'].map((s) => `https://${s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png`) } },
  layers: [{ id: 'carto', type: 'raster', source: 'carto' }],
}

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
  const map = useRef<maplibregl.Map | null>(null), pin = useRef<maplibregl.Marker | null>(null)
  const cb = useRef(onChange); cb.current = onChange
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    if (!el.current) return
    const m = new maplibregl.Map({ container: el.current, style: STYLE, center: [lng, lat], zoom: 15, attributionControl: { compact: true } })
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    const dot = document.createElement('div') // MapLibre positions this with transform; the rotated drop shape lives inside
    const shape = document.createElement('div'); shape.className = 'map-pin'; dot.appendChild(shape)
    const mk = new maplibregl.Marker({ element: dot, draggable: true, anchor: 'bottom' }).setLngLat([lng, lat]).addTo(m)
    const emit = (p: maplibregl.LngLat) => cb.current({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })
    mk.on('dragend', () => emit(mk.getLngLat()))
    m.on('click', (e: maplibregl.MapMouseEvent) => { mk.setLngLat(e.lngLat); emit(e.lngLat) })
    map.current = m; pin.current = mk
    return () => { m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Follow outside changes (preset picked, coordinates typed).
  useEffect(() => {
    const mk = pin.current, m = map.current; if (!mk || !m || !Number.isFinite(lat) || !Number.isFinite(lng)) return
    const cur = mk.getLngLat()
    if (Math.abs(cur.lat - lat) > 1e-6 || Math.abs(cur.lng - lng) > 1e-6) { mk.setLngLat([lng, lat]); m.easeTo({ center: [lng, lat], duration: 600 }) }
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
