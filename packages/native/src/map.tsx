import { colors } from '@eon/ui'
import { useEffect, useMemo, useRef } from 'react'
import { View } from 'react-native'
import { WebView as RNWebView } from 'react-native-webview'
const WebView = RNWebView as any

type P = { lat: number; lng: number }
/**
 * Live map without a Google Maps API key: Leaflet + CARTO/OpenStreetMap tiles inside a WebView.
 * Draws the road route in EON orange from the rider (or the restaurant before pickup) to the customer,
 * re-routing as the rider moves. Markers update in place (postMessage) so the rider glides.
 * If the free OSRM router is unreachable, a dashed straight line is shown instead.
 */
export function LiveMap({ restaurant, customer, rider, height = 260 }: { restaurant?: P | null; customer?: P | null; rider?: P | null; height?: number }) {
  const ref = useRef<any>(null)
  const html = useMemo(() => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
html,body,#m{margin:0;height:100%;background:${colors.canvas}}
.pin{border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.rider{position:relative;width:26px;height:26px}
.rider .dot{position:absolute;inset:0;border-radius:50%;background:${colors.saffron};border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35)}
.rider .pulse{position:absolute;inset:-10px;border-radius:50%;background:${colors.saffron};opacity:.25;animation:p 1.8s ease-out infinite}
@keyframes p{0%{transform:scale(.4);opacity:.45}100%{transform:scale(1.4);opacity:0}}
.leaflet-control-attribution{font-size:9px}
</style></head>
<body><div id="m"></div><script>
var m=L.map('m',{zoomControl:false,attributionControl:true}).setView([32.1014,74.873],14);
L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',{maxZoom:19,subdomains:'abcd',attribution:'© OpenStreetMap © CARTO'}).addTo(m);
function pin(c,s){return L.divIcon({className:'',html:'<div class="pin" style="width:'+s+'px;height:'+s+'px;background:'+c+'"></div>',iconSize:[s,s],iconAnchor:[s/2,s/2]})}
var riderIcon=L.divIcon({className:'',html:'<div class="rider"><div class="pulse"></div><div class="dot"></div></div>',iconSize:[26,26],iconAnchor:[13,13]});
var mk={},casing=null,line=null,lastFrom=null,lastAt=0,fitted=false;
function set(k,p,icon){if(!p)return;if(mk[k]){mk[k].setLatLng([p.lat,p.lng]);}else{mk[k]=L.marker([p.lat,p.lng],{icon:icon,zIndexOffset:k==='d'?1000:0}).addTo(m);}}
function dist(a,b){var R=6371000,x=(b.lng-a.lng)*Math.PI/180*Math.cos((a.lat+b.lat)*Math.PI/360),y=(b.lat-a.lat)*Math.PI/180;return Math.sqrt(x*x+y*y)*R}
function draw(pts,dashed){
  if(casing){m.removeLayer(casing);m.removeLayer(line)}
  casing=L.polyline(pts,{color:'#ffffff',weight:9,opacity:.95,lineCap:'round',lineJoin:'round'}).addTo(m);
  line=L.polyline(pts,{color:'${colors.saffron}',weight:5,opacity:1,lineCap:'round',lineJoin:'round',dashArray:dashed?'2 10':null}).addTo(m);
  if(!fitted){m.fitBounds(L.latLngBounds(pts).pad(0.25));fitted=true}
}
function route(a,b){
  var now=Date.now();
  if(lastFrom&&dist(lastFrom,a)<60&&now-lastAt<45000)return; // only re-route when the rider really moved
  lastFrom=a;lastAt=now;
  draw([[a.lat,a.lng],[b.lat,b.lng]],true);
  fetch('https://router.project-osrm.org/route/v1/driving/'+a.lng+','+a.lat+';'+b.lng+','+b.lat+'?overview=full&geometries=geojson')
    .then(function(r){return r.json()}).then(function(j){
      if(j&&j.routes&&j.routes[0]){draw(j.routes[0].geometry.coordinates.map(function(c){return [c[1],c[0]]}),false)}
    }).catch(function(){});
}
function upd(d){
  set('r',d.restaurant,pin('${colors.ink}',18));set('c',d.customer,pin('${colors.green}',20));set('d',d.rider,riderIcon);
  var from=d.rider||d.restaurant;
  if(from&&d.customer){route(from,d.customer)}
  else{var pts=Object.values(mk).map(function(x){return x.getLatLng()});if(pts.length>1&&!fitted){m.fitBounds(L.latLngBounds(pts).pad(0.3));fitted=true}else if(pts.length==1)m.setView(pts[0],15);}
  if(d.rider&&fitted&&!m.getBounds().pad(-0.1).contains([d.rider.lat,d.rider.lng]))m.panTo([d.rider.lat,d.rider.lng]);
}
document.addEventListener('message',function(e){upd(JSON.parse(e.data))});window.addEventListener('message',function(e){upd(JSON.parse(e.data))});
</script></body></html>`, [])
  useEffect(() => { ref.current?.postMessage(JSON.stringify({ restaurant, customer, rider })) }, [restaurant, customer, rider])
  return (
    <View style={{ height, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.saffronTint, borderWidth: 1, borderColor: colors.line }} accessibilityLabel="Live map">
      <WebView ref={ref} source={{ html }} originWhitelist={['*']} onLoadEnd={() => ref.current?.postMessage(JSON.stringify({ restaurant, customer, rider }))} scrollEnabled={false} />
    </View>
  )
}
