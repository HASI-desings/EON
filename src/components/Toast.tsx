import { AnimatePresence, motion } from 'framer-motion'
import { BellRing } from 'lucide-react'
import { useEffect } from 'react'

export interface ToastItem { id: string; title: string; body: string }

function One({ t, onDone }: { t: ToastItem; onDone: (id: string) => void }) {
  useEffect(() => { const h = setTimeout(() => onDone(t.id), 4200); return () => clearTimeout(h) }, [t.id, onDone])
  return (
    <motion.div layout initial={{ opacity: 0, x: 40, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="glass pointer-events-auto flex w-72 items-start gap-3 rounded-2xl p-3 shadow-2xl">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-saffron/15 text-saffron animate-pulse-ring"><BellRing size={16} /></span>
      <div className="min-w-0">
        <div className="text-sm font-semibold">{t.title}</div>
        <div className="truncate text-xs text-muted">{t.body}</div>
      </div>
    </motion.div>
  )
}

export function ToastStack({ toasts, onDone }: { toasts: ToastItem[]; onDone: (id: string) => void }) {
  return (
    <div className="pointer-events-none absolute right-4 top-4 z-50 flex flex-col gap-2">
      <AnimatePresence>{toasts.map((t) => <One key={t.id} t={t} onDone={onDone} />)}</AnimatePresence>
    </div>
  )
}
