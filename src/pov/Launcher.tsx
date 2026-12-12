import { AnimatePresence, motion } from 'framer-motion'
import { ExternalLink, LayoutDashboard, MonitorPlay, Smartphone, Bike } from 'lucide-react'
import { useEffect, useState } from 'react'
import { LogoMark } from '../components/Logo'
import { SplitText } from '../components/bits/SplitText'
import { ShinyText } from '../components/bits/ShinyText'
import { SpotlightCard } from '../components/bits/SpotlightCard'
import { CityMap } from '../components/CityMap'
import { PlanToggle } from '../components/PlanToggle'
import { useNow } from '../store'
import { openWindow, type Pov } from '../hooks'

const CARDS: { pov: Pov; title: string; desc: string; icon: typeof Bike; tone: string; win: boolean }[] = [
  { pov: 'dashboard', title: 'Restaurant Dashboard', desc: 'Owner view — live orders board, menu, riders, earnings and plans.', icon: LayoutDashboard, tone: 'from-saffron/30', win: true },
  { pov: 'customer', title: 'Customer App', desc: 'iPhone — browse, order, track the rider live, rate. Plus Mart & Services.', icon: Smartphone, tone: 'from-[#6aa7ff]/25', win: true },
  { pov: 'rider', title: 'Rider App', desc: 'Android — go online, accept trips, navigate, collect cash.', icon: Bike, tone: 'from-mint/25', win: true },
  { pov: 'presenter', title: 'Presenter Mode', desc: 'All three side-by-side — the best way to show an owner the full flow.', icon: MonitorPlay, tone: 'from-[#ff5a8a]/25', win: false },
]

export function Launcher({ go }: { go: (p: Pov) => void }) {
  const [splash, setSplash] = useState(() => !sessionStorage.getItem('eon-splash'))
  useEffect(() => {
    if (!splash) return
    const h = setTimeout(() => { setSplash(false); sessionStorage.setItem('eon-splash', '1') }, 2300)
    return () => clearTimeout(h)
  }, [splash])
  const now = useNow(true)
  const loop = (now % 14000) / 14000

  return (
    <div className="relative h-full overflow-hidden">
      {/* ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-[10%] -top-[20%] h-[70vh] w-[70vh] rounded-full bg-saffron/20 blur-[120px] animate-float1" />
        <div className="absolute -bottom-[25%] right-[-10%] h-[70vh] w-[70vh] rounded-full bg-mint/10 blur-[120px] animate-float2" />
        <div className="absolute inset-y-0 right-0 w-[60%] opacity-40 [mask-image:radial-gradient(closest-side,black,transparent)]">
          <CityMap progress={loop} className="h-full w-full" />
        </div>
      </div>

      <AnimatePresence>
        {splash && (
          <motion.div className="absolute inset-0 z-50 grid place-items-center bg-ink" exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }} transition={{ duration: 0.7 }}>
            <div className="flex flex-col items-center">
              <motion.div initial={{ scale: 0.4, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
                <LogoMark size={120} />
              </motion.div>
              <SplitText text="EON" delay={0.35} stagger={0.12} className="mt-6 font-display text-6xl font-bold tracking-[0.3em]" />
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-3 text-sm text-muted">Narowal ki apni app — Food · Mart · Services</motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-center px-8 py-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: splash ? 2.4 : 0.1 }} className="flex items-center gap-3">
          <LogoMark size={44} />
          <div className="chip bg-white/5 text-muted ring-1 ring-white/10">Offline sales demo · v1</div>
        </motion.div>
        <h1 className="mt-6 font-display text-[clamp(56px,9vw,120px)] font-bold leading-[0.9] tracking-tight">
          {!splash && <SplitText text="EON" stagger={0.08} />}
        </h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: splash ? 2.6 : 0.4 }} className="mt-4 max-w-xl text-lg text-cream/80">
          <ShinyText text="Narowal ki apni app — Food · Mart · Services" speed={5} />
        </motion.p>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: splash ? 2.7 : 0.5 }} className="mt-6"><PlanToggle /></motion.div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((c, i) => (
            <motion.div key={c.pov} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (splash ? 2.7 : 0.5) + i * 0.09, type: 'spring', stiffness: 200, damping: 22 }}>
              <SpotlightCard onClick={() => go(c.pov)} className="glass h-full cursor-pointer rounded-3xl p-5 transition-transform hover:-translate-y-1">
                <div className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${c.tone} to-transparent opacity-60`} />
                <div className="relative">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink/60 ring-1 ring-white/10"><c.icon size={22} className="text-saffron" /></span>
                  <div className="mt-5 font-display text-xl font-semibold">{c.title}</div>
                  <p className="mt-1.5 min-h-[60px] text-sm text-muted">{c.desc}</p>
                  <div className="mt-4 flex gap-2">
                    <button onClick={(e) => { e.stopPropagation(); go(c.pov) }} className="btn-primary px-3 py-1.5 text-xs">Open here</button>
                    {c.win && <button onClick={(e) => { e.stopPropagation(); openWindow(c.pov) }} className="btn-ghost px-3 py-1.5 text-xs"><ExternalLink size={12} />Window</button>}
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: splash ? 3.2 : 0.9 }} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
          <button onClick={() => { openWindow('dashboard'); setTimeout(() => openWindow('customer'), 150); setTimeout(() => openWindow('rider'), 300) }} className="text-saffron hover:underline">Open all three windows →</button>
          <span>Works fully offline · all data is fictional</span>
          <span className="font-mono">Space next · R reset · H hide controls</span>
        </motion.div>
      </div>
    </div>
  )
}
