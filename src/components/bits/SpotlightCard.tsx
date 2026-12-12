import { useRef, type ReactNode, type CSSProperties } from 'react'

/** React Bits–style SpotlightCard: a soft radial light follows the cursor. */
export function SpotlightCard({ children, className = '', color = 'rgba(255,138,31,0.16)', onClick }: { children: ReactNode; className?: string; color?: string; onClick?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <div ref={ref} onMouseMove={onMove} onClick={onClick} className={`group relative overflow-hidden ${className}`} style={{ '--spot': color } as CSSProperties}>
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: 'radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), var(--spot), transparent 62%)' }} />
      {children}
    </div>
  )
}
