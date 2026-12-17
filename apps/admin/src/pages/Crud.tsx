import { ask } from '@eon/ui/web'
import { CircleAlert, ImagePlus, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Head } from '../App'
import { errorText, sb, uploadImage, useLive } from '../lib/sb'

/** EON's warm tints first (they keep dark text readable), then a few bold brand colours. */
const PALETTE = ['#FFE7D6', '#FFF1C9', '#DDF5E4', '#DCEBFF', '#FFE0DC', '#EDE4FF', '#FFF8F0', '#FF7A1A', '#16A34A', '#1F1A17']
type Field = { k: string; t: 'text' | 'number' | 'bool' | 'select' | 'datetime' | 'json' | 'restaurant' | 'image' | 'color'; opts?: readonly string[]; nullable?: boolean; upper?: boolean }

/** One screen for every admin-managed config table. Writes are RLS-checked (is_admin) and audit-logged by triggers. */
export function Crud({ table, title, fields, order, readonly, single, note }: { table: string; title: string; fields: readonly Field[]; order: string; readonly?: boolean; single?: boolean; note?: string }) {
  const [rows, setRows] = useState<any[]>([]), [edit, setEdit] = useState<any | null>(null), [err, setErr] = useState('')
  const [restaurants, setRestaurants] = useState<any[]>([])
  const load = useCallback(() => { sb.from(table).select('*').order(order, { ascending: order === 'sort' || order === 'id' }).limit(300).then(({ data, error }) => { if (error) setErr(errorText(error)); setRows(data ?? []) }) }, [table, order])
  useLive([table], load)
  const [uploading, setUploading] = useState('')
  useEffect(() => { load(); if (fields.some((f) => f.t === 'restaurant')) sb.from('restaurants').select('id, name').order('name').then(({ data }) => setRestaurants(data ?? [])) }, [load, fields])

  async function save() {
    setErr('')
    const v: Record<string, unknown> = {}
    for (const f of fields) {
      let x = edit[f.k]
      if (f.t === 'number') x = x === '' || x == null ? (f.nullable ? null : 0) : Number(x)
      if (f.t === 'text' && f.upper && x) x = String(x).toUpperCase().trim()
      if ((f.t === 'text' || f.t === 'datetime' || f.t === 'image') && f.nullable && !x) x = null
      if (f.t === 'datetime' && x) x = new Date(x).toISOString()
      v[f.k] = x
    }
    const res = edit.id != null ? await sb.from(table).update(v).eq('id', edit.id) : await sb.from(table).insert(v)
    if (res.error) setErr(errorText(res.error)); else { setEdit(null); load() }
  }
  const show = (f: Field, x: any) => {
    if (f.t === 'bool') return x ? 'Yes' : 'No'
    if (f.t === 'datetime') return x ? new Date(x).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' }) : '—'
    if (f.t === 'json') return <code style={{ fontSize: 12 }}>{JSON.stringify(x)}</code>
    if (f.t === 'restaurant') return restaurants.find((r) => r.id === x)?.name ?? x
    if (f.t === 'color') return x ? <span className="row" style={{ gap: 8 }}><span className="swatch" style={{ background: x, width: 22, height: 22 }} />{x}</span> : '—'
    if (f.t === 'image') return x ? <img src={x} alt="" style={{ width: 96, height: 54, objectFit: 'cover', borderRadius: 10, display: 'block' }} /> : '—'
    return x ?? '—'
  }
  const input = (f: Field) => {
    const val = edit[f.k]
    const on = (x: unknown) => setEdit({ ...edit, [f.k]: x })
    if (f.t === 'image') return (
      <div className="row" style={{ gap: 10 }}>
        {val && <img src={val} alt="" style={{ width: 72, height: 44, objectFit: 'cover', borderRadius: 10 }} />}
        <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
          <ImagePlus size={16} aria-hidden />{uploading === f.k ? 'Uploading…' : val ? 'Change picture' : 'Upload picture'}
          <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
            const file = e.target.files?.[0]; if (!file) return
            setErr(''); setUploading(f.k)
            try { on(await uploadImage(table, file)) } catch (x) { setErr(errorText(x)) } finally { setUploading('') }
          }} />
        </label>
        {val && f.nullable && <button type="button" className="btn btn-ghost btn-sm" onClick={() => on('')} aria-label="Remove picture"><X size={14} /></button>}
      </div>)
    if (f.t === 'color') return (
      <div className="swatches" role="radiogroup" aria-label={f.k}>
        {PALETTE.map((c) => <button key={c} type="button" role="radio" aria-checked={val === c} aria-label={c} className={`swatch ${val === c ? 'on' : ''}`} style={{ background: c }} onClick={() => on(c)} />)}
        <label className={`swatch custom ${val && !PALETTE.includes(val) ? 'on' : ''}`} style={{ background: val && !PALETTE.includes(val) ? val : undefined }} title="Any colour">
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(val ?? '') ? val : '#ffe7d6'} onChange={(e) => on(e.target.value)} aria-label="Pick any colour" />
        </label>
      </div>)
    if (f.t === 'bool') return <button type="button" className={`toggle ${val ? 'on' : ''}`} role="switch" aria-checked={!!val} aria-label={f.k} onClick={() => on(!val)} />
    if (f.t === 'select') return <select className="input" aria-label={f.k} value={val ?? ''} onChange={(e) => on(e.target.value)}>{f.opts!.map((o) => <option key={o}>{o}</option>)}</select>
    if (f.t === 'restaurant') return <select className="input" aria-label={f.k} value={val ?? ''} onChange={(e) => on(e.target.value)}><option value="">Choose…</option>{restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
    if (f.t === 'datetime') return <input className="input" type="datetime-local" aria-label={f.k} value={val ? new Date(new Date(val).getTime() + 5 * 3600_000).toISOString().slice(0, 16) : ''} onChange={(e) => on(e.target.value ? `${e.target.value}:00+05:00` : '')} />
    // Numbers: never negative, never absurd (percentages ≤ 100, money ≤ Rs 1,000,000). Text: 200 characters.
    const max = /pct|percent/.test(f.k) ? 100 : /km/.test(f.k) ? 100 : 1_000_000
    if (f.t === 'number') return <input className="input" aria-label={f.k} type="number" min={0} max={max} step="any" value={val ?? ''}
      onChange={(e) => { const v = e.target.value; on(v === '' ? '' : String(Math.min(max, Math.max(0, Number(v))))) }} />
    return <input className="input" aria-label={f.k} type="text" maxLength={f.upper ? 30 : 200} value={val ?? ''} onChange={(e) => on(e.target.value)} />
  }
  return (
    <div>
      <Head title={title}>{!readonly && !single && <button className="btn btn-primary" onClick={() => setEdit(Object.fromEntries(fields.map((f) => [f.k, f.t === 'bool' ? true : f.t === 'select' ? f.opts![0] : ''])))}><Plus size={16} aria-hidden /> New</button>}</Head>
      <div className="page">
        {note && <p className="muted" style={{ marginTop: 0 }}>{note}</p>}
        {err && <div className="err" role="alert" style={{ marginBottom: 10 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        {edit && <div className="card" style={{ padding: 16, marginBottom: 14 }}>
          <div className="grid4">{fields.map((f) => <div key={f.k}><label className="label">{f.k.replace(/_/g, ' ')}</label>{input(f)}</div>)}</div>
          <div className="row" style={{ marginTop: 12 }}><button className="btn btn-primary" onClick={save}><Save size={16} aria-hidden /> Save</button><button className="btn btn-ghost" onClick={() => setEdit(null)}><X size={16} aria-hidden /> Cancel</button></div>
        </div>}
        <div className="card" style={{ overflow: 'auto' }}><table className="t">
          <thead><tr>{fields.map((f) => <th key={f.k}>{f.k.replace(/_/g, ' ')}</th>)}{!readonly && <th />}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}>{fields.map((f) => <td key={f.k}>{show(f, r[f.k])}</td>)}
            {!readonly && <td style={{ whiteSpace: 'nowrap' }}><button className="btn btn-ghost btn-sm" aria-label="Edit" onClick={() => setEdit(r)}><Pencil size={14} /></button>
              {!single && <button className="btn btn-ghost btn-sm" aria-label="Delete" onClick={async () => { if (!(await ask({ title: 'Delete this?', body: 'This can’t be undone.', confirm: 'Delete', danger: true }))) return; const { error } = await sb.from(table).delete().eq('id', r.id); if (error) setErr(errorText(error)); else load() }}><Trash2 size={14} /></button>}</td>}</tr>)}</tbody></table>
          {!rows.length && <div className="empty">Nothing yet.</div>}
        </div>
      </div>
    </div>
  )
}
