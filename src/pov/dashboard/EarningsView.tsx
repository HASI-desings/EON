import { motion } from 'framer-motion'
import { WEEK_BARS } from '../../data/orders'
import { useStore } from '../../store'
import { cx, rs } from '../../lib'
import { CountUp } from '../../components/bits/CountUp'
import { Header } from './MenuView'

export function EarningsView() {
  const s = useStore()
  const pct = s.plan === 'paid' ? s.commission : 0
  const cards = [
    { k: 'Today', v: s.earnings.today }, { k: 'This week', v: s.earnings.week }, { k: 'This month', v: s.earnings.month },
  ]
  const bars = [...WEEK_BARS, { day: 'Today', value: s.earnings.today }]
  const max = Math.max(...bars.map((b) => b.value)) * 1.15
  const H = 180, W = 520, bw = 44, gap = (W - bw * bars.length) / (bars.length - 1)
  return (
    <div className="space-y-4">
      <Header title="Earnings" sub={pct ? `Marketplace plan — EON keeps ${pct}% of food subtotal, you keep the rest.` : 'Own Delivery plan — 0% commission. Every rupee is yours.'} />
      <div className="grid gap-3 md:grid-cols-3">
        {cards.map((c, i) => (
          <motion.div key={c.k} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="glass rounded-2xl p-5">
            <div className="label">{c.k}</div>
            <div className="mt-2 font-mono text-3xl font-semibold"><CountUp value={c.v} prefix="Rs " /></div>
            <div className="mt-3 flex justify-between text-xs"><span className="text-muted">Commission ({pct}%)</span><span className={cx('font-mono', pct ? 'text-alert' : 'text-mint')}>{pct ? '−' : ''}{rs((c.v * pct) / 100)}</span></div>
            <div className="mt-1 flex justify-between text-xs"><span className="text-muted">Net payout</span><span className="font-mono text-mint">{rs(c.v - (c.v * pct) / 100)}</span></div>
          </motion.div>
        ))}
      </div>
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between"><div className="label">Last 7 days · gross sales</div><div className="text-xs text-muted">PKR</div></div>
        <svg viewBox={`0 0 ${W} ${H + 40}`} className="mt-4 w-full max-w-[720px]">
          {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1="0" x2={W} y1={H - H * g} y2={H - H * g} stroke="#fff" strokeOpacity="0.05" />)}
          {bars.map((b, i) => {
            const h = (b.value / max) * H
            const x = i * (bw + gap)
            const today = i === bars.length - 1
            return (
              <g key={b.day}>
                <motion.rect x={x} width={bw} rx={10} fill={today ? '#FF8A1F' : '#FF8A1F'} fillOpacity={today ? 1 : 0.22}
                  initial={{ height: 0, y: H }} animate={{ height: h, y: H - h }} transition={{ delay: 0.1 + i * 0.06, type: 'spring', stiffness: 140, damping: 18 }} />
                <text x={x + bw / 2} y={H - h - 8} textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill={today ? '#FF8A1F' : '#8A8F98'}>{(b.value / 1000).toFixed(1)}k</text>
                <text x={x + bw / 2} y={H + 22} textAnchor="middle" fontSize="11" fontFamily="Inter" fill={today ? '#F4EFE6' : '#8A8F98'}>{b.day}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
