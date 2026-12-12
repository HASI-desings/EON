import { AnimatePresence, motion } from 'framer-motion'
import { Plus, QrCode, X } from 'lucide-react'
import { useState } from 'react'
import { RIDERS } from '../../data/riders'
import { useStore } from '../../store'
import { mask } from '../../lib'
import { Avatar, StatusChip } from '../../components/ui'
import { QRCode } from '../../components/QRCode'
import { SpotlightCard } from '../../components/bits/SpotlightCard'
import { Header } from './MenuView'

export function RidersView() {
  const s = useStore()
  const [qr, setQr] = useState(false)
  return (
    <div className="relative space-y-4">
      <Header title="Your riders" sub={s.plan === 'free' ? 'Own Delivery plan — your riders deliver every order with the EON Rider app.' : 'Marketplace plan — your riders first, EON Fleet backs you up at rush hour.'}
        right={<button className="btn-primary" onClick={() => setQr(true)}><Plus size={15} />Add rider</button>} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {RIDERS.map((r, i) => (
          <motion.div key={r.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <SpotlightCard className="glass rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <Avatar name={r.name} hue={20 + i * 40} size={44} />
                <div className="min-w-0"><div className="truncate font-medium">{r.name}</div><div className="font-mono text-xs text-muted">{mask(r.phone)}</div></div>
              </div>
              <div className="mt-4 flex items-center justify-between"><StatusChip status={s.riderStatus[r.id]} /><span className="font-mono text-xs text-muted">{r.bike}</span></div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-white/[0.03] py-2"><div className="font-mono text-lg">{s.riderDeliveries[r.id] ?? 0}</div><div className="text-[10px] text-muted">today</div></div>
                <div className="rounded-xl bg-white/[0.03] py-2"><div className="font-mono text-lg">{r.rating}</div><div className="text-[10px] text-muted">rating</div></div>
              </div>
            </SpotlightCard>
          </motion.div>
        ))}
        <button onClick={() => setQr(true)} className="grid min-h-[190px] place-items-center rounded-2xl border border-dashed border-white/15 text-muted transition hover:border-saffron/50 hover:text-saffron">
          <span className="flex flex-col items-center gap-2"><QrCode size={26} /><span className="text-sm">Invite a rider by QR</span></span>
        </button>
      </div>
      <AnimatePresence>
        {qr && (
          <motion.div className="fixed inset-0 z-[150] grid place-items-center bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQr(false)}>
            <motion.div onClick={(e) => e.stopPropagation()} initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="glass relative w-[340px] rounded-3xl p-6 text-center">
              <button onClick={() => setQr(false)} className="absolute right-4 top-4 text-muted hover:text-cream"><X size={18} /></button>
              <div className="label">Add rider</div>
              <div className="mt-1 font-display text-xl font-semibold">Shahi Karahi House</div>
              <div className="mx-auto mt-5 w-fit rounded-2xl p-2 shadow-glow"><QRCode value="eon://rider/join?restaurant=shahi-karahi-house&code=NRL-7Q2X" size={200} /></div>
              <p className="mt-4 text-sm text-cream/90">Rider scans this to install <b className="text-saffron">EON Rider</b></p>
              <p className="mt-1 font-mono text-xs text-muted">Invite code NRL-7Q2X</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
