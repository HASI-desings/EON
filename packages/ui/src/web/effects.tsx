/**
 * Animated components adapted from React Bits (reactbits.dev — copy-in components, MIT/Commons Clause)
 * and re-tuned for EON: tokens, <300 ms interactions, and prefers-reduced-motion respected.
 *  SplitText · ShinyText · CountUp · SpotlightCard · Aurora · Magnet · AnimatedList · OrbitMark · GradientText
 */
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export function SplitText({ text, className, delay = 0, stagger = 0.025, as: Tag = 'span' }: { text: string; className?: string; delay?: number; stagger?: number; as?: 'span' | 'h1' | 'h2' | 'p' }) {
  const reduce = useReducedMotion()
  const MotionTag = motion[Tag] as typeof motion.span
  if (reduce) return <Tag className={className}>{text}</Tag>
  return (
    <MotionTag className={className} aria-label={text} initial="hidden" animate="show" transition={{ staggerChildren: stagger, delayChildren: delay }}>
      {text.split(' ').map((word, wi) => (
        <span key={wi} aria-hidden style={{ display: 'inline-block', whiteSpace: 'pre' }}>
          {[...word].map((ch, i) => (
            <motion.span key={i} style={{ display: 'inline-block' }}
              variants={{ hidden: { y: '0.6em', opacity: 0, filter: 'blur(4px)' }, show: { y: 0, opacity: 1, filter: 'blur(0px)', transition: { duration: 0.28, ease: [0.2, 0.7, 0.2, 1] } } }}>
              {ch}
            </motion.span>
          ))}
          {wi < text.split(' ').length - 1 ? ' ' : ''}
        </span>
      ))}
    </MotionTag>
  )
}

export const ShinyText = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`shiny ${className}`}>{children}</span>

export const GradientText = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <span style={{ background: 'linear-gradient(90deg, #C2410C, #FF7A1A 45%, #FFC83D)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', ...style }}>{children}</span>
)

export function CountUp({ to, from = 0, duration = 0.9, format = (n: number) => Math.round(n).toLocaleString('en-US'), className }: { to: number; from?: number; duration?: number; format?: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const last = useRef(from)
  useEffect(() => {
    if (!inView || !ref.current) return
    if (reduce) { ref.current.textContent = format(to); last.current = to; return }
    const c = animate(last.current, to, { duration, ease: 'easeOut', onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v) } })
    last.current = to
    return () => c.stop()
  }, [to, inView, reduce, duration, format])
  return <span ref={ref} className={`tabular ${className ?? ''}`}>{format(from)}</span>
}

export function SpotlightCard({ children, className = '', style, onClick }: { children: ReactNode; className?: string; style?: CSSProperties; onClick?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <div ref={ref} className={`card spotlight ${className}`} style={style} onClick={onClick}
      onMouseMove={(e) => { const r = ref.current!.getBoundingClientRect(); ref.current!.style.setProperty('--mx', `${e.clientX - r.left}px`); ref.current!.style.setProperty('--my', `${e.clientY - r.top}px`) }}>
      {children}
    </div>
  )
}

export const Aurora = () => <div className="aurora" aria-hidden><span /><span /><span /></div>

/** Pulls its child gently toward the cursor. `max` caps the pull in px so it never drifts over neighbours. */
export function Magnet({ children, strength = 0.25, max = 8, block }: { children: ReactNode; strength?: number; max?: number; block?: boolean }) {
  const x = useMotionValue(0), y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 300, damping: 20 }), sy = useSpring(y, { stiffness: 300, damping: 20 })
  const reduce = useReducedMotion()
  return (
    <motion.div style={{ x: sx, y: sy, display: block ? 'block' : 'inline-block' }}
      onMouseMove={(e) => { if (reduce) return; const r = e.currentTarget.getBoundingClientRect(); const c = (v: number) => Math.max(-max, Math.min(max, v)); x.set(c((e.clientX - r.left - r.width / 2) * strength)); y.set(c((e.clientY - r.top - r.height / 2) * strength)) }}
      onMouseLeave={() => { x.set(0); y.set(0) }}>
      {children}
    </motion.div>
  )
}

/** Items slide/pop in as they arrive (used by the kanban and live lists). */
export const AnimatedItem = ({ children, layoutId, i = 0 }: { children: ReactNode; layoutId?: string; i?: number }) => (
  <motion.div layout layoutId={layoutId} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }} transition={{ duration: 0.24, delay: Math.min(i, 8) * 0.03, ease: [0.2, 0.7, 0.2, 1] }}>
    {children}
  </motion.div>
)

/** The EON mark, with the dot travelling around the ring. */
export function OrbitMark({ size = 36, spin = true }: { size?: number; spin?: boolean }) {
  const reduce = useReducedMotion()
  const s = size, c = s / 2, r = s * 0.36, w = s * 0.11
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} role="img" aria-label="EON">
      <circle cx={c} cy={c} r={r} fill="none" stroke="#FFEDDF" strokeWidth={w} />
      <path d={`M ${c + r * Math.cos(2.356)} ${c + r * Math.sin(2.356)} A ${r} ${r} 0 1 1 ${c + r * Math.cos(-0.61)} ${c + r * Math.sin(-0.61)}`} fill="none" stroke="#FF7A1A" strokeWidth={w} strokeLinecap="round" />
      <g>
        <circle cx={c + r * Math.cos(-0.61)} cy={c + r * Math.sin(-0.61)} r={w * 1.05} fill="#C2410C" />
        {spin && !reduce && <animateTransform attributeName="transform" type="rotate" from={`0 ${c} ${c}`} to={`360 ${c} ${c}`} dur="6s" repeatCount="indefinite" />}
      </g>
      <circle cx={c} cy={c} r={r * 0.2} fill="#1F1A17" />
    </svg>
  )
}

/** Small hook: re-render every `ms` (clocks, "x min ago"). */
export function useTick(ms = 30_000) {
  const [, set] = useState(0)
  useEffect(() => { const t = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(t) }, [ms])
}
