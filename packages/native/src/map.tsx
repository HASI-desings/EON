import { colors } from '@eon/ui'
import Constants from 'expo-constants'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native'
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps'

type P = { lat: number; lng: number }
type C = { latitude: number; longitude: number }

/** Google Maps key baked in at build time (GitHub secret GOOGLE_MAPS_API_KEY → app.config.js → extra). */
const KEY: string = (Constants.expoConfig?.extra as any)?.mapsKey ?? ''
const toC = (p: P): C => ({ latitude: p.lat, longitude: p.lng })
/** A NaN / missing / out-of-range point makes Google Maps throw natively (the whole app closes), so drop it here. */
const valid = (p?: P | null): P | null =>
  p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && !(p.lat === 0 && p.lng === 0) ? p : null
const ANDROID = Platform.OS === 'android'
const NAROWAL: C = { latitude: 32.1014, longitude: 74.873 }

function metres(a: P, b: P) {
  const x = ((b.lng - a.lng) * Math.PI) / 180 * Math.cos(((a.lat + b.lat) * Math.PI) / 360)
  const y = ((b.lat - a.lat) * Math.PI) / 180
  return Math.sqrt(x * x + y * y) * 6371000
}

/** Google encoded-polyline → coordinates. */
function decode(s: string): C[] {
  const out: C[] = []
  let i = 0, lat = 0, lng = 0
  while (i < s.length) {
    for (const k of [0, 1]) {
      let shift = 0, res = 0, b: number
      do { b = s.charCodeAt(i++) - 63; res |= (b & 0x1f) << shift; shift += 5 } while (b >= 0x20)
      const d = res & 1 ? ~(res >> 1) : res >> 1
      if (k === 0) lat += d; else lng += d
    }
    out.push({ latitude: lat / 1e5, longitude: lng / 1e5 })
  }
  return out
}

/** Road route: Google Routes API (with our key) → free OSRM → null (caller draws a dashed straight line). */
async function fetchRoute(a: P, b: P, signal: AbortSignal): Promise<C[] | null> {
  if (KEY) {
    try {
      const r = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST', signal,
        headers: {
          'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY, 'X-Goog-FieldMask': 'routes.polyline.encodedPolyline',
          ...(Platform.OS === 'android' ? { 'X-Android-Package': Constants.expoConfig?.android?.package ?? '' } : { 'X-Ios-Bundle-Identifier': Constants.expoConfig?.ios?.bundleIdentifier ?? '' }),
        },
        body: JSON.stringify({
          origin: { location: { latLng: { latitude: a.lat, longitude: a.lng } } },
          destination: { location: { latLng: { latitude: b.lat, longitude: b.lng } } },
          travelMode: 'TWO_WHEELER', routingPreference: 'TRAFFIC_UNAWARE',
        }),
      })
      const j = await r.json()
      const enc = j?.routes?.[0]?.polyline?.encodedPolyline
      if (enc) return decode(enc)
    } catch (e) { if ((e as Error)?.name === 'AbortError') return null }
  }
  try {
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`, { signal })
    const j = await r.json()
    const pts = j?.routes?.[0]?.geometry?.coordinates as [number, number][] | undefined
    if (pts?.length) return pts.map(([lng, lat]) => ({ latitude: lat, longitude: lng }))
  } catch {}
  return null
}

/** Calm, warm map: hide POI/transit clutter so the route and pins carry the screen (Android / Google). */
const STYLE = [
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'landscape', stylers: [{ color: '#FBF4EC' }] },
  { featureType: 'water', stylers: [{ color: '#CFE3F2' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#FFE2C7' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
]

function Pin({ color, size }: { color: string; size: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, borderWidth: 3, borderColor: '#fff', ...shadow }} />
}

function RiderDot() {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }))
    loop.start(); return () => loop.stop()
  }, [v])
  return (
    <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: 46, height: 46, borderRadius: 23, backgroundColor: colors.saffron, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] }) }] }} />
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.saffron, borderWidth: 3, borderColor: '#fff', ...shadow }} />
    </View>
  )
}

/**
 * Live delivery map. Android: Google Maps (our API key). iPhone: Apple Maps (native, no key, smoothest).
 * The road route is drawn in EON orange over a white casing from the rider (or the restaurant before
 * pickup) to the customer, re-routed only when the rider really moved (>60 m or 45 s).
 */
export function LiveMap(props: { restaurant?: P | null; customer?: P | null; rider?: P | null; height?: number }) {
  const restaurant = valid(props.restaurant), customer = valid(props.customer), rider = valid(props.rider), height = props.height ?? 260
  const map = useRef<MapView>(null)
  // Android crashes ("Map size can't be 0") if the camera moves before the map has its size: wait for onMapReady.
  const ready = useRef(false)
  const [route, setRoute] = useState<C[] | null>(null)
  const last = useRef<{ from: P; at: number; to: P } | null>(null)
  const fitted = useRef(false)
  const from = rider ?? restaurant ?? null

  // re-route
  useEffect(() => {
    if (!from || !customer) { setRoute(null); return }
    const l = last.current
    if (l && metres(l.from, from) < 60 && Date.now() - l.at < 45000 && metres(l.to, customer) < 30) return
    last.current = { from, at: Date.now(), to: customer }
    const ac = new AbortController()
    fetchRoute(from, customer, ac.signal).then((r) => { if (!ac.signal.aborted) setRoute(r) })
    return () => ac.abort()
  }, [from?.lat, from?.lng, customer?.lat, customer?.lng])

  const points = useMemo(() => [restaurant, customer, rider].filter(Boolean).map((p) => toC(p as P)), [restaurant?.lat, restaurant?.lng, customer?.lat, customer?.lng, rider?.lat, rider?.lng])

  // frame everything once, then keep the moving rider in view
  const frame = () => {
    if (!ready.current || !map.current || !points.length) return
    if (points.length === 1) map.current.animateToRegion({ ...points[0], latitudeDelta: 0.012, longitudeDelta: 0.012 }, 400)
    else map.current.fitToCoordinates(points, { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true })
    fitted.current = true
  }
  useEffect(() => { if (!fitted.current) frame() }, [points.length])
  useEffect(() => {
    if (!rider || !ready.current || !fitted.current || !map.current) return
    map.current.getMapBoundaries().then((b) => {
      const inside = rider.lat < b.northEast.latitude && rider.lat > b.southWest.latitude && rider.lng < b.northEast.longitude && rider.lng > b.southWest.longitude
      if (!inside) map.current?.animateCamera({ center: toC(rider) }, { duration: 600 })
    }).catch(() => {})
  }, [rider?.lat, rider?.lng])

  const straight = !route && from && customer ? [toC(from), toC(customer)] : null
  const line = route ?? straight

  return (
    <View style={[s.box, { height }]} accessibilityLabel="Live map">
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        customMapStyle={Platform.OS === 'android' ? STYLE : undefined}
        mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
        initialRegion={{ ...(points[0] ?? NAROWAL), latitudeDelta: 0.03, longitudeDelta: 0.03 }}
        onMapReady={() => { ready.current = true; frame() }}
        showsPointsOfInterests={false}
        showsCompass={false}
        toolbarEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
        loadingEnabled
        loadingIndicatorColor={colors.saffron}
        loadingBackgroundColor={colors.saffronTint}
      >
        {line && <Polyline coordinates={line} strokeColor="#FFFFFF" strokeWidth={9} lineCap="round" lineJoin="round" zIndex={1} />}
        {line && <Polyline coordinates={line} strokeColor={colors.saffron} strokeWidth={5} lineCap="round" lineJoin="round" lineDashPattern={route ? undefined : [2, 10]} zIndex={2} />}
        {/* Android draws custom-view markers by snapshotting them into bitmaps — a native crash source on the
            new architecture (worst for the always-animating rider dot). Android uses Google's own pins instead. */}
        {restaurant && (ANDROID
          ? <Marker coordinate={toC(restaurant)} pinColor="violet" title="Restaurant" />
          : <Marker coordinate={toC(restaurant)} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} title="Restaurant"><Pin color={colors.ink} size={18} /></Marker>)}
        {customer && (ANDROID
          ? <Marker coordinate={toC(customer)} pinColor="green" title="Delivery" />
          : <Marker coordinate={toC(customer)} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} title="Delivery"><Pin color={colors.green} size={22} /></Marker>)}
        {rider && (ANDROID
          ? <Marker coordinate={toC(rider)} pinColor="orange" zIndex={10} title="Rider" />
          : <Marker coordinate={toC(rider)} anchor={{ x: 0.5, y: 0.5 }} zIndex={10} title="Rider"><RiderDot /></Marker>)}
      </MapView>
    </View>
  )
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 4 }
const s = StyleSheet.create({ box: { borderRadius: 22, overflow: 'hidden', backgroundColor: colors.saffronTint, borderWidth: 1, borderColor: colors.line } })
