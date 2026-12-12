import { AnimatePresence, motion } from 'framer-motion'
import { Bike, ClipboardList, Crown, Settings, UtensilsCrossed, Wallet } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { cx, rs } from '../lib'
import { LogoMark, Wordmark } from '../components/Logo'
import { ToastStack, type ToastItem } from '../components/Toast'
import { OrdersView } from './dashboard/OrdersView'
import { OrderDrawer } from './dashboard/OrderDrawer'
import { MenuView } from './dashboard/MenuView'
import { RidersView } from './dashboard/RidersView'
import { EarningsView } from './dashboard/EarningsView'
import { PlanView } from './dashboard/PlanView'
import { SettingsView } from './dashboard/SettingsView'

type Tab = 'orders' | 'menu' | 'riders' | 'earnings' | 'plan' | 'settings'
const NAV: { k: Tab; label: string; icon: typeof Bike }[] = [
  { k: 'orders', label: 'Orders', icon: ClipboardList },
  { k: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { k: 'riders', label: 'Riders', icon: Bike },
  { k: 'earnings', label: 'Earnings', icon: Wallet },
  { k: 'plan', label: 'Plan & Billing', icon: Crown },
  { k: 'settings', label: 'Settings', icon: Settings },
]

export function RestaurantDashboard({ compact = false }: { compact?: boolean }) {
  const s = useStore()
  const [tab, setTab] = useState<Tab>('orders')
  const [openId, setOpenId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const seen = useRef(new Set(s.orders.map((o) => o.id)))
  const live = s.orders.filter((o) => o.status === 'new').length

  // Toast for every order that appears while the dashboard is open
  useEffect(() => {
    const fresh = s.orders.filter((o) => !seen.current.has(o.id))
    fresh.forEach((o) => seen.current.add(o.id))
    if (fresh.length) setToasts((t) => [...t, ...fresh.map((o) => ({ id: o.id, title: `New order ${o.id}`, body: `${o.customer} · ${o.area} · ${rs(o.total)}` }))])
  }, [s.orders])
  const done = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const open = s.orders.find((o) => o.id === openId) ?? null

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-ink text-cream">
      <aside className={cx('flex shrink-0 flex-col border-r border-white/[0.06] bg-graphite/50 py-4', compact ? 'w-[62px] items-center' : 'w-60 px-3')}>
        <div className={cx('flex items-center gap-2.5', compact ? 'justify-center' : 'px-2')}>
          <LogoMark size={compact ? 34 : 32} />
          {!compact && <div><Wordmark className="text-lg" /><div className="-mt-0.5 text-[10px] text-muted">for restaurants</div></div>}
        </div>
        {!compact && (
          <div className="mx-1 mt-5 rounded-2xl border border-white/[0.06] bg-ink/50 p-3">
            <div className="text-sm font-semibold">Shahi Karahi House</div>
            <div className="text-[11px] text-muted">Circular Road, Narowal</div>
            <div className={cx('chip mt-2', s.plan === 'paid' ? 'bg-saffron/15 text-saffron' : 'bg-mint/15 text-mint')}>{s.plan === 'paid' ? <><Crown size={10} />Marketplace</> : 'Own Delivery · Free'}</div>
          </div>
        )}
        <nav className={cx('mt-5 flex flex-col gap-1', compact && 'items-center')}>
          {NAV.map(({ k, label, icon: I }) => (
            <button key={k} title={label} onClick={() => setTab(k)}
              className={cx('relative flex items-center gap-3 rounded-xl text-sm transition-colors', compact ? 'h-10 w-10 justify-center' : 'px-3 py-2.5', tab === k ? 'text-cream' : 'text-muted hover:text-cream')}>
              {tab === k && <motion.span layoutId={`nav-${compact}`} className="absolute inset-0 rounded-xl border border-saffron/30 bg-saffron/10" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <I size={17} className={cx('relative', tab === k && 'text-saffron')} />
              {!compact && <span className="relative">{label}</span>}
              {k === 'orders' && live > 0 && <span className={cx('relative grid h-4 min-w-4 place-items-center rounded-full bg-saffron px-1 font-mono text-[9px] text-ink', compact ? 'absolute -right-0.5 -top-0.5' : 'ml-auto')}>{live}</span>}
            </button>
          ))}
        </nav>
        {!compact && <div className="mt-auto px-2 text-[10px] leading-relaxed text-muted">Demo build · all data fictional</div>}
      </aside>

      <main className={cx('relative flex-1 overflow-y-auto scroll-thin', compact ? 'p-4' : 'p-6')}>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
            {tab === 'orders' && <OrdersView compact={compact} onOpen={(o) => setOpenId(o.id)} />}
            {tab === 'menu' && <MenuView />}
            {tab === 'riders' && <RidersView />}
            {tab === 'earnings' && <EarningsView />}
            {tab === 'plan' && <PlanView compact={compact} />}
            {tab === 'settings' && <SettingsView />}
          </motion.div>
        </AnimatePresence>
      </main>

      <ToastStack toasts={toasts} onDone={done} />
      <AnimatePresence>{open && <OrderDrawer o={open} onClose={() => setOpenId(null)} />}</AnimatePresence>
    </div>
  )
}
