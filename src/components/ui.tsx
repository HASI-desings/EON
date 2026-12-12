import { motion } from 'framer-motion'
import { Minus, Plus, Star } from 'lucide-react'
import { cx, initials } from '../lib'

export function Switch({ on, onChange, size = 'md' }: { on: boolean; onChange: (v: boolean) => void; size?: 'sm' | 'md' }) {
  const w = size === 'sm' ? 'w-9 h-5' : 'w-11 h-6'
  const k = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onChange(!on) }}
      className={cx('relative flex shrink-0 items-center rounded-full p-0.5 transition-colors', w, on ? 'bg-mint/90 justify-end' : 'bg-white/10 justify-start')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 34 }} className={cx('rounded-full bg-cream shadow', k)} />
    </button>
  )
}

export function Stars({ value, size = 12, onPick }: { value: number; size?: number; onPick?: (n: number) => void }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.button key={n} type="button" whileTap={onPick ? { scale: 1.35 } : undefined} onClick={() => onPick?.(n)} disabled={!onPick}
          className={onPick ? 'cursor-pointer' : 'cursor-default'}>
          <Star size={size} className={n <= value ? 'fill-saffron text-saffron' : 'text-white/20'} />
        </motion.button>
      ))}
    </span>
  )
}

export function Stepper({ qty, onChange, small }: { qty: number; onChange: (d: number) => void; small?: boolean }) {
  const b = small ? 'h-6 w-6' : 'h-7 w-7'
  return (
    <div className="flex items-center gap-1 rounded-full bg-saffron/10 p-0.5 ring-1 ring-saffron/30">
      <button className={cx(b, 'grid place-items-center rounded-full text-saffron hover:bg-saffron/20')} onClick={(e) => { e.stopPropagation(); onChange(-1) }}><Minus size={13} /></button>
      <motion.span key={qty} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-5 text-center font-mono text-xs">{qty}</motion.span>
      <button className={cx(b, 'grid place-items-center rounded-full bg-saffron text-ink')} onClick={(e) => { e.stopPropagation(); onChange(1) }}><Plus size={13} /></button>
    </div>
  )
}

export function Avatar({ name, hue = 24, size = 36 }: { name: string; hue?: number; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full font-display text-[0.8em] font-semibold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${hue} 95% 68%), hsl(${hue + 25} 90% 55%))` }}>
      {initials(name)}
    </span>
  )
}

export function StatusChip({ status }: { status: 'online' | 'offline' | 'delivery' }) {
  const map = {
    online: ['bg-mint/10 text-mint ring-mint/30', 'Online'],
    delivery: ['bg-saffron/10 text-saffron ring-saffron/30', 'On delivery'],
    offline: ['bg-white/5 text-muted ring-white/10', 'Offline'],
  } as const
  const [c, l] = map[status]
  return <span className={cx('chip ring-1', c)}><span className={cx('h-1.5 w-1.5 rounded-full', status === 'online' ? 'bg-mint' : status === 'delivery' ? 'bg-saffron' : 'bg-muted')} />{l}</span>
}
