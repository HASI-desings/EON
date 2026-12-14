import { pkDate } from '@eon/shared'
import { AnimatedItem, CountUp } from '@eon/ui/web'
import { MessageSquareReply, Star } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { PageHead, useRestaurant } from '../App'
import { errorText, rpc, sb, useLive } from '../lib/sb'

const Stars = ({ n }: { n: number }) => <span className="row" style={{ gap: 2 }} aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} fill={i <= n ? '#FFC83D' : 'none'} color={i <= n ? '#E0A800' : '#D8CCBF'} aria-hidden />)}</span>

export function Reviews() {
  const { r } = useRestaurant()
  const [list, setList] = useState<any[]>([]), [reply, setReply] = useState<Record<string, string>>({}), [err, setErr] = useState('')
  const load = useCallback(() => { sb.from('reviews').select('*').eq('restaurant_id', r.id).order('created_at', { ascending: false }).limit(100).then(({ data }) => setList(data ?? [])) }, [r.id])
  useEffect(() => { load() }, [load])
  useLive(['reviews'], load, `restaurant_id=eq.${r.id}`)
  const avg = list.length ? list.reduce((a, x) => a + x.food_rating, 0) / list.length : 0
  return (
    <div>
      <PageHead title="Reviews" />
      <div className="page">
        <div className="grid3" style={{ marginBottom: 18 }}>
          <div className="card stat"><div className="k">Average food rating</div><div className="v"><CountUp to={avg} format={(n) => n.toFixed(2)} /> <Star size={22} fill="#FFC83D" color="#E0A800" aria-hidden /></div></div>
          <div className="card stat"><div className="k">Reviews</div><div className="v"><CountUp to={list.length} /></div></div>
          <div className="card stat"><div className="k">Waiting for your reply</div><div className="v"><CountUp to={list.filter((x) => !x.reply && x.comment).length} /></div></div>
        </div>
        {err && <div className="err" role="alert">{err}</div>}
        {list.map((x, i) => (
          <AnimatedItem key={x.id} i={i}>
            <div className="card" style={{ padding: 16, marginBottom: 10 }}>
              <div className="row between"><div className="row"><b>{x.customer_name || 'Customer'}</b><Stars n={x.food_rating} /></div><span className="muted">{pkDate(x.created_at)}</span></div>
              {x.tags?.length > 0 && <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: 'wrap' }}>{x.tags.map((t: string) => <span key={t} className="chip" style={{ background: 'var(--green-tint)', color: 'var(--green-deep)' }}>{t}</span>)}</div>}
              {x.comment && <p style={{ margin: '8px 0' }}>{x.comment}</p>}
              {x.reply ? <div style={{ background: 'var(--saffron-tint)', padding: 10, borderRadius: 12 }}><b>Your reply:</b> {x.reply}</div>
                : <form className="row" onSubmit={async (e) => { e.preventDefault(); try { await rpc('reply_review', { p_review: x.id, p_reply: reply[x.id] }); load() } catch (e) { setErr(errorText(e)) } }}>
                    <input className="input" placeholder="Write a public reply…" value={reply[x.id] ?? ''} onChange={(e) => setReply({ ...reply, [x.id]: e.target.value })} maxLength={500} required />
                    <button className="btn btn-ghost"><MessageSquareReply size={16} aria-hidden /> Reply</button></form>}
            </div>
          </AnimatedItem>))}
        {!list.length && <div className="empty">No reviews yet.</div>}
      </div>
    </div>
  )
}
