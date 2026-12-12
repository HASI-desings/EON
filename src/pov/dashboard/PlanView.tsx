import { motion } from 'framer-motion'
import { Check, Crown, Link2, Minus, Sparkles, Star, Truck } from 'lucide-react'
import { actions, useStore } from '../../store'
import { cx } from '../../lib'
import { PlanToggle } from '../../components/PlanToggle'
import { SpotlightCard } from '../../components/bits/SpotlightCard'
import { QRCode } from '../../components/QRCode'
import { Header } from './MenuView'

const ROWS: { k: string; free: string | boolean; paid: string | boolean }[] = [
  { k: 'Who delivers', free: 'Your own riders (EON Rider app)', paid: 'Your riders or EON Fleet riders' },
  { k: 'Live tracking for customer', free: true, paid: true },
  { k: 'Listed in EON app for all Narowal users', free: 'No — only your link / QR', paid: 'Yes — Food tab, search & promos' },
  { k: '"Featured" badge & promo banners', free: false, paid: true },
  { k: 'Commission', free: '0%', paid: 'per order' },
]

export function PlanView({ compact }: { compact?: boolean }) {
  const s = useStore()
  return (
    <div className="space-y-5">
      <Header title="Plan & Billing" sub="Start free with your own riders. Switch on the Marketplace when you want all of Narowal to find you." right={<PlanToggle size="lg" />} />
      <div className={cx('grid gap-4', compact ? 'grid-cols-1' : 'lg:grid-cols-2')}>
        <PlanCard active={s.plan === 'free'} onPick={() => actions.setPlan('free')} icon={Truck} name="Own Delivery" price="Free" tone="mint"
          points={['Your riders, your customers', 'Direct ordering link + table QR', 'Live tracking & rider app', '0% commission — forever']} />
        <PlanCard active={s.plan === 'paid'} onPick={() => actions.setPlan('paid')} icon={Crown} name="Marketplace" price={`${s.commission}% / order`} tone="saffron"
          points={['Everything in Own Delivery', 'Listed for every EON user in Narowal', '"Featured" badge + promo banners', 'EON Fleet riders at rush hour']}
          extra={
            <label className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-ink/50 px-3 py-2 text-xs" onClick={(e) => e.stopPropagation()}>
              <span className="text-muted">Commission (editable)</span>
              <span className="flex items-center gap-1"><input type="number" value={s.commission} onChange={(e) => actions.setCommission(Number(e.target.value))} className="w-10 bg-transparent text-right font-mono text-sm outline-none" />%</span>
            </label>
          } />
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <div className="grid grid-cols-[1.3fr_1fr_1fr] border-b border-white/[0.06] text-xs">
          <div className="p-3 text-muted">Compare</div>
          <div className={cx('p-3 font-medium transition-colors', s.plan === 'free' && 'bg-mint/10 text-mint')}>Own Delivery — Free</div>
          <div className={cx('p-3 font-medium transition-colors', s.plan === 'paid' && 'bg-saffron/10 text-saffron')}>Marketplace — Paid</div>
        </div>
        {ROWS.map((r) => (
          <div key={r.k} className="grid grid-cols-[1.3fr_1fr_1fr] border-b border-white/[0.04] text-[13px] last:border-0">
            <div className="p-3 text-muted">{r.k}</div>
            <Cell v={r.free} on={s.plan === 'free'} tone="mint" />
            <Cell v={r.k === 'Commission' ? `${s.commission}% per order` : r.paid} on={s.plan === 'paid'} tone="saffron" />
          </div>
        ))}
      </div>

      <div>
        <div className="label mb-3">What your customer sees</div>
        <div className={cx('grid gap-4', compact ? 'grid-cols-1' : 'md:grid-cols-2')}>
          <motion.div animate={{ opacity: s.plan === 'free' ? 1 : 0.45, scale: s.plan === 'free' ? 1 : 0.98 }} className="glass flex items-center gap-4 rounded-2xl p-4">
            <div className="rounded-xl p-1.5"><QRCode value="eon://order/shahi-karahi-house" size={92} /></div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-mint"><Link2 size={14} /><span className="font-mono text-xs">eon.pk/shahi-karahi</span></div>
              <div className="mt-1 font-medium">Direct ordering page</div>
              <div className="text-xs text-muted">Share on WhatsApp, print on menus & tables. Only your customers see you.</div>
            </div>
          </motion.div>
          <motion.div animate={{ opacity: s.plan === 'paid' ? 1 : 0.45, scale: s.plan === 'paid' ? 1 : 0.98 }} className="glass rounded-2xl p-4">
            <div className="flex items-center gap-3 rounded-xl border border-saffron/40 bg-saffron/[0.06] p-3 shadow-glow">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-saffron to-[#ff5a1f] font-display font-bold text-ink">SK</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className="truncate font-medium">Shahi Karahi House</span><span className="chip bg-saffron text-ink"><Sparkles size={10} />Featured</span></div>
                <div className="flex items-center gap-2 text-xs text-muted"><Star size={11} className="fill-saffron text-saffron" />4.8 · 25–30 min · Rs 70</div>
              </div>
            </div>
            <div className="mt-2 text-xs text-muted">Top of the EON Food feed for every user in Narowal.</div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

function Cell({ v, on, tone }: { v: string | boolean; on: boolean; tone: 'mint' | 'saffron' }) {
  return (
    <div className={cx('p-3 transition-colors', on && (tone === 'mint' ? 'bg-mint/[0.05]' : 'bg-saffron/[0.05]'))}>
      {v === true ? <Check size={16} className="text-mint" /> : v === false ? <Minus size={16} className="text-muted" /> : <span className="text-cream/90">{v}</span>}
    </div>
  )
}

function PlanCard({ active, onPick, icon: I, name, price, points, tone, extra }: { active: boolean; onPick: () => void; icon: typeof Truck; name: string; price: string; points: string[]; tone: 'mint' | 'saffron'; extra?: React.ReactNode }) {
  return (
    <SpotlightCard onClick={onPick} color={tone === 'mint' ? 'rgba(61,220,151,.14)' : 'rgba(255,138,31,.16)'}
      className={cx('glass cursor-pointer rounded-3xl p-6 transition-all', active ? (tone === 'mint' ? 'border-mint/50 shadow-mint' : 'border-saffron/50 shadow-glow') : 'opacity-70 hover:opacity-100')}>
      <div className="flex items-start justify-between">
        <span className={cx('grid h-11 w-11 place-items-center rounded-2xl', tone === 'mint' ? 'bg-mint/15 text-mint' : 'bg-saffron/15 text-saffron')}><I size={20} /></span>
        {active && <motion.span layoutId="plan-active" className={cx('chip', tone === 'mint' ? 'bg-mint text-ink' : 'bg-saffron text-ink')}>Current plan</motion.span>}
      </div>
      <div className="mt-4 font-display text-2xl font-semibold">{name}</div>
      <div className={cx('font-mono text-lg', tone === 'mint' ? 'text-mint' : 'text-saffron')}>{price}</div>
      <ul className="mt-4 space-y-2 text-sm">
        {points.map((p) => <li key={p} className="flex items-center gap-2"><Check size={14} className={tone === 'mint' ? 'text-mint' : 'text-saffron'} />{p}</li>)}
      </ul>
      {extra}
    </SpotlightCard>
  )
}
