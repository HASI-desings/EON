export interface LatLng { lat: number; lng: number }

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/** Rough ETA: prep time + ~4 min/km on a bike in town + 5 min handover. */
export const etaMinutes = (prepMin: number, km: number) => Math.round(prepMin + km * 4 + 5)

/** Parse a PostGIS geography returned as GeoJSON or EWKT/"POINT(lng lat)". */
export function parsePoint(v: unknown): LatLng | null {
  if (!v) return null
  if (typeof v === 'object' && v && 'coordinates' in v) {
    const c = (v as { coordinates: number[] }).coordinates
    return { lng: c[0], lat: c[1] }
  }
  if (typeof v === 'string') {
    const m = v.match(/POINT\(([-\d.]+) ([-\d.]+)\)/i)
    if (m) return { lng: Number(m[1]), lat: Number(m[2]) }
  }
  return null
}
export const toWkt = (p: LatLng) => `SRID=4326;POINT(${p.lng} ${p.lat})`

/** Interpolate along a polyline, t in [0,1] — used for map animation and GPS simulation. */
export function alongRoute(route: LatLng[], t: number): LatLng {
  if (route.length === 1) return route[0]
  const segs = route.slice(1).map((p, i) => haversineKm(route[i], p))
  const total = segs.reduce((a, b) => a + b, 0)
  let d = Math.max(0, Math.min(1, t)) * total
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) {
      const k = segs[i] === 0 ? 0 : Math.min(1, d / segs[i])
      return { lat: route[i].lat + (route[i + 1].lat - route[i].lat) * k, lng: route[i].lng + (route[i + 1].lng - route[i].lng) * k }
    }
    d -= segs[i]
  }
  return route[route.length - 1]
}
