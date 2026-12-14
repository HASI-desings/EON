import { formatRs, kanbanColumn, KANBAN_COLUMNS, orderCode, timeAgo, type KanbanColumn } from '@eon/shared'
import { AnimatedItem, CountUp, useTick } from '@eon/ui/web'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, BellOff, Bike, CalendarClock, CircleAlert, MessageCircle, Printer, Send, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PageHead, useRestaurant } from '../App'
import { StatusChip } from '../components/StatusChip'
import { setMuted, startAlert, stopAlert, unlockAudio, muted as initialMuted } from '../lib/alert'
import { badge, notify, printReceipt } from '../lib/bridge'
import { receiptHtml } from '../lib/receipt'
import { errorText, fn, sb } from '../lib/sb'

type Order = Record<string, any> & { id: string; status: any; order_items: any[] }
const COL_LABEL: Record<KanbanColumn, string> = { new: 'New', preparing: 'Preparing', ready: 'Ready', out: 'Out for delivery', delivered: 'Delivered today' }
const SELECT = '*, order_items(*), riders(id, full_name, phone)'
const startOfDayPk = () => { const d = new Date(Date.now() + 5 * 3600_000); d.setUTCHours(0, 0, 0, 0); return new Date(d.getTime() - 5 * 3600_000).toISOString() }

export function Orders({ onNewCount }: { onNewCount: (n: number) => void }) {
  const { r } = useRestaurant()
  const [orders, setOrders] = useState<Map<string, Order>>(new Map())
  const [riders, setRiders] = useState<any[]>([])
  const [open, setOpen] = useState<string | null>(null)
  const [mute, setMute] = useState(initialMuted)
  const [err, setErr] = useState('')
  const seen = useRef<Set<string>>(new Set())
  const first = useRef(true)
  useTick(30_000)

  const fetchAll = useCallback(async () => {
    const { data, error } = await sb.from('orders').select(SELECT).eq('restaurant_id', r.id)
      .or(`status.in.(placed,accepted,preparing,ready,picked_up,on_the_way),placed_at.gte.${startOfDayPk()}`)
      .order('placed_at', { ascending: false }).limit(200)
    if (error) return setErr(errorText(error))
    setErr('')
    setOrders(new Map((data ?? []).map((o) => [o.id, o as Order])))
  }, [r.id])

  const fetchOne = useCallback(async (id: string) => {
    const { data } = await sb.from('orders').select(SELECT).eq('id', id).maybeSingle()
    if (data) setOrders((m) => new Map(m).set(id, data as Order))
  }, [])

  useEffect(() => {
    fetchAll()
    const loadRiders = () => sb.from('riders').select('id, full_name, phone, joined_at, revoked_at').eq('restaurant_id', r.id).then(({ data }) => setRiders(data ?? []))
    loadRiders()
    // Realtime: every change to our orders. On (re)subscribe we refetch everything, so nothing is lost while offline.
    const ch = sb.channel(`orders-${r.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${r.id}` }, (p) => fetchOne((p.new as any).id ?? (p.old as any).id))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'riders', filter: `restaurant_id=eq.${r.id}` }, () => { loadRiders() })
      .subscribe((status) => { if (status === 'SUBSCRIBED') fetchAll() })
    const resync = () => fetchAll()
    addEventListener('online', resync)
    const safety = setInterval(fetchAll, 60_000)
    return () => { sb.removeChannel(ch); removeEventListener('online', resync); clearInterval(safety); stopAlert() }
  }, [r.id, fetchAll, fetchOne])

  const list = useMemo(() => [...orders.values()], [orders])
  const fresh = list.filter((o) => o.status === 'placed')

  // Loud alert loops while anything is waiting; desktop notification once per new order.
  useEffect(() => {
    onNewCount(fresh.length); badge(fresh.length)
    if (fresh.length) startAlert(); else stopAlert()
    for (const o of fresh) if (!seen.current.has(o.id)) {
      seen.current.add(o.id)
      if (!first.current) notify(`New order ${orderCode(o.code, o.id)}`, `${o.order_items.length} item(s) · ${formatRs(o.total)}`)
    }
    first.current = false
  }, [fresh, onNewCount])

  const byCol = (c: KanbanColumn) => list.filter((o) => kanbanColumn(o.status) === c).sort((a, b) => (c === 'new' ? +new Date(a.placed_at) - +new Date(b.placed_at) : +new Date(b.updated_at) - +new Date(a.updated_at)))
  const todaySales = list.filter((o) => o.status === 'delivered').reduce((a, o) => a + o.subtotal, 0)
  const sel = open ? orders.get(open) : null

  return (
    <div onClick={unlockAudio}>
      <PageHead title="Orders">
        <span className="muted" style={{ fontWeight: 600 }}>Today · <CountUp to={todaySales} format={(n) => formatRs(n)} /></span>
        <button className="btn btn-ghost btn-sm" onClick={() => { setMuted(!mute); setMute(!mute) }} aria-pressed={mute}>
          {mute ? <><BellOff size={16} aria-hidden /> Alerts muted</> : <><Bell size={16} aria-hidden /> Alerts on</>}
        </button>
      </PageHead>
      <div className="page">
        {err && <div className="err" role="alert" style={{ marginBottom: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        <div className="kanban">
          {KANBAN_COLUMNS.map((c) => {
            const items = byCol(c)
            return (
              <section key={c} className="col" aria-label={COL_LABEL[c]}>
                <h3>{COL_LABEL[c]}<span className="n">{items.length}</span></h3>
                <AnimatePresence initial={false}>
                  {items.map((o, i) => (
                    <AnimatedItem key={o.id} layoutId={o.id} i={i}>
                      <OrderCard o={o} onOpen={() => setOpen(o.id)} />
                    </AnimatedItem>))}
                </AnimatePresence>
                {!items.length && <div className="empty" style={{ padding: 20, fontSize: 14 }}>Nothing here</div>}
              </section>)
          })}
        </div>
      </div>
      <AnimatePresence>
        {sel && <OrderDrawer key={sel.id} o={sel} riders={riders} onClose={() => setOpen(null)} onChanged={() => fetchOne(sel.id)} />}
      </AnimatePresence>
    </div>
  )
}

function OrderCard({ o, onOpen }: { o: Order; onOpen: () => void }) {
  const isNew = o.status === 'placed'
  return (
    <div className={`card ocard ${isNew ? 'new pulse-ring' : ''}`} onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen()}>
      <div className="row between"><b style={{ fontSize: 16 }}>{orderCode(o.code, o.id)}</b><span className="muted" style={{ fontSize: 12 }}>{timeAgo(o.placed_at)}</span></div>
      <div style={{ margin: '6px 0', fontWeight: 600 }}>{o.customer_name || 'Customer'}</div>
      <div className="muted" style={{ fontSize: 13 }}>{o.order_items.map((i: any) => `${i.qty}× ${i.name}`).join(', ')}</div>
      <div className="row between" style={{ marginTop: 10 }}>
        <StatusChip status={o.status} />
        <b className="tabular">{formatRs(o.total)}</b>
      </div>
      {o.scheduled_for && <div className="chip" style={{ background: 'var(--blue-tint)', color: 'var(--blue)', marginTop: 8 }}><CalendarClock size={13} aria-hidden /> Scheduled</div>}
      {o.riders && <div className="row muted" style={{ fontSize: 13, marginTop: 8 }}><Bike size={14} aria-hidden /> {o.riders.full_name}</div>}
    </div>
  )
}

const PREP = [10, 15, 20, 30, 45]
const REJECT_REASONS = ['Item(s) unavailable', 'Kitchen too busy', 'Closing soon', 'Outside our delivery area', 'Other']

function OrderDrawer({ o, riders, onClose, onChanged }: { o: Order; riders: any[]; onClose: () => void; onChanged: () => void }) {
  const { r } = useRestaurant()
  const [busy, setBusy] = useState(''), [err, setErr] = useState('')
  const [prep, setPrep] = useState(r.prep_time_min ?? 20)
  const [rejecting, setRejecting] = useState(false), [reason, setReason] = useState(REJECT_REASONS[0])
  const active = riders.filter((x) => x.joined_at && !x.revoked_at)

  async function act(label: string, body: Record<string, unknown>, fnName = 'update-status') {
    setBusy(label); setErr('')
    try {
      const res = await fn(fnName, { order_id: o.id, ...body })
      if (body.to === 'accepted' && r.auto_print) printReceipt(receiptHtml(res.order, o.order_items, r.name))
      onChanged()
      if (body.to === 'rejected' || body.to === 'cancelled') onClose()
    } catch (e) { setErr(errorText(e)); onChanged() } finally { setBusy('') }
  }

  return (
    <>
      <motion.div className="drawer-bg" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.aside className="drawer" role="dialog" aria-label={`Order ${o.code}`} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.22 }}>
        <div className="row between">
          <div><h2 style={{ margin: 0 }}>{orderCode(o.code, o.id)}</h2><div className="muted">{timeAgo(o.placed_at)} · {o.customer_name} · {o.customer_phone}</div></div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="row" style={{ margin: '12px 0', gap: 8, flexWrap: 'wrap' }}>
          <StatusChip status={o.status} />
          {o.scheduled_for && <span className="chip" style={{ background: 'var(--blue-tint)', color: 'var(--blue)' }}><CalendarClock size={13} aria-hidden /> For {new Date(o.scheduled_for).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', weekday: 'short', hour: 'numeric', minute: '2-digit' })}</span>}
        </div>
        <div className="card" style={{ padding: 14 }}>
          {o.order_items.map((i: any) => (
            <div key={i.id} className="row between" style={{ padding: '6px 0', alignItems: 'flex-start' }}>
              <div><b>{i.qty}×</b> {i.name}{i.variant_name ? ` · ${i.variant_name}` : ''}
                {(i.addons ?? []).map((a: any) => <div key={a.id} className="muted" style={{ fontSize: 13 }}>+ {a.name}{a.qty > 1 ? ` ×${a.qty}` : ''}</div>)}
                {i.spice_level && <div className="muted" style={{ fontSize: 13 }}>Spice: {i.spice_level}</div>}
                {i.instructions && <div style={{ fontSize: 13, color: 'var(--saffron-deep)' }}>“{i.instructions}”</div>}
              </div>
              <span className="tabular">{formatRs(i.line_total)}</span>
            </div>))}
          <hr style={{ border: 0, borderTop: '1px solid var(--line)' }} />
          <Line k="Subtotal" v={o.subtotal} /><Line k="Delivery" v={o.delivery_fee} /><Line k="Platform fee" v={o.platform_fee} />
          {o.discount > 0 && <Line k="Discount" v={-o.discount} />}{o.credit_used > 0 && <Line k="EON credit" v={-o.credit_used} />}
          <div className="row between" style={{ fontWeight: 800, fontSize: 18, marginTop: 6 }}><span>Rider collects (cash)</span><span className="tabular">{formatRs(o.total)}</span></div>
        </div>
        <p style={{ margin: '12px 0 4px' }}><b>Deliver to:</b> {o.delivery_line}{o.delivery_landmark ? ` — ${o.delivery_landmark}` : ''} <span className="muted">({o.distance_km} km)</span></p>
        {o.note_restaurant && <p style={{ margin: '4px 0', color: 'var(--saffron-deep)' }}><b>Note:</b> {o.note_restaurant}</p>}

        {err && <div className="err" role="alert" style={{ margin: '12px 0' }}><CircleAlert size={16} aria-hidden />{err}</div>}

        {o.status === 'placed' && !rejecting && (
          <div className="card" style={{ padding: 14, marginTop: 14 }}>
            <div className="label">Prep time</div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{PREP.map((m) => <button key={m} className={`tag ${prep === m ? 'on' : ''}`} onClick={() => setPrep(m)}>{m} min</button>)}</div>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn btn-primary" style={{ flex: 1 }} disabled={!!busy} onClick={() => act('accept', { to: 'accepted', prep_time: prep })}>{busy === 'accept' ? 'Accepting…' : `Accept · ${prep} min`}</button>
              <button className="btn btn-danger" disabled={!!busy} onClick={() => setRejecting(true)}>Reject</button>
            </div>
          </div>)}
        {rejecting && (
          <div className="card" style={{ padding: 14, marginTop: 14 }}>
            <div className="label">Why are you rejecting?</div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{REJECT_REASONS.map((x) => <button key={x} className={`tag ${reason === x ? 'on' : ''}`} onClick={() => setReason(x)}>{x}</button>)}</div>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn btn-danger" style={{ flex: 1 }} disabled={!!busy} onClick={() => act('reject', { to: 'rejected', note: reason })}>Reject order</button>
              <button className="btn btn-ghost" onClick={() => setRejecting(false)}>Back</button>
            </div>
          </div>)}

        {['accepted', 'preparing', 'ready'].includes(o.status) && (
          <div className="card" style={{ padding: 14, marginTop: 14 }}>
            <label className="label" htmlFor="rider">Rider</label>
            {active.length ? (
              <select id="rider" className="input" value={o.rider_id ?? ''} disabled={!!busy} onChange={(e) => e.target.value && act('assign', { rider_id: e.target.value }, 'assign-rider')}>
                <option value="">Choose a rider…</option>
                {active.map((x) => <option key={x.id} value={x.id}>{x.full_name} · {x.phone}</option>)}
              </select>) : <div className="muted">No active riders — add one in Riders.</div>}
            <div className="row" style={{ marginTop: 12 }}>
              {o.status !== 'ready' && <button className="btn btn-green" style={{ flex: 1 }} disabled={!!busy} onClick={() => act('ready', { to: 'ready' })}>Mark ready for pickup</button>}
              <button className="btn btn-ghost" onClick={() => printReceipt(receiptHtml(o, o.order_items, r.name))}><Printer size={16} aria-hidden /> Print</button>
              <button className="btn btn-danger" disabled={!!busy} onClick={() => confirm('Cancel this order? The customer will be notified.') && act('cancel', { to: 'cancelled', note: 'Cancelled by restaurant' })}>Cancel</button>
            </div>
          </div>)}
        {o.rider_id && ['picked_up', 'on_the_way'].includes(o.status) && <p className="row" style={{ marginTop: 14 }}><Bike size={16} aria-hidden /> {o.riders?.full_name} is delivering this order.</p>}
        {o.status === 'rejected' && <p className="muted">Rejected: {o.reject_reason}</p>}
        {o.status === 'cancelled' && <p className="muted">Cancelled: {o.cancel_reason}</p>}
        <Chat orderId={o.id} />
      </motion.aside>
    </>
  )
}
const Line = ({ k, v }: { k: string; v: number }) => <div className="row between muted" style={{ fontSize: 14 }}><span>{k}</span><span className="tabular">{v < 0 ? `−${formatRs(-v)}` : formatRs(v)}</span></div>

function Chat({ orderId }: { orderId: string }) {
  const [msgs, setMsgs] = useState<any[]>([]), [text, setText] = useState('')
  useEffect(() => {
    const load = () => sb.from('order_messages').select('*').eq('order_id', orderId).eq('thread', 'restaurant').order('created_at').then(({ data }) => setMsgs(data ?? []))
    load()
    const ch = sb.channel(`chat-${orderId}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_messages', filter: `order_id=eq.${orderId}` }, load).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [orderId])
  async function send(e: React.FormEvent) {
    e.preventDefault(); const body = text.trim(); if (!body) return
    setText('')
    await sb.from('order_messages').insert({ order_id: orderId, thread: 'restaurant', sender_role: 'restaurant', body })
  }
  return (
    <div className="card" style={{ padding: 14, marginTop: 14 }}>
      <div className="row label"><MessageCircle size={14} aria-hidden /> Chat with customer</div>
      <div style={{ maxHeight: 200, overflow: 'auto', display: 'grid', gap: 6 }}>
        {msgs.map((m) => <div key={m.id} style={{ justifySelf: m.sender_role === 'restaurant' ? 'end' : 'start', background: m.sender_role === 'restaurant' ? 'var(--saffron-tint)' : '#F3EEE9', padding: '6px 10px', borderRadius: 12, maxWidth: '80%' }}>{m.body}</div>)}
        {!msgs.length && <div className="muted" style={{ fontSize: 13 }}>No messages yet.</div>}
      </div>
      <form className="row" style={{ marginTop: 8 }} onSubmit={send}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message the customer…" maxLength={1000} />
        <button className="btn btn-primary" aria-label="Send"><Send size={16} /></button>
      </form>
    </div>
  )
}
