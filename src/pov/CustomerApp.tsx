import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft, Bike, Check, ChevronRight, CupSoda, Drumstick, Flame, Link2, Lock, MapPin, Phone, Search,
  ShoppingBag, Sparkles, Soup, Star, Store, Wheat, Wrench, UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { actions, DELIVERY_FEE, useActiveOrder, useDriveProgress, useStore } from '../store'
import { CATEGORIES, MENU, type Category } from '../data/menu'
import { MARTS, OUR_RESTAURANT_ID, RESTAURANTS, WORKERS, type Restaurant } from '../data/restaurants'
import { AREA_NAMES } from '../data/areas'
import { riderById } from '../data/riders'
import type { Payment } from '../types'
import { cx, rs } from '../lib'
import { CityMap } from '../components/CityMap'
import { Avatar, Stars, Stepper } from '../components/ui'
import { ShinyText } from '../components/bits/ShinyText'

const ease = [0.2, 0.8, 0.2, 1] as const

export function CustomerApp() {
  const s = useStore()
  const sc = s.customerScreen
  return (
    <div className="relative h-full overflow-hidden bg-ink text-cream">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={sc} className="absolute inset-0" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.3, ease }}>
          {sc === 'home' && <Home />}
          {sc === 'link' && <RestaurantPage link />}
          {sc === 'restaurant' && <RestaurantPage />}
          {sc === 'checkout' && <Checkout />}
          {sc === 'tracking' && <Tracking />}
          {sc === 'rating' && <Rating />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/* ─────────────── Home ─────────────── */
type HomeTab = 'food' | 'mart' | 'services'

function Home() {
  const s = useStore()
  const [tab, setTab] = useState<HomeTab>('food')
  const [q, setQ] = useState('')
  const [nudge, setNudge] = useState<string | null>(null)
  const list = useMemo(() => {
    let r = RESTAURANTS.filter((x) => s.plan === 'paid' || x.id !== OUR_RESTAURANT_ID)
    if (q) r = r.filter((x) => (x.name + x.cuisine).toLowerCase().includes(q.toLowerCase()))
    return r
  }, [s.plan, q])
  useEffect(() => { if (!nudge) return; const h = setTimeout(() => setNudge(null), 1800); return () => clearTimeout(h) }, [nudge])

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-3 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] text-muted">Deliver to</div>
            <div className="flex items-center gap-1 text-sm font-medium"><MapPin size={14} className="text-saffron" />{s.address}, Narowal<ChevronRight size={14} className="text-muted" /></div>
          </div>
          <Avatar name="Ahmed Raza" hue={200} size={36} />
        </div>
        <h1 className="mt-4 font-display text-[28px] font-semibold leading-tight tracking-tight">Kya mangwana<br />hai aaj?</h1>
        <label className="mt-4 flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-graphite px-4 py-3 focus-within:border-saffron/50">
          <Search size={16} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Karahi, biryani, atta, plumber…" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
        </label>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {([['food', 'Food', UtensilsCrossed], ['mart', 'Mart', ShoppingBag], ['services', 'Services', Wrench]] as const).map(([k, l, I]) => (
            <button key={k} onClick={() => setTab(k)} className={cx('relative flex flex-col items-center gap-1.5 rounded-2xl py-3 text-xs font-medium transition-colors', tab === k ? 'text-ink' : 'bg-graphite text-cream/80')}>
              {tab === k && <motion.span layoutId="cust-tab" className="absolute inset-0 rounded-2xl bg-saffron shadow-glow" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
              <I size={20} className="relative" /><span className="relative">{l}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8">
        {tab === 'food' && (
          <>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-saffron via-[#ff7a1a] to-[#e4561b] p-5 text-ink">
              <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
              <div className="text-[11px] font-semibold uppercase tracking-widest opacity-70">Welcome offer</div>
              <div className="mt-1 font-display text-2xl font-bold leading-tight">Pehla order —<br />free delivery</div>
              <div className="mt-3 inline-flex rounded-full bg-ink px-3 py-1 font-mono text-[11px] text-cream"><ShinyText text="CODE: NAROWAL1" /></div>
            </motion.div>
            <div className="mb-3 mt-6 flex items-center justify-between"><span className="font-display text-lg font-semibold">Restaurants near you</span><span className="text-xs text-muted">{list.length}</span></div>
            {s.plan === 'free' && !q && (
              <div className="mb-3 rounded-2xl border border-dashed border-mint/30 bg-mint/[0.04] p-3 text-[11px] leading-relaxed text-mint/90">
                <b>Demo note:</b> Shahi Karahi House is on <b>Own Delivery (Free)</b> — it isn't listed here. Its customers order through its own link / QR.
              </div>
            )}
            <div className="space-y-3">
              {list.map((r, i) => <RestaurantCard key={r.id} r={r} i={i} featured={s.plan === 'paid' && r.id === OUR_RESTAURANT_ID}
                onClick={() => r.id === OUR_RESTAURANT_ID ? actions.setScreen('restaurant') : setNudge(r.name)} />)}
            </div>
          </>
        )}
        {tab === 'mart' && (
          <div className="space-y-3">
            <div className="mb-1 font-display text-lg font-semibold">Marts & pharmacies</div>
            {MARTS.map((m, i) => (
              <motion.button key={m.id} onClick={() => setNudge(m.name)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.06] bg-graphite p-3 text-left">
                <span className="grid h-14 w-14 place-items-center rounded-xl" style={{ background: `linear-gradient(135deg,hsl(${m.hue} 60% 30%),hsl(${m.hue} 70% 18%))` }}><Store size={22} /></span>
                <div className="min-w-0 flex-1"><div className="truncate font-medium">{m.name}</div><div className="truncate text-xs text-muted">{m.tag}</div><div className="mt-1 text-[11px] text-muted">{m.area} · {m.eta}</div></div>
              </motion.button>
            ))}
          </div>
        )}
        {tab === 'services' && <Services />}
      </div>

      <AnimatePresence>
        {nudge && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="absolute inset-x-5 bottom-6 rounded-2xl bg-cream px-4 py-3 text-center text-xs font-medium text-ink shadow-2xl">
            Demo: tap <b>Shahi Karahi House</b> to try the full flow
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function RestaurantCard({ r, i, featured, onClick }: { r: Restaurant; i: number; featured: boolean; onClick: () => void }) {
  return (
    <motion.button onClick={onClick} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.05, ease }}
      className={cx('block w-full overflow-hidden rounded-3xl border text-left', featured ? 'border-saffron/50 shadow-glow' : 'border-white/[0.06]')}>
      <div className="relative h-28" style={{ background: `radial-gradient(120% 140% at 20% 10%, hsl(${r.hue} 85% 55% / .55), transparent 55%), linear-gradient(135deg, hsl(${r.hue} 45% 16%), #121418)` }}>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 font-display text-6xl font-bold text-white/[0.07]">{r.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}</div>
        <div className="absolute left-3 top-3 flex gap-1.5">
          {featured && <span className="chip bg-saffron text-ink"><Sparkles size={10} />Featured</span>}
          {i < 2 && !featured && <span className="chip bg-ink/70 text-cream">Free delivery</span>}
        </div>
        <span className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-2 py-0.5 font-mono text-[10px]">{r.eta}</span>
      </div>
      <div className="bg-graphite p-3.5">
        <div className="flex items-center justify-between"><span className="font-medium">{r.name}</span><span className="flex items-center gap-1 text-xs"><Star size={12} className="fill-saffron text-saffron" />{r.rating}<span className="text-muted">({r.reviews})</span></span></div>
        <div className="mt-0.5 flex justify-between text-xs text-muted"><span>{r.cuisine}</span><span className="font-mono">{rs(r.fee)} delivery</span></div>
      </div>
    </motion.button>
  )
}

/* ─────────────── Services (inDrive-style bidding) ─────────────── */
function Services() {
  const [job, setJob] = useState('Plumber — kitchen tap leak')
  const [offer, setOffer] = useState(1200)
  const [phase, setPhase] = useState<'form' | 'bidding' | 'hired'>('form')
  const [bids, setBids] = useState(0)
  const [hired, setHired] = useState<string | null>(null)
  const plumbers = WORKERS.filter((w) => w.skill === 'Plumber')
  useEffect(() => {
    if (phase !== 'bidding') return
    setBids(0)
    const ts = [900, 1900, 2900].map((t, i) => setTimeout(() => setBids(i + 1), t))
    return () => ts.forEach(clearTimeout)
  }, [phase])
  const w = WORKERS.find((x) => x.id === hired)

  return (
    <div className="space-y-4">
      <div className="font-display text-lg font-semibold">Ghar ka kaam? Apni price lagayein.</div>
      {phase === 'form' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 rounded-3xl border border-white/[0.06] bg-graphite p-4">
          <label className="block"><span className="label">What do you need?</span>
            <input value={job} onChange={(e) => setJob(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/[0.07] bg-ink px-3 py-2.5 text-sm outline-none focus:border-saffron/50" /></label>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">{['Plumber', 'Electrician', 'Carpenter', 'AC repair'].map((c) => <span key={c} className="chip shrink-0 bg-white/5 px-3 py-1 text-cream/80">{c}</span>)}</div>
          <div className="rounded-2xl bg-ink p-3">
            <div className="flex items-center justify-between text-xs text-muted"><span>Your offer</span><span>Suggested Rs 1,000 – 1,400</span></div>
            <div className="mt-2 flex items-center justify-between">
              <button onClick={() => setOffer((o) => Math.max(500, o - 100))} className="h-9 w-9 rounded-xl bg-white/5 text-lg">−</button>
              <motion.span key={offer} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="font-mono text-2xl font-semibold text-saffron">{rs(offer)}</motion.span>
              <button onClick={() => setOffer((o) => o + 100)} className="h-9 w-9 rounded-xl bg-white/5 text-lg">+</button>
            </div>
          </div>
          <button onClick={() => setPhase('bidding')} className="btn-primary w-full py-3">Post job — find workers</button>
        </motion.div>
      )}
      {phase === 'bidding' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-graphite p-3">
            <span className="relative grid h-10 w-10 place-items-center"><span className="absolute inset-0 rounded-full bg-saffron/30 animate-radar" /><Wrench size={16} className="relative text-saffron" /></span>
            <div className="min-w-0"><div className="truncate text-sm font-medium">{job}</div><div className="text-xs text-muted">Your offer {rs(offer)} · {bids < 3 ? 'workers are bidding…' : '3 offers received'}</div></div>
          </div>
          <AnimatePresence>
            {plumbers.slice(0, bids).map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0, x: 40, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-graphite p-3">
                <Avatar name={p.name} hue={160 + i * 50} size={42} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.name}</div>
                  <div className="flex items-center gap-1 text-[11px] text-muted"><Star size={10} className="fill-saffron text-saffron" />{p.rating} · {p.jobs} jobs · {p.distance}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-semibold">{rs(p.price)}</div>
                  <button onClick={() => { setHired(p.id); setPhase('hired') }} className="mt-1 rounded-lg bg-mint px-3 py-1 text-[11px] font-semibold text-ink">Accept</button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      {phase === 'hired' && w && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl border border-mint/40 bg-mint/[0.06] p-5 text-center shadow-mint">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-mint text-ink"><Check size={22} /></span>
          <div className="mt-3 font-display text-lg font-semibold">{w.name} is on the way</div>
          <div className="text-sm text-muted">Arriving in ~12 min · {rs(w.price)} · pay after the job</div>
          <button onClick={() => setPhase('form')} className="btn-ghost mt-4">Post another job</button>
        </motion.div>
      )}
      <div className="pt-2">
        <div className="label mb-2">Top rated in Narowal</div>
        <div className="grid grid-cols-2 gap-2">
          {WORKERS.map((x) => (
            <div key={x.id} className="rounded-2xl bg-graphite p-3"><div className="truncate text-sm font-medium">{x.name}</div><div className="text-[11px] text-muted">{x.skill} · ★ {x.rating}</div></div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─────────────── Restaurant page (also the Free plan's direct link page) ─────────────── */
const CAT_ICON: Record<Category, typeof Flame> = { Karahi: Flame, BBQ: Drumstick, Handi: Soup, 'Naan & Roti': Wheat, Drinks: CupSoda }

function RestaurantPage({ link = false }: { link?: boolean }) {
  const s = useStore()
  const scroller = useRef<HTMLDivElement>(null)
  const [cat, setCat] = useState<Category>('Karahi')
  const count = Object.values(s.cart).reduce((a, b) => a + b, 0)
  const subtotal = Object.entries(s.cart).reduce((a, [id, q]) => a + (s.menu[id]?.price ?? 0) * q, 0)
  const jump = (c: Category) => {
    setCat(c)
    const el = scroller.current?.querySelector<HTMLElement>(`[data-cat="${c}"]`)
    if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 56, behavior: 'smooth' })
  }

  return (
    <div className="flex h-full flex-col">
      {link ? (
        <div className="px-4 pb-2 pt-1">
          <div className="flex items-center gap-2 rounded-xl bg-graphite px-3 py-2 text-xs"><Lock size={12} className="text-mint" /><span className="flex-1 truncate font-mono text-cream/80">eon.pk/shahi-karahi</span><Link2 size={12} className="text-muted" /></div>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-4 pb-2 pt-1">
          <button onClick={() => actions.setScreen('home')} className="grid h-9 w-9 place-items-center rounded-full bg-graphite"><ArrowLeft size={17} /></button>
          <span className="text-sm text-muted">Food</span>
        </div>
      )}
      <div ref={scroller} className="no-scrollbar relative flex-1 overflow-y-auto pb-28">
        <div className="relative mx-4 overflow-hidden rounded-3xl p-5" style={{ background: 'radial-gradient(120% 120% at 0% 0%, rgba(255,138,31,.55), transparent 55%), linear-gradient(135deg,#3a2414,#141519)' }}>
          <div className="absolute -right-4 -top-4 font-display text-[120px] font-bold leading-none text-white/[0.05]">SK</div>
          {link && <div className="chip mb-3 bg-mint/15 text-mint"><Link2 size={10} />Direct order · scanned from table QR</div>}
          {!link && s.plan === 'paid' && <div className="chip mb-3 bg-saffron text-ink"><Sparkles size={10} />Featured on EON</div>}
          <div className="font-display text-[26px] font-bold leading-tight">Shahi Karahi House</div>
          <div className="mt-1 text-xs text-cream/70">Circular Road, Narowal · Karahi · BBQ · Handi</div>
          <div className="mt-4 flex gap-4 text-xs">
            <span className="flex items-center gap-1"><Star size={12} className="fill-saffron text-saffron" /><b>4.8</b><span className="text-cream/60">(1.2k)</span></span>
            <span className="text-cream/80">25–30 min</span>
            <span className="font-mono text-cream/80">{rs(DELIVERY_FEE)} delivery</span>
          </div>
        </div>
        <div className="sticky top-0 z-10 mt-3 flex gap-2 overflow-x-auto bg-ink/90 px-4 py-2 backdrop-blur no-scrollbar">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => jump(c)} className={cx('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium', cat === c ? 'bg-cream text-ink' : 'bg-graphite text-cream/80')}>{c}</button>
          ))}
        </div>
        <div className="px-4">
          {CATEGORIES.map((c) => {
            const I = CAT_ICON[c]
            return (
              <div key={c} data-cat={c} className="pt-4">
                <div className="mb-2 font-display text-base font-semibold">{c}</div>
                <div className="space-y-2">
                  {MENU.filter((m) => m.cat === c).map((m) => {
                    const st = s.menu[m.id]
                    const q = s.cart[m.id] ?? 0
                    return (
                      <div key={m.id} className={cx('flex items-center gap-3 rounded-2xl border border-white/[0.05] bg-graphite p-3', !st.inStock && 'opacity-45')}>
                        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-saffron/25 to-transparent text-saffron"><I size={22} /></span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5"><span className="truncate text-sm font-medium">{m.name}</span>{m.popular && <Flame size={12} className="shrink-0 text-saffron" />}</div>
                          <div className="truncate text-[11px] text-muted">{m.desc}</div>
                          <motion.div key={st.price} initial={{ color: '#FF8A1F' }} animate={{ color: '#F4EFE6' }} transition={{ duration: 1.2 }} className="mt-1 font-mono text-sm">{rs(st.price)}</motion.div>
                        </div>
                        {!st.inStock ? <span className="text-[11px] font-medium text-muted">Sold out</span>
                          : q > 0 ? <Stepper qty={q} small onChange={(d) => actions.addToCart(m.id, d)} />
                            : <button onClick={() => actions.addToCart(m.id, 1)} className="rounded-full bg-saffron/10 px-3 py-1.5 text-xs font-semibold text-saffron ring-1 ring-saffron/30">Add</button>}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <AnimatePresence>
        {count > 0 && (
          <motion.button initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={() => actions.setScreen('checkout')} className="absolute inset-x-4 bottom-6 flex items-center justify-between rounded-2xl bg-saffron px-5 py-4 text-ink shadow-glow">
            <span className="flex items-center gap-2 text-sm font-semibold"><span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 font-mono text-[11px] text-saffron">{count}</span>View cart</span>
            <span className="font-mono text-sm font-semibold">{rs(subtotal)}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─────────────── Checkout ─────────────── */
const PAYMENTS: { k: Payment; label: string; sub: string; color: string }[] = [
  { k: 'cod', label: 'Cash on Delivery', sub: 'Pay the rider', color: '#3DDC97' },
  { k: 'jazzcash', label: 'JazzCash', sub: 'Mobile wallet', color: '#E2362B' },
  { k: 'easypaisa', label: 'Easypaisa', sub: 'Mobile wallet', color: '#2FB24C' },
]

function Checkout() {
  const s = useStore()
  const items = Object.entries(s.cart).map(([id, q]) => ({ m: MENU.find((x) => x.id === id)!, q })).filter((x) => x.m)
  const subtotal = items.reduce((a, { m, q }) => a + s.menu[m.id].price * q, 0)
  const back = () => actions.setScreen(s.plan === 'free' ? 'link' : 'restaurant')
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 pb-3 pt-1">
        <button onClick={back} className="grid h-9 w-9 place-items-center rounded-full bg-graphite"><ArrowLeft size={17} /></button>
        <div><div className="font-display text-lg font-semibold leading-tight">Checkout</div><div className="text-[11px] text-muted">Shahi Karahi House</div></div>
      </div>
      <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 pb-32">
        <div className="space-y-2 rounded-2xl bg-graphite p-3">
          {items.length === 0 && <div className="py-4 text-center text-sm text-muted">Cart is empty</div>}
          {items.map(({ m, q }) => (
            <div key={m.id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1"><div className="truncate text-sm">{m.name}</div><div className="font-mono text-xs text-muted">{rs(s.menu[m.id].price * q)}</div></div>
              <Stepper qty={q} small onChange={(d) => actions.addToCart(m.id, d)} />
            </div>
          ))}
        </div>
        <div>
          <div className="label mb-2">Deliver to</div>
          <div className="rounded-2xl bg-graphite p-3">
            <div className="flex items-center gap-2 text-sm"><MapPin size={15} className="text-saffron" />House 14, Street 3, {s.address}, Narowal</div>
            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
              {AREA_NAMES.map((a) => <button key={a} onClick={() => actions.setAddress(a)} className={cx('shrink-0 rounded-full px-3 py-1 text-[11px]', s.address === a ? 'bg-saffron text-ink' : 'bg-white/5 text-cream/70')}>{a}</button>)}
            </div>
          </div>
        </div>
        <div>
          <div className="label mb-2">Payment</div>
          <div className="space-y-2">
            {PAYMENTS.map((p) => (
              <button key={p.k} onClick={() => actions.setPayment(p.k)} className={cx('flex w-full items-center gap-3 rounded-2xl border bg-graphite p-3 text-left transition-colors', s.payment === p.k ? 'border-saffron/60' : 'border-transparent')}>
                <span className="grid h-9 w-9 place-items-center rounded-xl font-display text-xs font-bold text-white" style={{ background: p.color }}>{p.label[0]}</span>
                <span className="flex-1"><span className="block text-sm font-medium">{p.label}</span><span className="text-[11px] text-muted">{p.sub}</span></span>
                <span className={cx('grid h-5 w-5 place-items-center rounded-full border-2', s.payment === p.k ? 'border-saffron bg-saffron' : 'border-white/20')}>{s.payment === p.k && <Check size={11} className="text-ink" strokeWidth={3} />}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5 rounded-2xl bg-graphite p-4 text-sm">
          <div className="flex justify-between text-muted"><span>Subtotal</span><span className="font-mono">{rs(subtotal)}</span></div>
          <div className="flex justify-between text-muted"><span>Delivery fee</span><span className="font-mono">{rs(DELIVERY_FEE)}</span></div>
          <div className="my-2 h-px bg-white/[0.06]" />
          <div className="flex justify-between font-semibold"><span>Total</span><span className="font-mono">{rs(subtotal + DELIVERY_FEE)}</span></div>
        </div>
      </div>
      <div className="absolute inset-x-4 bottom-6">
        <motion.button whileTap={{ scale: 0.97 }} disabled={!items.length} onClick={actions.placeOrder} className="btn-primary w-full rounded-2xl py-4 text-[15px] disabled:opacity-40">
          Place order · {rs(subtotal + DELIVERY_FEE)}
        </motion.button>
      </div>
    </div>
  )
}

/* ─────────────── Tracking ─────────────── */
const TIMELINE = ['Placed', 'Accepted', 'Preparing', 'Picked up', 'Arriving', 'Delivered']

function Tracking() {
  const o = useActiveOrder()
  const s = useStore()
  const p = useDriveProgress(o)
  const [calling, setCalling] = useState(false)
  useEffect(() => { if (!calling) return; const h = setTimeout(() => setCalling(false), 2200); return () => clearTimeout(h) }, [calling])
  if (!o) return <div className="grid h-full place-items-center"><button className="btn-ghost" onClick={() => actions.setScreen(s.plan === 'free' ? 'link' : 'home')}>Back to home</button></div>

  const rider = riderById(o.riderId)
  const st = o.riderStage
  const idx = o.status === 'delivered' ? 5 : st === 'arrived' ? 4 : st === 'pickedup' ? 3 : ['preparing', 'ready'].includes(o.status) ? 2 : 0
  const riderVisible = ['accepted', 'pickedup', 'arrived'].includes(st)
  const remainingSec = st === 'pickedup' ? Math.max(0, (1 - p) * 14 * 60) : 0
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0')
  const ss = String(Math.floor(remainingSec % 60)).padStart(2, '0')
  const title = o.status === 'rejected' ? 'Order could not be accepted' : idx === 0 ? 'Waiting for restaurant…' : idx === 2 ? (o.status === 'ready' ? 'Food is ready, rider coming' : 'Your karahi is being cooked') : idx === 3 ? 'Rider is on the way' : idx === 4 ? 'Rider has arrived!' : 'Delivered'

  return (
    <div className="relative h-full">
      <div className="absolute inset-x-0 top-0 h-[48%]">
        <CityMap progress={p} showRoute={o.riderStage !== 'none' || idx >= 2} showRider={riderVisible} labels={false} className="h-full w-full" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink to-transparent" />
        <button onClick={() => actions.setScreen(s.plan === 'free' ? 'link' : 'home')} className="absolute left-4 top-2 grid h-9 w-9 place-items-center rounded-full bg-ink/80 backdrop-blur"><ArrowLeft size={17} /></button>
        <div className="absolute right-4 top-2 rounded-full bg-ink/80 px-3 py-1.5 font-mono text-[11px] backdrop-blur">{o.id}</div>
      </div>
      <motion.div initial={{ y: 60 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }} className="absolute inset-x-0 bottom-0 top-[44%] rounded-t-[28px] border-t border-white/[0.06] bg-graphite px-5 pt-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="label">{st === 'pickedup' ? 'Arriving in' : 'Status'}</div>
            <AnimatePresence mode="wait"><motion.div key={title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-1 font-display text-xl font-semibold">{title}</motion.div></AnimatePresence>
          </div>
          <div className="text-right">
            {st === 'pickedup' ? <><div className="font-mono text-2xl font-semibold text-mint">{mm}:{ss}</div><div className="text-[10px] text-muted">ETA {Math.ceil(remainingSec / 60)} min</div></>
              : <><div className="font-mono text-lg font-semibold">{idx >= 5 ? '✓' : '25–30'}</div><div className="text-[10px] text-muted">{idx >= 5 ? 'enjoy!' : 'min est.'}</div></>}
          </div>
        </div>
        <div className="mt-4 flex items-center">
          {TIMELINE.map((t, i) => (
            <div key={t} className="flex flex-1 flex-col items-center last:flex-none">
              <div className="flex w-full items-center">
                <motion.span animate={{ scale: i === idx ? [1, 1.25, 1] : 1 }} transition={{ repeat: i === idx ? Infinity : 0, duration: 1.6 }}
                  className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', i <= idx ? 'border-mint bg-mint' : 'border-white/15 bg-ink')}>
                  {i < idx && <Check size={10} className="text-ink" strokeWidth={3} />}
                </motion.span>
                {i < TIMELINE.length - 1 && <span className="h-0.5 flex-1 overflow-hidden bg-white/10"><motion.span className="block h-full bg-mint" initial={false} animate={{ width: i < idx ? '100%' : '0%' }} transition={{ duration: 0.6 }} /></span>}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[9px] text-muted">{TIMELINE.map((t, i) => <span key={t} className={cx(i === idx && 'text-cream')}>{t}</span>)}</div>

        {rider && riderVisible || (rider && o.status === 'delivered') ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex items-center gap-3 rounded-2xl bg-ink p-3">
            <Avatar name={rider!.name} hue={24} size={44} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">{rider!.name} <span className="text-[11px] text-muted">★ {rider!.rating}</span></div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted"><Bike size={12} />Honda CD-70 · <span className="font-mono text-cream/80">{rider!.bike}</span></div>
            </div>
            <button onClick={() => setCalling(true)} className="grid h-11 w-11 place-items-center rounded-full bg-mint text-ink shadow-mint"><Phone size={17} /></button>
          </motion.div>
        ) : (
          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-ink p-3 text-sm text-muted"><span className="relative grid h-10 w-10 place-items-center"><span className="absolute inset-0 rounded-full bg-saffron/25 animate-radar" /><Bike size={16} className="relative text-saffron" /></span>Assigning a rider as soon as food is ready…</div>
        )}
        <div className="mt-3 flex justify-between rounded-2xl bg-ink px-4 py-3 text-xs">
          <span className="text-muted">{o.items.map((i) => `${i.qty}× ${i.name.replace(' (Full)', '')}`).join(', ')}</span>
          <span className="ml-3 shrink-0 font-mono">{rs(o.total)}</span>
        </div>
      </motion.div>
      <AnimatePresence>
        {calling && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 grid place-items-center bg-ink/90 backdrop-blur">
            <div className="text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-mint text-ink animate-pulse"><Phone size={26} /></span><div className="mt-4 font-display text-lg">Calling {rider?.name}…</div><div className="text-xs text-muted">Demo — no real call</div></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─────────────── Rating ─────────────── */
const TAGS = ['Garam khana', 'Fast delivery', 'Polite rider', 'Great packing', 'Generous portion']

function Rating() {
  const o = useActiveOrder()
  const s = useStore()
  const [stars, setStars] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const home = () => actions.setScreen(s.plan === 'free' ? 'link' : 'home')
  if (!o) return <div className="grid h-full place-items-center"><button className="btn-ghost" onClick={home}>Back</button></div>
  const rated = o.rating != null
  const rider = riderById(o.riderId)
  return (
    <div className="flex h-full flex-col items-center px-6 pt-10 text-center">
      <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="grid h-20 w-20 place-items-center rounded-full bg-mint text-ink shadow-mint"><Check size={36} strokeWidth={3} /></motion.span>
      <div className="mt-6 font-display text-2xl font-semibold">{rated ? 'Shukriya!' : 'Order delivered'}</div>
      <div className="mt-1 text-sm text-muted">{rated ? 'Your feedback helps Shahi Karahi House.' : `How was your food from Shahi Karahi House${rider ? ` and ${rider.name.split(' ')[0]}'s delivery` : ''}?`}</div>
      <div className="mt-8"><Stars value={rated ? o.rating! : stars} size={36} onPick={rated ? undefined : setStars} /></div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {TAGS.map((t) => {
          const on = rated ? o.tags.includes(t) : tags.includes(t)
          return <button key={t} disabled={rated} onClick={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}
            className={cx('rounded-full px-3.5 py-1.5 text-xs transition-colors', on ? 'bg-saffron text-ink' : 'bg-graphite text-cream/80')}>{t}</button>
        })}
      </div>
      <div className="mt-auto w-full pb-8">
        {rated ? <button onClick={home} className="btn-ghost w-full py-3.5">Back to home</button>
          : <button disabled={!stars} onClick={() => actions.rate(stars, tags)} className="btn-primary w-full py-3.5 disabled:opacity-40">Submit rating</button>}
      </div>
    </div>
  )
}

