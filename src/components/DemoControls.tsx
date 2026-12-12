import { AnimatePresence, motion } from 'framer-motion'
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { demo, STEPS, useStore } from '../store'
import { cx } from '../lib'

export function DemoControls({ hidden }: { hidden: boolean }) {
  const { demo: d } = useStore()
  const total = STEPS.length
  const done = d.step >= total
  const idle = !d.running && d.step === 0
  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="fixed bottom-4 right-4 z-[200]">
          {idle ? (
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={demo.start} className="btn-primary rounded-full px-4 py-2.5 text-[13px]">
              <Play size={14} className="fill-ink" /> Run Demo Order
            </motion.button>
          ) : (
            <div className="glass w-[330px] max-w-[calc(100vw-2rem)] rounded-2xl p-2.5 shadow-2xl">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-saffron">{Math.min(d.step, total)}/{total}</span>
                <span className="flex-1 truncate text-xs text-cream/90">{done ? 'Demo complete — press ▶ to replay' : d.step === 0 ? 'Starting…' : STEPS[d.step - 1].label}</span>
                <button title="Pause / Play" onClick={d.running ? demo.pause : demo.start} className="grid h-7 w-7 place-items-center rounded-lg bg-white/5 hover:bg-white/10">
                  {d.running ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button title="Next step (Space)" onClick={demo.next} disabled={done} className="grid h-7 w-7 place-items-center rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30"><SkipForward size={13} /></button>
                <button title="Reset (R)" onClick={demo.reset} className="grid h-7 w-7 place-items-center rounded-lg bg-white/5 hover:bg-white/10"><RotateCcw size={13} /></button>
              </div>
              <div className="mt-2 flex gap-1">
                {STEPS.map((_, i) => (
                  <span key={i} className={cx('h-1 flex-1 rounded-full transition-colors duration-500', i < d.step ? 'bg-saffron' : i === d.step && d.running ? 'bg-saffron/40 animate-pulse' : 'bg-white/10')} />
                ))}
              </div>
              <div className="mt-1.5 text-[10px] text-muted">Space next · R reset · H hide</div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
