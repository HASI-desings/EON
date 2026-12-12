import { AnimatePresence, LayoutGroup } from 'framer-motion'
import { Bike, ClipboardList, Radio, TrendingUp } from 'lucide-react'
import type { Order, OrderStatus } from '../../types'
import { useActiveOrder, useDriveProgress, useStore } from '../../store'
import { riderById } from '../../data/riders'
import { CityMap } from '../../components/CityMap'
import { OrderCard } from '../../components/OrderCard'
import { CountUp } from '../../components/bits/CountUp'
import { cx, rs } from '../../lib'

const COLS: { k: OrderStatus; label: string; dot: string }[] = [
  { k: 'new', label: 'New', dot: 'bg-saffron' },
  { k: 'preparing', label: 'Preparing', dot: 'bg-cream' },
  { k: 'ready', label: 'Ready', dot: 'bg-mint' },
  { k: 'out', label: 'Out for delivery', dot: 'bg-saffron' },
  { k: 'delivered', label: 'Delivered', dot: 'bg-mint' },
]

export function OrdersView({ onOpen, compact }: { onOpen: (o: Order) => void; compact?: boolean }) {
  const s = useStore()
  const live = s.orders.filter((o) => ['new', 'preparing', 'ready', 'out'].includes(o.status)).length
  const todayCount = s.orders.filter((o) => o.status === 'delivered').length
  const online = Object.values(s.riderStatus).filter((x) => x !== 'offline').length
  const commission = s.plan === 'paid' ? (s.earnings.today * s.commission) / 100 : 0

  return (
    <div className="space-y-4">
      <div className={cx('grid gap-3', compact ? 'grid-cols-4' : 'grid-cols-2 xl:grid-cols-4')}>
        <Stat icon={Radio} label="Live orders" value={<CountUp value={live} />} tone="text-saffron" />
        <Stat icon={TrendingUp} label="Today's sales" value={<CountUp value={s.earnings.today} prefix="Rs " />} sub={s.plan === 'paid' ? `−${rs(commission)} commission` : '0% commission'} />
        <Stat icon={ClipboardList} label="Delivered today" value={<CountUp value={todayCount} />} />
        <Stat icon={Bike} label="Riders active" value={<>{online}<span className="text-muted">/4</span></>} tone="text-mint" />
      </div>

      <LayoutGroup>
        <div className="grid grid-cols-5 gap-2.5">
          {COLS.map((c) => {
            let list = s.orders.filter((o) => o.status === c.k)
            if (c.k === 'delivered') list = list.slice(0, 3)
            return (
              <div key={c.k} className="glass flex min-h-[260px] min-w-0 flex-col gap-2 rounded-2xl p-2">
                <div className="flex items-center gap-2 px-1 pt-1">
                  <span className={cx('h-1.5 w-1.5 rounded-full', c.dot)} />
                  <span className="truncate text-[11.5px] font-medium">{c.label}</span>
                  <span className="ml-auto font-mono text-[10.5px] text-muted">{s.orders.filter((o) => o.status === c.k).length}</span>
                </div>
                <AnimatePresence mode="popLayout">
                  {list.map((o) => <OrderCard key={o.id} o={o} onOpen={() => onOpen(o)} />)}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </LayoutGroup>

      <LiveMapPanel compact={compact} />
    </div>
  )
}

function Stat({ icon: I, label, value, sub, tone = 'text-cream' }: { icon: typeof Radio; label: string; value: React.ReactNode; sub?: string; tone?: string }) {
  return (
    <div className="glass rounded-2xl p-3.5">
      <div className="flex items-center gap-2 text-muted"><I size={13} /><span className="label">{label}</span></div>
      <div className={cx('mt-1.5 font-mono text-xl font-semibold', tone)}>{value}</div>
      {sub && <div className="mt-0.5 text-[10.5px] text-muted">{sub}</div>}
    </div>
  )
}

function LiveMapPanel({ compact }: { compact?: boolean }) {
  const active = useActiveOrder()
  const o = active && active.status !== 'rejected' ? active : null
  const p = useDriveProgress(o)
  const rider = riderById(o?.riderId ?? null)
  const riding = !!o && ['accepted', 'pickedup', 'arrived'].includes(o.riderStage)
  return (
    <div className={cx('glass grid overflow-hidden rounded-2xl', compact ? 'grid-cols-1' : 'grid-cols-[1fr_260px]')}>
      <div className="relative">
        <CityMap progress={p} showRoute={!!o && o.riderStage !== 'none'} showRider={riding || o?.status === 'delivered'} className={cx('block w-full', compact ? 'h-[200px]' : 'h-[280px]')} />
        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-ink/80 px-3 py-1.5 text-[11px] backdrop-blur">
          <span className={cx('h-1.5 w-1.5 rounded-full', riding ? 'bg-mint animate-pulse' : 'bg-muted')} />
          {o && riding ? <>Live · {o.id} · {rider?.name} → {o.area}</> : 'Live map · no rider on the road'}
        </div>
        {compact && o && riding && <div className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-3 py-1 font-mono text-[11px] text-mint">{Math.round(p * 100)}%</div>}
      </div>
      {!compact && (
        <div className="flex flex-col justify-between border-l border-white/[0.06] p-4">
          <div>
            <div className="label">Active delivery</div>
            {o ? (
              <>
                <div className="mt-2 font-display text-lg font-semibold">{o.customer}</div>
                <div className="text-xs text-muted">{o.area} · {rs(o.total)}</div>
                <div className="mt-4 space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-muted">Rider</span><span>{rider?.name ?? '—'}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Bike</span><span className="font-mono">{rider?.bike ?? '—'}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Progress</span><span className="font-mono text-mint">{Math.round(p * 100)}%</span></div>
                </div>
              </>
            ) : <div className="mt-2 text-sm text-muted">Run the demo order or assign a rider to see live tracking.</div>}
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-saffron to-mint" style={{ width: `${p * 100}%` }} /></div>
        </div>
      )}
    </div>
  )
}
