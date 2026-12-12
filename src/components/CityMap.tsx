import { useId, useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { AREAS } from '../data/areas'

/**
 * Hand-drawn stylised map of Narowal (fictional geometry), 600×420 viewBox.
 * The delivery route is one SVG path. The rider marker is placed with
 * getPointAtLength(progress × totalLength), recomputed whenever progress changes.
 */
export const ROUTE_D = 'M150,120 C175,95 237.5,82.5 300,82.5 L300,205 L380,250 C420,270 450,285 470,300'

const ROADS: { d: string; w: number }[] = [
  { d: 'M150,120 C200,70 400,70 450,120 C500,170 500,250 450,300 C400,350 200,350 150,300 C100,250 100,170 150,120Z', w: 9 }, // Circular Rd
  { d: 'M0,212 L600,200', w: 6 }, // Railway Rd
  { d: 'M300,205 C380,150 460,110 600,52', w: 7 }, // Zafarwal Rd
  { d: 'M150,120 C120,80 90,40 40,0', w: 6 }, // Shakargarh Rd
  { d: 'M300,0 L300,420', w: 6 }, // Civil Lines spine
  { d: 'M300,205 L380,250 C420,270 450,285 470,300 L600,350', w: 5 }, // Kachehri → Model Town
  { d: 'M110,420 C170,340 230,280 300,205', w: 5 }, // Sadar
  { d: 'M0,300 C80,290 120,300 150,300', w: 4 },
  { d: 'M450,120 C500,110 550,140 600,150', w: 4 },
  { d: 'M470,300 L500,420', w: 4 },
]

function makeBlocks() {
  const out: { x: number; y: number; w: number; h: number; o: number }[] = []
  let seed = 11
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  for (let y = 10; y < 410; y += 27) for (let x = 8; x < 592; x += 31) {
    const r = rnd()
    if (r < 0.3) continue
    out.push({ x: x + rnd() * 4, y: y + rnd() * 3, w: 18 + rnd() * 9, h: 14 + rnd() * 7, o: 0.025 + rnd() * 0.05 })
  }
  return out
}
const BLOCKS = makeBlocks()

export function CityMap({ progress = 0, showRoute = true, showRider = true, labels = true, className = '' }: {
  progress?: number; showRoute?: boolean; showRider?: boolean; labels?: boolean; className?: string
}) {
  const id = useId().replace(/:/g, '')
  const ref = useRef<SVGPathElement>(null)
  const [pt, setPt] = useState({ x: 150, y: 120, a: 0 })
  const p = Math.max(0, Math.min(1, progress))

  useLayoutEffect(() => {
    const path = ref.current
    if (!path) return
    const L = path.getTotalLength()
    const a = path.getPointAtLength(p * L)
    const b = path.getPointAtLength(Math.min(L, p * L + 2))
    setPt({ x: a.x, y: a.y, a: Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI) })
  }, [p])

  return (
    <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <radialGradient id={`${id}-bg`} cx="0.5" cy="0.45" r="0.75">
          <stop offset="0" stopColor="#14171C" />
          <stop offset="1" stopColor="#0A0C0F" />
        </radialGradient>
        <linearGradient id={`${id}-canal`} x1="0" x2="1">
          <stop offset="0" stopColor="#123446" />
          <stop offset="0.5" stopColor="#1A4A5E" />
          <stop offset="1" stopColor="#123446" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#fff" strokeOpacity="0.018" />
        </pattern>
      </defs>

      <rect width="600" height="420" fill={`url(#${id}-bg)`} />
      <rect width="600" height="420" fill={`url(#${id}-grid)`} />

      {/* city blocks */}
      <g>{BLOCKS.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={3} fill="#fff" fillOpacity={b.o} />)}</g>

      {/* park */}
      <ellipse cx="300" cy="140" rx="46" ry="26" fill="#3DDC97" fillOpacity="0.05" stroke="#3DDC97" strokeOpacity="0.12" />

      {/* canal */}
      <path d="M0,372 C140,335 250,405 380,362 C470,333 540,382 600,352" fill="none" stroke="#0B0D10" strokeWidth="22" />
      <path d="M0,372 C140,335 250,405 380,362 C470,333 540,382 600,352" fill="none" stroke={`url(#${id}-canal)`} strokeWidth="14" strokeLinecap="round" />
      <path d="M0,372 C140,335 250,405 380,362 C470,333 540,382 600,352" fill="none" stroke="#7FD3F0" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="6 10" className="animate-dash" />
      <text x="548" y="380" className="fill-[#5FA9C4]" fontSize="8" fontFamily="JetBrains Mono" letterSpacing="1.5" opacity="0.7">CANAL</text>

      {/* roads */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ROADS.map((r, i) => <path key={`o${i}`} d={r.d} stroke="#07080A" strokeWidth={r.w + 4} />)}
        {ROADS.map((r, i) => <path key={`i${i}`} d={r.d} stroke="#262A32" strokeWidth={r.w} />)}
        {ROADS.map((r, i) => <path key={`c${i}`} d={r.d} stroke="#3A3F48" strokeWidth={0.8} strokeDasharray="4 8" />)}
      </g>

      {/* railway */}
      <g fill="none">
        <path d="M0,158 L600,128" stroke="#07080A" strokeWidth="8" />
        <path d="M0,158 L600,128" stroke="#4B4F58" strokeWidth="6" strokeDasharray="1.5 5" />
        <path d="M0,155.5 L600,125.5" stroke="#6B707A" strokeWidth="0.8" />
        <path d="M0,160.5 L600,130.5" stroke="#6B707A" strokeWidth="0.8" />
      </g>
      <text x="16" y="150" fontSize="7.5" fontFamily="JetBrains Mono" letterSpacing="1.5" fill="#6B707A">RAILWAY LINE</text>

      {/* area labels */}
      {labels && AREAS.map((a) => (
        <g key={a.id} transform={`translate(${a.x} ${a.y})`}>
          <circle r="2.6" fill="#8A8F98" fillOpacity="0.8" />
          <text x="6" y="3" fontSize="8.5" fontFamily="JetBrains Mono" fill="#8A8F98" letterSpacing="0.6">{a.name.toUpperCase()}</text>
        </g>
      ))}

      {/* route */}
      <path ref={ref} d={ROUTE_D} fill="none" stroke="none" />
      {showRoute && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={ROUTE_D} stroke="#FF8A1F" strokeOpacity="0.18" strokeWidth="9" />
          <motion.path d={ROUTE_D} stroke="#FF8A1F" strokeWidth="3" filter={`url(#${id}-glow)`}
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1] }} />
          <path d={ROUTE_D} stroke="#FFD9B0" strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="3 9" className="animate-dash" />
          <path d={ROUTE_D} pathLength={1} stroke="#3DDC97" strokeWidth="3.5" strokeDasharray={`${p} 1`} filter={`url(#${id}-glow)`} />
        </g>
      )}

      {/* restaurant pin */}
      <g transform="translate(150 120)">
        <circle r="13" fill="#FF8A1F" fillOpacity="0.14" />
        <circle r="7.5" fill="#FF8A1F" stroke="#0B0D10" strokeWidth="2" />
        <path d="M-3,-1.5 h6 M-3,1.5 h6" stroke="#0B0D10" strokeWidth="1.4" strokeLinecap="round" />
      </g>
      {/* customer pin */}
      <g transform="translate(470 300)">
        <circle r="13" fill="#3DDC97" fillOpacity="0.14" />
        <circle r="7.5" fill="#0B0D10" stroke="#3DDC97" strokeWidth="2.2" />
        <path d="M-3.2,1.5 V-0.5 L0,-3.4 L3.2,-0.5 V1.5 Z" fill="#3DDC97" />
      </g>

      {/* rider */}
      {showRider && (
        <g transform={`translate(${pt.x} ${pt.y})`}>
          <circle r="8" fill="none" stroke="#FF8A1F" strokeWidth="1.5">
            <animate attributeName="r" values="8;24" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.7;0" dur="1.8s" repeatCount="indefinite" />
          </circle>
          <circle r="10" fill="#FF8A1F" fillOpacity="0.2" />
          <g transform={`rotate(${pt.a})`}>
            <circle r="6.5" fill="#FF8A1F" stroke="#F4EFE6" strokeWidth="2" />
            <path d="M-1.5,-2.5 L2.8,0 L-1.5,2.5 Z" fill="#0B0D10" />
          </g>
        </g>
      )}
    </svg>
  )
}
