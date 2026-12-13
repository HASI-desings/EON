import { colors } from '@eon/ui'
import { useEffect, useMemo, useRef } from 'react'
import { View } from 'react-native'
import { WebView as RNWebView } from 'react-native-webview'
const WebView = RNWebView as any

type P = { lat: number; lng: number }
/**
 * Live map without a Google Maps API key: Leaflet + OpenStreetMap inside a WebView.
 * Markers update in place (postMessage) so the rider glides instead of the map reloading.
 */
export function LiveMap({ restaurant, customer, rider, height = 260 }: { restaurant?: P | null; customer?: P | null; rider?: P | null; height?: number }) {
  const ref = useRef<any>(null)
  const html = useMemo(() => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#m{margin:0;height:100%;background:${colors.canvas}} .pin{border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)}</style></head>
<body><div id="m"></div><script>
var m=L.map('m',{zoomControl:false,attributionControl:true}).setView([32.1014,74.873],14);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OSM'}).addTo(m);
function icon(c,s){return L.divIcon({className:'',html:'<div class="pin" style="width:'+s+'px;height:'+s+'px;background:'+c+'"></div>',iconSize:[s,s],iconAnchor:[s/2,s/2]})}
var mk={};function set(k,p,c,s){if(!p)return;if(mk[k]){mk[k].setLatLng([p.lat,p.lng]);}else{mk[k]=L.marker([p.lat,p.lng],{icon:icon(c,s)}).addTo(m);}}
function upd(d){set('r',d.restaurant,'${colors.ink}',18);set('c',d.customer,'${colors.green}',18);set('d',d.rider,'${colors.saffron}',24);
var pts=Object.values(mk).map(function(x){return x.getLatLng()});if(pts.length>1&&!window._fit){m.fitBounds(L.latLngBounds(pts).pad(0.3));window._fit=1}else if(pts.length==1)m.setView(pts[0],15);}
document.addEventListener('message',function(e){upd(JSON.parse(e.data))});window.addEventListener('message',function(e){upd(JSON.parse(e.data))});
</script></body></html>`, [])
  useEffect(() => { ref.current?.postMessage(JSON.stringify({ restaurant, customer, rider })) }, [restaurant, customer, rider])
  return (
    <View style={{ height, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.saffronTint }} accessibilityLabel="Live map">
      <WebView ref={ref} source={{ html }} originWhitelist={['*']} onLoadEnd={() => ref.current?.postMessage(JSON.stringify({ restaurant, customer, rider }))} scrollEnabled={false} />
    </View>
  )
}
