// Generates every icon/splash size from the orbit mark (packages/ui orbitSvg) → assets/brand/.
// Android adaptive (foreground + bg colour), favicon, Electron .ico (PNG-in-ICO) and .icns (ic10/ic09/ic08).
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const CANVAS = '#FFF8F1', SAFFRON = '#FF7A1A', TINT = '#FFEDDF', DEEP = '#C2410C', INK = '#1F1A17'
function orbit(size, { bg = CANVAS, padding = 0.2, dotAngle = -35, rounded = true } = {}) {
  const c = size / 2, r = (size / 2) * (1 - padding * 2) * 0.82, s = size * 0.075, a = (dotAngle * Math.PI) / 180
  const dx = c + r * Math.cos(a), dy = c + r * Math.sin(a)
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  ${bg ? `<rect width="${size}" height="${size}" rx="${rounded ? size * 0.225 : 0}" fill="${bg}"/>` : ''}
  <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${TINT}" stroke-width="${s}"/>
  <path d="M ${c + r * Math.cos(2.356)} ${c + r * Math.sin(2.356)} A ${r} ${r} 0 1 1 ${dx} ${dy}" fill="none" stroke="${SAFFRON}" stroke-width="${s}" stroke-linecap="round"/>
  <circle cx="${dx}" cy="${dy}" r="${s * 1.05}" fill="${DEEP}"/>
  <circle cx="${c}" cy="${c}" r="${r * 0.2}" fill="${INK}"/></svg>`)
}
const out = 'assets/brand'
mkdirSync(out, { recursive: true })
const png = (svg, size) => sharp(svg).resize(size, size).png().toBuffer()

const jobs = {
  'icon.png': [orbit(1024, { rounded: false }), 1024],               // Expo app icon (stores round it)
  'icon-rounded.png': [orbit(1024), 1024],                             // desktop / web
  'adaptive-foreground.png': [orbit(1024, { bg: null, padding: 0.3 }), 1024],
  'splash.png': [orbit(1024, { bg: null, padding: 0.25 }), 1024],
  'favicon.png': [orbit(256), 48],
  'apple-touch-icon.png': [orbit(360, { rounded: false }), 180],
  'og.png': null,
}
for (const [name, j] of Object.entries(jobs)) if (j) writeFileSync(`${out}/${name}`, await png(j[0], j[1]))

// .ico — PNG entries are valid in ICO since Vista
const icoSizes = [16, 24, 32, 48, 64, 128, 256]
const icoPngs = await Promise.all(icoSizes.map((s) => png(orbit(512), s)))
const head = Buffer.alloc(6 + 16 * icoSizes.length)
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(icoSizes.length, 4)
let off = head.length
icoSizes.forEach((s, i) => {
  const e = 6 + i * 16
  head.writeUInt8(s >= 256 ? 0 : s, e); head.writeUInt8(s >= 256 ? 0 : s, e + 1)
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6)
  head.writeUInt32LE(icoPngs[i].length, e + 8); head.writeUInt32LE(off, e + 12); off += icoPngs[i].length
})
writeFileSync(`${out}/icon.ico`, Buffer.concat([head, ...icoPngs]))

// .icns — ic10 (1024), ic09 (512), ic08 (256) PNG chunks
const chunks = await Promise.all([['ic10', 1024], ['ic09', 512], ['ic08', 256]].map(async ([t, s]) => {
  const d = await png(orbit(1024), s); const h = Buffer.alloc(8); h.write(t, 0, 'ascii'); h.writeUInt32BE(d.length + 8, 4); return Buffer.concat([h, d])
}))
const body = Buffer.concat(chunks); const ih = Buffer.alloc(8); ih.write('icns', 0, 'ascii'); ih.writeUInt32BE(body.length + 8, 4)
writeFileSync(`${out}/icon.icns`, Buffer.concat([ih, body]))

// Open-graph card for the download page
const og = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${CANVAS}"/>
<text x="560" y="300" font-family="Plus Jakarta Sans, Arial" font-weight="800" font-size="140" fill="${INK}">EON</text>
<text x="565" y="380" font-family="Plus Jakarta Sans, Arial" font-weight="600" font-size="40" fill="#6B625B">Food from Narowal’s best kitchens</text></svg>`)
const mark = await png(orbit(1024), 360)
writeFileSync(`${out}/og.png`, await sharp(og).composite([{ input: mark, left: 140, top: 135 }]).png().toBuffer())
console.log('icons →', out)
