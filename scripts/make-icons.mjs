// Renders public/icon.svg into every PNG size Safari / the PWA manifest need.
import sharp from 'sharp'
import { readFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const svg = await readFile(root + 'public/icon.svg')
const out = root + 'public/icons/'
await mkdir(out, { recursive: true })

const sizes = [['icon-1024', 1024], ['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180], ['favicon-32', 32]]
for (const [name, size] of sizes) {
  await sharp(svg, { density: 300 }).resize(size, size).png().toFile(out + name + '.png')
}
// Maskable: icon inset to the 80% safe zone on a solid ink square
const inner = await sharp(svg, { density: 300 }).resize(410, 410).png().toBuffer()
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#0B0D10' } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(out + 'maskable-512.png')
console.log('✓ icons generated in public/icons')
