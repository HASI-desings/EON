import { AnimatePresence, motion } from 'framer-motion'
import { Banknote, Bike, Check, CornerUpRight, MapPin, Moon, Navigation, Phone, Store } from 'lucide-react'
import { useEffect, useState } from 'react'
import { actions, RIDER_FEE, useActiveOrder, useDriveProgress, useStore } from '../store'
import { RIDERS, riderById } from '../data/riders'
import { ago, cx, rs } from '../lib'
import { CityMap } from '../components/CityMap'
import { Avatar } from '../components/ui'
import { CountUp } from '../components/bits/CountUp'

export function RiderApp() {
  const s = useStore()
  const o = useActiveOrder()
  const stage = o?.riderStage ?? 'none'
  const job = !!o && s.riderOnline && ['requested', 'accepted', 'pickedup', 'arrived'].includes(stage)
  const rider = (job && riderById(o!.riderId)) || RIDERS[0]

  return (
    <div className="relative flex h-full flex-col bg-ink text-cream">
      <div className="flex items-center gap-3 px-4 pb-3 pt-3">
        <Avatar name={rider.name} hue={24} size={40} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{rider.name}</div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted"><span className="font-mono">{rider.bike}</span>·
            <span className={s.plan === 'paid' ? 'text-saffron' : 'text-mint'}>{rider.fleet ? 'EON Fleet' : s.plan === 'paid' ? 'Shahi + EON Fleet' : 'Shahi Karahi House rider'}</span>
          </div>
        </div>
        <div className="text-right"><div className="font-mono text-sm text-mint"><CountUp value={s.riderEarnToday} prefix="Rs " /></div><div className="text-[10px] text-muted">today</div></div>
      </div>

      {!job && <OnlineToggle on={s.riderOnline} />}

      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          {!s.riderOnline ? (
            <motion.div key="off" className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Moon size={40} className="text-muted" />
              <div className="mt-4 font-display text-xl font-semibold">You're offline</div>
              <div className="mt-1 text-sm text-muted">Go online to start receiving delivery requests.</div>
            </motion.div>
          ) : job && stage === 'requested' ? (
            <Incoming key={`req-${o!.id}`} />
          ) : job ? (
            <NavigationScreen key="nav" />
          ) : (
            <Idle key="idle" />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function OnlineToggle({ on }: { on: boolean }) {
  return (
    <div className="px-4 pb-3">
      <button onClick={() => actions.setRiderOnline(!on)} className={cx('relative flex h-16 w-full items-center overflow-hidden rounded-2xl p-1.5 transition-colors', on ? 'bg-mint/15' : 'bg-graphite')}>
        <motion.span layout transition={{ type: 'spring', stiffness: 450, damping: 34 }} className={cx('z-10 grid h-full w-[46%] place-items-center rounded-xl font-display text-sm font-semibold', on ? 'ml-auto bg-mint text-ink shadow-mint' : 'bg-white/10 text-cream')}>
          {on ? 'ONLINE' : 'OFFLINE'}
        </motion.span>
        <span className={cx('absolute top-1/2 -translate-y-1/2 text-xs', on ? 'left-5 text-mint' : 'right-5 text-muted')}>{on ? '● Receiving orders' : 'Tap to go online'}</span>
      </button>
    </div>
  )
}

function Idle() {
  const s = useStore()
  return (
    <motion.div className="no-scrollbar absolute inset-0 overflow-y-auto px-4 pb-6" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <div className="relative h-44 overflow-hidden rounded-3xl border border-white/[0.06]">
        <CityMap showRoute={false} showRider={false} className="h-full w-full opacity-70" />
        <div className="absolute inset-0 grid place-items-center">
          <span className="relative grid h-16 w-16 place-items-center">
            <span className="absolute inset-0 rounded-full bg-mint/30 animate-radar" />
            <span className="absolute inset-0 rounded-full bg-mint/30 animate-radar [animation-delay:1.2s]" />
            <span className="relative grid h-10 w-10 place-items-center rounded-full bg-mint text-ink"><Bike size={18} /></span>
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink px-4 pb-3 pt-6 text-center text-xs text-cream/80">Looking for orders near Circular Road…</div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Kpi label="Earned" value={<CountUp value={s.riderEarnToday} prefix="Rs " />} />
        <Kpi label="Trips" value={<CountUp value={s.riderTrips.length} />} />
        <Kpi label="Online" value="5h 12m" />
      </div>
      <div className="label mb-2 mt-5">Today's trips</div>
      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {s.riderTrips.map((t, i) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, x: -20, backgroundColor: 'rgba(61,220,151,.18)' }} animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(21,24,29,1)' }} transition={{ duration: 0.8 }}
              className="flex items-center gap-3 rounded-2xl p-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-mint/10 text-mint"><Check size={16} /></span>
              <div className="min-w-0 flex-1"><div className="text-sm">Shahi Karahi → {t.area}</div><div className="font-mono text-[10.5px] text-muted">{t.id} · {ago(t.at)}</div></div>
              <span className={cx('font-mono text-sm', i === 0 ? 'text-mint' : '')}>+{rs(t.amount)}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
function Kpi({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="rounded-2xl bg-graphite p-3 text-center"><div className="font-mono text-base font-semibold">{value}</div><div className="text-[10px] text-muted">{label}</div></div>
}

function Incoming() {
  const s = useStore()
  const o = useActiveOrder()!
  const [left, setLeft] = useState(30)
  useEffect(() => { const h = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000); return () => clearInterval(h) }, [])
  const C = 2 * Math.PI * 26
  return (
    <motion.div className="absolute inset-0 px-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <CityMap progress={0} showRoute showRider={false} labels={false} className="absolute inset-0 h-full w-full opacity-50" />
      <motion.div initial={{ y: 300 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="glass absolute inset-x-3 bottom-3 rounded-3xl p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <div className={cx('chip', o.source === 'marketplace' ? 'bg-saffron/15 text-saffron' : 'bg-mint/15 text-mint')}>{o.source === 'marketplace' ? 'EON Marketplace order' : 'From your restaurant'}</div>
            <div className="mt-2 font-display text-xl font-semibold">New delivery request</div>
          </div>
          <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
            <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="5" />
            <circle cx="32" cy="32" r="26" fill="none" stroke="#FF8A1F" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left / 30)} style={{ transition: 'stroke-dashoffset 1s linear' }} />
            <text x="32" y="37" textAnchor="middle" transform="rotate(90 32 32)" fontSize="16" fontFamily="JetBrains Mono" fill="#F4EFE6">{left}</text>
          </svg>
        </div>
        <div className="mt-4 space-y-3">
          <Stop icon={Store} tone="text-saffron" label="Pickup" title="Shahi Karahi House" sub="Circular Road" />
          <div className="ml-[15px] h-4 border-l border-dashed border-white/20" />
          <Stop icon={MapPin} tone="text-mint" label="Drop" title={o.customer} sub={`${o.area}, Narowal`} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-ink/60 py-2"><div className="font-mono text-sm">3.2 km</div><div className="text-[10px] text-muted">distance</div></div>
          <div className="rounded-xl bg-ink/60 py-2"><div className="font-mono text-sm">~14 min</div><div className="text-[10px] text-muted">ride</div></div>
          <div className="rounded-xl bg-mint/10 py-2"><div className="font-mono text-sm text-mint">{rs(RIDER_FEE)}</div><div className="text-[10px] text-muted">you earn</div></div>
        </div>
        {o.payment === 'cod' && <div className="mt-3 flex items-center gap-2 rounded-xl bg-saffron/10 px-3 py-2 text-xs text-saffron"><Banknote size={14} />Collect cash {rs(o.total)}</div>}
        <div className="mt-4 grid grid-cols-[1fr_2fr] gap-2">
          <button onClick={actions.riderDecline} className="btn-ghost py-3.5">Decline</button>
          <motion.button whileTap={{ scale: 0.96 }} onClick={actions.riderAccept} className="btn rounded-xl bg-mint py-3.5 text-[15px] font-semibold text-ink shadow-mint">Accept</motion.button>
        </div>
        {s.plan === 'free' && <div className="mt-2 text-center text-[10px] text-muted">Own Delivery · orders only from Shahi Karahi House</div>}
      </motion.div>
    </motion.div>
  )
}
function Stop({ icon: I, tone, label, title, sub }: { icon: typeof Store; tone: string; label: string; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cx('grid h-8 w-8 place-items-center rounded-full bg-ink/70', tone)}><I size={15} /></span>
      <div className="min-w-0"><div className="text-[10px] uppercase tracking-wider text-muted">{label}</div><div className="truncate text-sm font-medium">{title} <span className="font-normal text-muted">· {sub}</span></div></div>
    </div>
  )
}

function NavigationScreen() {
  const o = useActiveOrder()!
  const p = useDriveProgress(o)
  const [confirm, setConfirm] = useState(false)
  const st = o.riderStage
  const instr = st === 'accepted' ? ['Head to Shahi Karahi House', 'Circular Road · 0.4 km']
    : st === 'pickedup' ? [p < 0.35 ? 'Continue on Circular Road' : p < 0.65 ? 'Turn right at Kachehri Chowk' : 'Head to Model Town', `${(3.2 * (1 - p)).toFixed(1)} km to drop`]
      : ['You have arrived', `${o.customer} · ${o.area}`]

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <CityMap progress={p} showRoute showRider className="absolute inset-0 h-full w-full" />
      <motion.div key={instr[0]} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="absolute inset-x-3 top-1 flex items-center gap-3 rounded-2xl bg-mint p-3 text-ink shadow-mint">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink/15">{st === 'arrived' ? <MapPin size={20} /> : st === 'pickedup' && p >= 0.35 && p < 0.65 ? <CornerUpRight size={20} /> : <Navigation size={20} />}</span>
        <div className="min-w-0"><div className="truncate font-display font-semibold">{instr[0]}</div><div className="text-xs opacity-75">{instr[1]}</div></div>
      </motion.div>
      <div className="absolute inset-x-0 bottom-0 rounded-t-[26px] border-t border-white/[0.06] bg-graphite p-4">
        <div className="flex items-center gap-3">
          <Avatar name={o.customer} hue={200} size={40} />
          <div className="min-w-0 flex-1"><div className="text-sm font-medium">{o.customer}</div><div className="text-[11px] text-muted">{o.area} · {o.items.reduce((a, i) => a + i.qty, 0)} items · <span className="font-mono">{o.id}</span></div></div>
          <button className="grid h-10 w-10 place-items-center rounded-full bg-white/5"><Phone size={16} /></button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-saffron to-mint" style={{ width: `${st === 'accepted' ? 0 : p * 100}%` }} /></div>
        <div className="mt-3">
          {st === 'accepted' && <Big onClick={actions.pickup} tone="saffron">Picked Up</Big>}
          {st === 'pickedup' && <Big onClick={actions.arrive} tone="saffron">Arrived</Big>}
          {st === 'arrived' && (o.payment === 'cod'
            ? <Big onClick={() => setConfirm(true)} tone="mint"><Banknote size={18} />Collect cash {rs(o.total)}</Big>
            : <Big onClick={actions.deliver} tone="mint">Mark Delivered</Big>)}
        </div>
      </div>
      <AnimatePresence>
        {confirm && (
          <motion.div className="absolute inset-0 z-20 flex items-end bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} className="w-full rounded-t-3xl bg-graphite p-6 text-center">
              <Banknote size={34} className="mx-auto text-mint" />
              <div className="mt-3 text-sm text-muted">Confirm you received</div>
              <div className="font-mono text-4xl font-semibold text-mint">{rs(o.total)}</div>
              <div className="mt-1 text-xs text-muted">in cash from {o.customer}</div>
              <div className="mt-5 grid grid-cols-[1fr_2fr] gap-2">
                <button className="btn-ghost py-3" onClick={() => setConfirm(false)}>Back</button>
                <button className="btn rounded-xl bg-mint py-3 font-semibold text-ink" onClick={() => { setConfirm(false); actions.deliver() }}>Cash collected · Delivered</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
function Big({ children, onClick, tone }: { children: React.ReactNode; onClick: () => void; tone: 'saffron' | 'mint' }) {
  return <motion.button whileTap={{ scale: 0.97 }} onClick={onClick} className={cx('btn w-full rounded-2xl py-4 text-[15px] font-semibold text-ink', tone === 'mint' ? 'bg-mint shadow-mint' : 'bg-saffron shadow-glow')}>{children}</motion.button>
}
