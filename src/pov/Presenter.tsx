import { AnimatePresence, motion } from 'framer-motion'
import { useStore, STEPS } from '../store'
import { useWindowSize } from '../hooks'
import { DeviceFrame, FRAME_H, FRAME_W } from '../components/DeviceFrame'
import { PlanToggle } from '../components/PlanToggle'
import { ShinyText } from '../components/bits/ShinyText'
import { RestaurantDashboard } from './RestaurantDashboard'
import { CustomerApp } from './CustomerApp'
import { RiderApp } from './RiderApp'
import { cx } from '../lib'

export function Presenter({ topbar }: { topbar: React.ReactNode }) {
  const s = useStore()
  const { w, h } = useWindowSize()
  const rightW = w * 0.45 - 24
  const scale = Math.max(0.45, Math.min(0.9, (rightW / 2 - 16) / FRAME_W, (h - 190) / FRAME_H))
  const label = s.demo.step === 0 ? 'Press ▶ Run Demo Order — or click through it yourself' : STEPS[s.demo.step - 1].label
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-4 border-b border-white/[0.06] px-5 py-2.5">
        {topbar}
        <div className="min-w-0 flex-1 text-center">
          <AnimatePresence mode="wait">
            <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="truncate text-sm">
              {s.demo.step > 0 && <span className="mr-2 font-mono text-saffron">{s.demo.step}/{STEPS.length}</span>}
              <ShinyText text={label} speed={4} />
            </motion.div>
          </AnimatePresence>
        </div>
        <PlanToggle size="sm" />
      </div>
      <div className="flex min-h-0 flex-1 gap-4 p-4">
        <div className="relative min-w-0 overflow-hidden rounded-3xl border border-white/[0.07] shadow-2xl" style={{ width: '55%' }}>
          <RestaurantDashboard compact />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-1 items-center justify-center gap-4">
            <Phone label="Customer · iPhone"><DeviceFrame kind="iphone" scale={scale}><CustomerApp /></DeviceFrame></Phone>
            <Phone label="Rider · Android"><DeviceFrame kind="android" scale={scale}><RiderApp /></DeviceFrame></Phone>
          </div>
          <motion.div layout className={cx('mt-3 rounded-2xl border p-3 text-xs leading-relaxed transition-colors', s.plan === 'free' ? 'border-mint/30 bg-mint/[0.05] text-mint/90' : 'border-saffron/30 bg-saffron/[0.05] text-saffron/90')}>
            {s.plan === 'free'
              ? <><b>Own Delivery — Free:</b> customers order from your own link / QR, your riders deliver with EON Rider, live tracking included, <b>0% commission</b>.</>
              : <><b>Marketplace — Paid:</b> listed & Featured for every EON user in Narowal, your riders or EON Fleet deliver, <b>{s.commission}% per order</b>.</>}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
function Phone({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-col items-center gap-2">{children}<span className="label">{label}</span></div>
}
