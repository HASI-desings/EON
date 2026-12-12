import { motion } from 'framer-motion'
import { useState } from 'react'
import { CATEGORIES, MENU, type Category } from '../../data/menu'
import { actions, useStore } from '../../store'
import { cx } from '../../lib'
import { Switch } from '../../components/ui'

export function MenuView() {
  const s = useStore()
  const [cat, setCat] = useState<Category>('Karahi')
  const items = MENU.filter((m) => m.cat === cat)
  return (
    <div className="space-y-4">
      <Header title="Menu manager" sub="Price and stock changes appear instantly in the customer app." />
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={cx('relative rounded-full px-4 py-1.5 text-xs font-medium', cat === c ? 'text-ink' : 'bg-white/[0.04] text-cream/80 hover:bg-white/[0.08]')}>
            {cat === c && <motion.span layoutId="menu-cat" className="absolute inset-0 rounded-full bg-saffron" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span className="relative">{c} <span className="opacity-60">{MENU.filter((m) => m.cat === c).length}</span></span>
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {items.map((m, i) => {
          const st = s.menu[m.id]
          return (
            <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className={cx('glass flex items-center gap-4 rounded-2xl p-4 transition-opacity', !st.inStock && 'opacity-55')}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className="truncate font-medium">{m.name}</span>{m.popular && <span className="chip bg-saffron/10 text-saffron">Popular</span>}</div>
                <div className="truncate text-xs text-muted">{m.desc}</div>
              </div>
              <label className="flex items-center gap-1 rounded-xl border border-white/[0.07] bg-ink/60 px-2.5 py-1.5 focus-within:border-saffron/60">
                <span className="text-[11px] text-muted">Rs</span>
                <input type="number" value={st.price} onChange={(e) => actions.setPrice(m.id, Number(e.target.value))} className="w-16 bg-transparent text-right font-mono text-sm outline-none" />
              </label>
              <div className="flex w-[88px] items-center justify-end gap-2">
                <span className={cx('text-[11px]', st.inStock ? 'text-mint' : 'text-muted')}>{st.inStock ? 'In stock' : 'Sold out'}</span>
                <Switch on={st.inStock} onChange={() => actions.toggleStock(m.id)} size="sm" />
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export function Header({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
      {right}
    </div>
  )
}
