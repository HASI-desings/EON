import { AnimatePresence, motion } from 'framer-motion'
import { Bike, Check, Crown, X } from 'lucide-react'
import { useState } from 'react'
import type { Order } from '../types'
import { actions, useDriveProgress, useStore } from '../store'
import { FLEET_RIDER, RIDERS, riderById } from '../data/riders'
import { ago, cx, PAYMENT_SHORT, rs } from '../lib'
import { Stars } from './ui'

export function OrderCard({ o, onOpen }: { o: Order; onOpen: () => void }) {
  const s = useStore()
  const [assign, setAssign] = useState(false)
  const p = useDriveProgress(o.status === 'out' ? o : null)
  const rider = riderById(o.riderId)
  const count = o.items.reduce((a, i) => a + i.qty, 0)
  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn() }

  return (
    <motion.div
      layout layoutId={o.id}
      initial={{ opacity: 0, y: -14, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      onClick={onOpen}
      className={cx('relative cursor-pointer rounded-xl border bg-ink/70 p-2.5 text-left transition-colors',
        o.status === 'new' ? 'border-saffron/50 animate-pulse-ring' : 'border-white/[0.06] hover:border-white/15',
        s.activeId === o.id && o.status !== 'delivered' && 'ring-1 ring-mint/40')}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono text-[10.5px] text-muted">{o.id}</span>
        <span className="truncate text-[10px] text-muted">{ago(o.createdAt)}</span>
      </div>
      <div className="mt-1 truncate text-[13px] font-medium leading-tight">{o.customer}</div>
      <div className="truncate text-[11px] text-muted">{o.area} · {count} items</div>
      <div className="mt-1.5 flex items-center justify-between gap-1">
        <span className="font-mono text-[12.5px]">{rs(o.total)}</span>
        <span className="flex items-center gap-1">
          {o.source === 'marketplace' && <Crown size={11} className="text-saffron" />}
          <span className="chip bg-white/5 text-[9.5px] text-muted">{PAYMENT_SHORT[o.payment]}</span>
        </span>
      </div>

      {o.status === 'new' && (
        <div className="mt-2 grid grid-cols-[1fr_auto] gap-1.5">
          <button onClick={stop(() => actions.accept(o.id))} className="btn-primary rounded-lg px-2 py-1 text-[11px]"><Check size={12} />Accept</button>
          <button onClick={stop(() => actions.reject(o.id))} className="btn rounded-lg bg-alert/10 px-2 py-1 text-[11px] text-alert hover:bg-alert/20"><X size={12} /></button>
        </div>
      )}
      {o.status === 'preparing' && (
        <button onClick={stop(() => actions.ready(o.id))} className="btn-ghost mt-2 w-full rounded-lg px-2 py-1 text-[11px]">Mark Ready</button>
      )}
      {o.status === 'ready' && (o.riderStage === 'none' ? (
        <div className="relative mt-2">
          <button onClick={stop(() => setAssign((v) => !v))} className="btn w-full rounded-lg bg-mint/15 px-2 py-1 text-[11px] text-mint hover:bg-mint/25"><Bike size={12} />Assign Rider</button>
          <AnimatePresence>
            {assign && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                className="glass absolute left-0 right-0 top-full z-30 mt-1 space-y-0.5 rounded-xl p-1 shadow-2xl">
                {RIDERS.filter((r) => s.riderStatus[r.id] === 'online').map((r) => (
                  <button key={r.id} onClick={stop(() => { actions.assign(o.id, r.id); setAssign(false) })} className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-white/5">
                    {r.name} <span className="font-mono text-muted">{r.bike}</span>
                  </button>
                ))}
                {s.plan === 'paid' && (
                  <button onClick={stop(() => { actions.assign(o.id, FLEET_RIDER.id); setAssign(false) })} className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-[11px] text-saffron hover:bg-saffron/10">
                    ⚡ EON Fleet — nearest rider
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <div className="mt-2 truncate rounded-lg bg-white/[0.03] px-2 py-1 text-[10.5px] text-muted">
          {o.riderStage === 'requested' ? `Waiting for ${rider?.name.split(' ')[0]}…` : `${rider?.name.split(' ')[0]} coming to pick up`}
        </div>
      ))}
      {o.status === 'out' && (
        <div className="mt-2">
          <div className="flex justify-between text-[10px] text-muted"><span className="truncate">{rider?.name}</span><span className="font-mono text-mint">{Math.round(p * 100)}%</span></div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-mint" style={{ width: `${p * 100}%` }} /></div>
        </div>
      )}
      {o.status === 'delivered' && (
        <div className="mt-1.5 flex items-center justify-between">
          {o.rating ? <Stars value={o.rating} size={10} /> : <span className="text-[10px] text-muted">Awaiting rating</span>}
          <Check size={12} className="text-mint" />
        </div>
      )}
    </motion.div>
  )
}
