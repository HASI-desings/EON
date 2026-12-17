import { motion } from 'framer-motion'
import { CheckCircle2, CircleAlert, Download, FileSpreadsheet, TriangleAlert, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { errorText, rpc, sb } from '../lib/sb'
import { type Dish, type DishType, type Group, type Row, COLUMNS, MAX_ROWS, parseCsv, readMenu, sampleCsv } from '../lib/menuCsv'
import { formatTime } from './TimePicker'

type Result = { added: number; updated: number; failed: { line: number; name: string; why: string }[]; categories: number; stopped: boolean }

/**
 * Menu → Import CSV. Three steps: pick a file → check every row (nothing is sent yet) → upload with a live progress bar.
 * A dish whose name already exists in the same category is updated instead of duplicated, so a fixed file can be re-imported.
 */
export function MenuImport({ restaurantId, groups, types, onClose, onDone }: {
  restaurantId: string; groups: Group[]; types: DishType[]; onClose: () => void; onDone: () => void
}) {
  const [file, setFile] = useState(''), [rows, setRows] = useState<Row[]>([]), [fatal, setFatal] = useState(''), [extra, setExtra] = useState<string[]>([])
  const [step, setStep] = useState<'pick' | 'check' | 'upload' | 'done'>('pick')
  const [done, setDone] = useState(0), [total, setTotal] = useState(0), [now, setNow] = useState('')
  const [result, setResult] = useState<Result | null>(null), [drag, setDrag] = useState(false)
  const stop = useRef(false)
  const ok = rows.filter((r) => r.dish), bad = rows.filter((r) => !r.dish)

  async function read(f: File) {
    setFatal(''); setFile(f.name)
    if (!/\.(csv|txt)$/i.test(f.name)) return setFatal('Pick a .csv file. In Excel or Google Sheets use File → Save as / Download → CSV.')
    if (f.size > 2_000_000) return setFatal('That file is over 2 MB — split it into smaller files.')
    const out = readMenu(parseCsv(await f.text()), groups, types)
    setExtra(out.unknownColumns)
    if (out.fatal) return setFatal(out.fatal)
    setRows(out.rows); setStep('check')
  }

  function sample() {
    const url = URL.createObjectURL(new Blob([sampleCsv()], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = 'eon-menu-template.csv'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  async function upload() {
    stop.current = false; setStep('upload'); setDone(0)
    const res: Result = { added: 0, updated: 0, failed: [], categories: 0, stopped: false }
    try {
      // what is on the menu right now, so names can be matched (case-insensitive)
      const [c, i] = await Promise.all([
        sb.from('menu_categories').select('id, name, sort').eq('restaurant_id', restaurantId),
        sb.from('menu_items').select('id, name, category_id').eq('restaurant_id', restaurantId),
      ])
      if (c.error) throw c.error
      if (i.error) throw i.error
      const cats = new Map((c.data ?? []).map((x) => [x.name.trim().toLowerCase(), x.id as string]))
      const items = new Map((i.data ?? []).map((x) => [`${x.category_id}|${x.name.trim().toLowerCase()}`, x.id as string]))
      const newCats = [...new Set(ok.map((r) => r.dish!.category))].filter((n, k, all) => !cats.has(n.toLowerCase()) && all.findIndex((m) => m.toLowerCase() === n.toLowerCase()) === k)
      setTotal(newCats.length + ok.length)
      let sort = c.data?.length ?? 0, step = 0

      // 1 · categories first, in the order they appear in the file
      for (const name of newCats) {
        if (stop.current) break
        setNow(`Creating category “${name}”`)
        const { data, error } = await sb.from('menu_categories').insert({ restaurant_id: restaurantId, name, sort: sort++ }).select('id').single()
        if (error) for (const r of ok.filter((r) => r.dish!.category.toLowerCase() === name.toLowerCase())) res.failed.push({ line: r.line, name: r.dish!.name, why: `category “${name}”: ${errorText(error)}` })
        else { cats.set(name.toLowerCase(), data.id); res.categories++ }
        setDone(++step)
      }

      // 2 · dishes, three at a time (fast, but gentle on the connection), in file order
      const queue = ok.filter((r) => cats.has(r.dish!.category.toLowerCase()))
      step += ok.length - queue.length; setDone(step)
      let next = 0
      const worker = async () => {
        while (next < queue.length && !stop.current) {
          const r = queue[next++], d = r.dish as Dish
          const category_id = cats.get(d.category.toLowerCase())!
          const id = items.get(`${category_id}|${d.name.toLowerCase()}`) ?? null
          setNow(d.name)
          try {
            const newId = await rpc<string>('upsert_menu_item', { p: {
              id, category_id, name: d.name, name_ur: d.name_ur, description: d.description, image_url: d.image_url,
              base_price: d.base_price, dish_group_id: d.dish_group_id, dish_type_ids: d.dish_type_ids,
              variants: d.variants, addons: d.addons, available_from: d.available_from, available_to: d.available_to,
              is_popular: d.is_popular, in_stock: d.in_stock,
            } })
            if (id) res.updated++
            else { res.added++; if (newId) items.set(`${category_id}|${d.name.toLowerCase()}`, newId) }
          } catch (e) { res.failed.push({ line: r.line, name: d.name, why: errorText(e) }) }
          setDone(++step)
        }
      }
      await Promise.all([worker(), worker(), worker()])
      res.stopped = stop.current
    } catch (e) {
      res.failed.push({ line: 0, name: 'Import', why: errorText(e) })
    }
    res.failed.sort((a, b) => a.line - b.line)
    setResult(res); setStep('done'); onDone()
  }

  const pct = total ? Math.round((done / total) * 100) : 0
  const busy = step === 'upload'
  const summary = (d: Dish) => [d.variants.length ? `${d.variants.length} sizes` : '', d.addons.length ? `${d.addons.length} add-ons` : '',
    d.available_from ? `${formatTime(d.available_from)}–${formatTime(d.available_to) || '…'}` : ''].filter(Boolean).join(' · ')

  return (
    <>
      <motion.div className="drawer-bg" onClick={() => !busy && onClose()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div className="drawer drawer-wide" role="dialog" aria-label="Import menu from CSV" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.22 }}>
        <div className="row between"><h2 style={{ margin: 0 }}>Import menu from CSV</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy} aria-label="Close"><X size={18} /></button></div>
        <div className="imp-steps" aria-hidden>{['Pick file', 'Check', 'Upload'].map((s, k) => <span key={s} className={k <= ['pick', 'check', 'upload', 'done'].indexOf(step) ? 'on' : ''}>{k + 1} · {s}</span>)}</div>

        {step === 'pick' && <>
          <p className="muted" style={{ marginTop: 0 }}>One row per dish. Make it in Excel or Google Sheets, then save as <b>CSV</b>. Start from the sample — it already has the right columns and examples.</p>
          <button type="button" className="btn btn-ghost" onClick={sample}><Download size={16} aria-hidden /> Download sample CSV</button>
          <label className={`imp-drop ${drag ? 'on' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) read(f) }}>
            <FileSpreadsheet size={30} aria-hidden />
            <b>{file || 'Choose your CSV file'}</b>
            <span className="muted">or drop it here · up to {MAX_ROWS} dishes</span>
            <input type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) read(f) }} />
          </label>
          {fatal && <div className="err" role="alert" style={{ marginTop: 12 }}><CircleAlert size={16} aria-hidden />{fatal}</div>}
          <details className="imp-help">
            <summary>What goes in each column</summary>
            <table className="t"><tbody>
              <tr><td><code>category</code>*</td><td>Menu section, e.g. Burgers. Made for you if it doesn’t exist.</td></tr>
              <tr><td><code>name</code>*</td><td>Dish name. Same name in the same category = that dish gets updated.</td></tr>
              <tr><td><code>price</code>*</td><td>Rupees, e.g. 650</td></tr>
              <tr><td><code>food_group</code>*</td><td>{groups.map((g) => g.id).join(' · ')}</td></tr>
              <tr><td><code>dish_types</code>*</td><td>One or more, split with |, e.g. zinger|burger</td></tr>
              <tr><td><code>description</code></td><td>Up to 300 letters</td></tr>
              <tr><td><code>sizes</code></td><td>Name:Price, split with |, e.g. Small:550|Large:850 (first = default)</td></tr>
              <tr><td><code>addons</code></td><td>Name:Price or Name:Price:MaxQty, e.g. Cheese:100|Dip:50:3</td></tr>
              <tr><td><code>available_from / _to</code></td><td>e.g. 11:00 AM and 11:30 PM — empty = all day</td></tr>
              <tr><td><code>popular / in_stock</code></td><td>yes or no</td></tr>
              <tr><td><code>name_ur, image_url</code></td><td>Urdu name; https:// picture link</td></tr>
            </tbody></table>
            {groups.map((g) => <p key={g.id} className="muted" style={{ fontSize: 12.5, margin: '8px 0 0' }}><b>{g.name_en} dish types:</b> {types.filter((t) => t.group_id === g.id).map((t) => t.slug ?? t.name_en).join(', ')}</p>)}
            <p className="muted" style={{ fontSize: 12.5 }}>Columns: {COLUMNS.join(', ')}</p>
          </details>
        </>}

        {step === 'check' && <>
          <div className="imp-tiles">
            <div><b>{ok.length}</b><span>ready</span></div>
            <div className={bad.length ? 'bad' : ''}><b>{bad.length}</b><span>with problems</span></div>
            <div><b>{new Set(ok.map((r) => r.dish!.category.toLowerCase())).size}</b><span>categories</span></div>
          </div>
          {extra.length > 0 && <div className="imp-note"><TriangleAlert size={15} aria-hidden /> Ignored columns: {extra.join(', ')}</div>}
          {bad.length > 0 && <div className="imp-note bad"><CircleAlert size={15} aria-hidden /> Fix these lines in your sheet and pick the file again — or import only the ready dishes now.</div>}
          <div className="imp-list">
            {[...bad, ...ok].map((r) => (
              <div key={r.line} className={`imp-row ${r.dish ? '' : 'bad'}`}>
                <span className="imp-line">{r.line}</span>
                {r.dish ? <CheckCircle2 size={16} className="ok" aria-label="Ready" /> : <CircleAlert size={16} aria-label="Problem" />}
                <div style={{ minWidth: 0 }}>
                  {r.dish ? <><b>{r.dish.name}</b> <span className="muted">· {r.dish.category} · Rs {r.dish.base_price.toLocaleString('en-PK')}</span>
                    {summary(r.dish) && <div className="muted" style={{ fontSize: 12.5 }}>{summary(r.dish)}</div>}</>
                    : <div>{r.errors.map((e) => <div key={e}>{e}</div>)}</div>}
                  {r.warnings.map((w) => <div key={w} className="imp-warn">{w}</div>)}
                </div>
              </div>))}
          </div>
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn btn-ghost" onClick={() => { setStep('pick'); setRows([]); setFile('') }}>Pick another file</button>
            <button className="btn btn-primary" style={{ flex: 1 }} disabled={!ok.length} onClick={upload}><Upload size={16} aria-hidden /> Import {ok.length} dish{ok.length === 1 ? '' : 'es'}</button>
          </div>
        </>}

        {step === 'upload' && <div className="imp-progress">
          <div className="imp-pct tabular">{pct}%</div>
          <div className="imp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Import progress"><i style={{ width: `${pct}%` }} /></div>
          <div className="muted tabular">{done} of {total} · {now}</div>
          <p className="muted" style={{ fontSize: 13 }}>Keep this window open until it finishes.</p>
          <button className="btn btn-ghost btn-sm" onClick={() => { stop.current = true; setNow('Stopping after the current dish…') }}>Stop</button>
        </div>}

        {step === 'done' && result && <>
          <div className="imp-tiles">
            <div><b>{result.added}</b><span>added</span></div>
            <div><b>{result.updated}</b><span>updated</span></div>
            <div className={result.failed.length ? 'bad' : ''}><b>{result.failed.length}</b><span>failed</span></div>
          </div>
          <p className="muted">{result.stopped ? 'Stopped early — the dishes above were saved. ' : ''}{result.categories ? `${result.categories} new categor${result.categories === 1 ? 'y' : 'ies'} created. ` : ''}
            {bad.length ? `${bad.length} line${bad.length === 1 ? ' was' : 's were'} skipped because of problems.` : ''}</p>
          {result.failed.length > 0 && <div className="imp-list">{result.failed.map((f, k) => (
            <div key={k} className="imp-row bad"><span className="imp-line">{f.line || '–'}</span><CircleAlert size={16} aria-hidden /><div><b>{f.name}</b><div>{f.why}</div></div></div>))}</div>}
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 16 }} onClick={onClose}>Done</button>
        </>}
      </motion.div>
    </>
  )
}
