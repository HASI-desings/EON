import { motion } from 'framer-motion'
import { Crown, Truck } from 'lucide-react'
import { actions, useStore } from '../store'
import { cx } from '../lib'

export function PlanToggle({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const { plan } = useStore()
  const opts = [
    { k: 'free' as const, label: 'Own Delivery', sub: 'Free', icon: Truck },
    { k: 'paid' as const, label: 'Marketplace', sub: 'Paid', icon: Crown },
  ]
  const pad = size === 'lg' ? 'px-5 py-3 text-sm' : size === 'sm' ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.07] bg-ink/70 p-1 backdrop-blur">
      {size !== 'sm' && <span className="pl-3 pr-1 text-[10px] uppercase tracking-[0.16em] text-muted">Plan</span>}
      {opts.map(({ k, label, sub, icon: I }) => (
        <button key={k} onClick={() => actions.setPlan(k)} className={cx('relative flex items-center gap-2 rounded-full font-medium transition-colors', pad, plan === k ? 'text-ink' : 'text-cream/70 hover:text-cream')}>
          {plan === k && <motion.span layoutId={`plan-pill-${size}`} className={cx('absolute inset-0 rounded-full', k === 'free' ? 'bg-mint shadow-mint' : 'bg-saffron shadow-glow')} transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
          <I size={size === 'lg' ? 16 : 13} className="relative" />
          <span className="relative">{label}</span>
          <span className={cx('relative rounded-full px-1.5 py-px font-mono text-[10px]', plan === k ? 'bg-ink/15' : 'bg-white/5')}>{sub}</span>
        </button>
      ))}
    </div>
  )
}
