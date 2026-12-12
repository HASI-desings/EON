import { motion } from 'framer-motion'
import { Bike, Crown, Link2, MapPin, Phone, Wallet, X } from 'lucide-react'
import type { Order } from '../../types'
import { actions, useStore } from '../../store'
import { riderById } from '../../data/riders'
import { cx, mask, PAYMENT_LABEL, rs } from '../../lib'
import { Avatar } from '../../components/ui'

const STATUS: Record<Order['status'], [string, string]> = {
  new: ['New', 'bg-saffron/15 text-saffron'], preparing: ['Preparing', 'bg-white/10 text-cream'], ready: ['Ready', 'bg-mint/15 text-mint'],
  out: ['Out for delivery', 'bg-saffron/15 text-saffron'], delivered: ['Delivered', 'bg-mint/15 text-mint'], rejected: ['Rejected', 'bg-alert/15 text-alert'],
}

export function OrderDrawer({ o, onClose }: { o: Order; onClose: () => void }) {
  const s = useStore()
  const commission = s.plan === 'paid' ? Math.round((o.subtotal * s.commission) / 100) : 0
  const rider = riderById(o.riderId)
  return (
    <>
      <motion.div className="absolute inset-0 z-40 bg-black/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="absolute bottom-0 right-0 top-0 z-50 flex w-[380px] max-w-full flex-col border-l border-white/[0.07] bg-graphite/95 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-white/[0.06] p-5">
          <div>
            <div className="font-mono text-xs text-muted">{o.id}</div>
            <div className="mt-1 flex items-center gap-2"><span className="font-display text-xl font-semibold">Order details</span><span className={cx('chip', STATUS[o.status][1])}>{STATUS[o.status][0]}</span></div>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 hover:bg-white/10"><X size={16} /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5 scroll-thin">
          <div className="flex items-center gap-3">
            <Avatar name={o.customer} hue={200} size={42} />
            <div className="min-w-0 flex-1">
              <div className="font-medium">{o.customer}</div>
              <div className="flex items-center gap-3 text-xs text-muted"><span className="flex items-center gap-1"><MapPin size={12} />{o.area}, Narowal</span><span className="flex items-center gap-1 font-mono"><Phone size={12} />{mask(o.phone)}</span></div>
            </div>
          </div>
          <div className="flex gap-2">
            <span className="chip bg-white/5 text-cream/80"><Wallet size={11} />{PAYMENT_LABEL[o.payment]}</span>
            <span className={cx('chip', o.source === 'marketplace' ? 'bg-saffron/10 text-saffron' : 'bg-mint/10 text-mint')}>
              {o.source === 'marketplace' ? <><Crown size={11} />EON Marketplace</> : <><Link2 size={11} />Your direct link</>}
            </span>
          </div>
          <div>
            <div className="label mb-2">Items</div>
            <div className="divide-y divide-white/[0.05] rounded-xl border border-white/[0.06]">
              {o.items.map((i) => (
                <div key={i.id} className="flex items-center justify-between px-3 py-2.5 text-sm">
                  <span><span className="font-mono text-saffron">{i.qty}×</span> {i.name}</span>
                  <span className="font-mono text-muted">{rs(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-1.5 text-sm">
            <Row k="Subtotal" v={rs(o.subtotal)} />
            <Row k="Delivery fee" v={rs(o.deliveryFee)} />
            <Row k="Customer pays" v={rs(o.total)} strong />
            <div className="my-2 h-px bg-white/[0.06]" />
            <Row k={s.plan === 'paid' ? `EON commission (${s.commission}%)` : 'Commission — Own Delivery plan'} v={s.plan === 'paid' ? `−${rs(commission)}` : 'Rs 0'} tone={s.plan === 'paid' ? 'text-alert' : 'text-mint'} />
            <Row k="Your payout" v={rs(o.subtotal - commission)} strong tone="text-mint" />
          </div>
          {rider && (
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] p-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-saffron/10 text-saffron"><Bike size={18} /></span>
              <div className="flex-1"><div className="text-sm font-medium">{rider.name}{rider.fleet && <span className="ml-2 chip bg-saffron/10 text-saffron">EON Fleet</span>}</div><div className="font-mono text-xs text-muted">{rider.bike} · {mask(rider.phone)}</div></div>
            </div>
          )}
        </div>
        <div className="border-t border-white/[0.06] p-4">
          {o.status === 'new' && <div className="grid grid-cols-2 gap-2"><button className="btn bg-alert/10 text-alert" onClick={() => { actions.reject(o.id); onClose() }}>Reject</button><button className="btn-primary" onClick={() => actions.accept(o.id)}>Accept order</button></div>}
          {o.status === 'preparing' && <button className="btn-primary w-full" onClick={() => actions.ready(o.id)}>Mark Ready</button>}
          {o.status === 'ready' && o.riderStage === 'none' && <button className="btn w-full bg-mint text-ink shadow-mint" onClick={() => actions.assign(o.id, 'r1')}>Assign Bilal Ahmed</button>}
          {!['new', 'preparing'].includes(o.status) && !(o.status === 'ready' && o.riderStage === 'none') && <div className="text-center text-xs text-muted">Status updates live from the rider app</div>}
        </div>
      </motion.aside>
    </>
  )
}
function Row({ k, v, strong, tone = '' }: { k: string; v: string; strong?: boolean; tone?: string }) {
  return <div className={cx('flex justify-between', strong ? 'font-medium' : 'text-muted')}><span>{k}</span><span className={cx('font-mono', tone)}>{v}</span></div>
}
