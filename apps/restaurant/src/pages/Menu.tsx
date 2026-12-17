import { formatRs } from '@eon/shared'
import { AnimatedItem, ask } from '@eon/ui/web'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert, FileUp, ImagePlus, Pencil, Plus, Tag, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { PageHead, useRestaurant } from '../App'
import { errorText, rpc, sb, uploadImage, useLive } from '../lib/sb'
import { clampNum } from '../lib/validate'
import { TimePicker } from '../components/TimePicker'
import { MenuImport } from '../components/MenuImport'

type Group = { id: 'fast_food' | 'desi' | 'dessert'; name_en: string }
type DT = { id: string; group_id: string; slug: string | null; name_en: string }

export function Menu() {
  const { r, role } = useRestaurant()
  const canEdit = role !== 'cashier'
  const [cats, setCats] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [groups, setGroups] = useState<Group[]>([]), [types, setTypes] = useState<DT[]>([])
  const [edit, setEdit] = useState<any | null>(null), [importing, setImporting] = useState(false)
  const [err, setErr] = useState(''), [loaded, setLoaded] = useState(false)

  const load = useCallback(async () => {
    const [c, i, g, t] = await Promise.all([
      sb.from('menu_categories').select('*').eq('restaurant_id', r.id).order('sort'),
      sb.from('menu_items').select('*, item_variants(*), item_addons(*), menu_item_dish_types(dish_type_id)').eq('restaurant_id', r.id).order('sort'),
      sb.from('dish_groups').select('id, name_en').order('sort'),
      sb.from('dish_types').select('id, group_id, slug, name_en').eq('active', true).order('sort'),
    ])
    setCats(c.data ?? []); setItems(i.data ?? []); setGroups((g.data ?? []) as Group[]); setTypes(t.data ?? []); setLoaded(true)
  }, [r.id])
  useEffect(() => { load() }, [load])
  useLive(['menu_categories', 'menu_items', 'item_variants', 'item_addons', 'menu_item_dish_types'], load)

  async function act(f: () => Promise<unknown>) { setErr(''); try { await f(); await load() } catch (e) { setErr(errorText(e)) } }
  // Inline form (Electron has no window.prompt, which is why the old button did nothing).
  const [newCat, setNewCat] = useState<string | null>(null)
  async function addCategory(e?: React.FormEvent) {
    e?.preventDefault()
    const name = (newCat ?? '').trim()
    if (name.length < 2) { setErr('Type a category name, like “Burgers” or “BBQ”.'); return }
    if (cats.some((c) => c.name.toLowerCase() === name.toLowerCase())) { setErr(`You already have a “${name}” category.`); return }
    await act(async () => { const { error } = await sb.from('menu_categories').insert({ restaurant_id: r.id, name, sort: cats.length }); if (error) throw error })
    setNewCat(null)
  }
  const typeName = (id: string) => types.find((t) => t.id === id)?.name_en ?? ''

  return (
    <div>
      <PageHead title="Menu">{canEdit && <><button className="btn btn-ghost" disabled={!loaded} onClick={() => setImporting(true)}><FileUp size={16} aria-hidden /> Import CSV</button>
        <button className="btn btn-ghost" onClick={() => { setErr(''); setNewCat('') }}><Plus size={16} aria-hidden /> Category</button>
        <button className="btn btn-primary" disabled={!cats.length} onClick={() => setEdit({ category_id: cats[0]?.id, name: '', base_price: 0, dish_group_id: '', dish_type_ids: [], variants: [], addons: [], in_stock: true })}><Plus size={16} aria-hidden /> Item</button></>}</PageHead>
      <div className="page">
        {err && <div className="err" role="alert" style={{ marginBottom: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        {newCat !== null && <form className="card row" style={{ padding: 14, marginBottom: 14, gap: 10 }} onSubmit={addCategory}>
          <input className="input" autoFocus maxLength={40} placeholder="Category name, e.g. Burgers" aria-label="New category name" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
          <button className="btn btn-primary" type="submit" style={{ whiteSpace: 'nowrap' }}><Plus size={16} aria-hidden /> Add category</button>
          <button className="btn btn-ghost" type="button" onClick={() => setNewCat(null)}>Cancel</button>
        </form>}
        {!loaded && <MenuSkeleton />}
        {loaded && !cats.length && <div className="empty">Start by adding a category, then your dishes — or bring your whole menu at once with <b>Import CSV</b>. Every dish needs Food Finder tags so hungry customers can find it.</div>}
        {cats.map((c) => (
          <section key={c.id} style={{ marginBottom: 26 }}>
            <div className="row between"><h2 style={{ margin: '0 0 10px' }}>{c.name}</h2>
              {canEdit && <button className="btn btn-ghost btn-sm" aria-label={`Delete ${c.name}`} onClick={async () => (await ask({ title: `Delete “${c.name}”?`, body: 'Every dish in this category is deleted too.', confirm: 'Delete', danger: true })) && act(async () => { const { error } = await sb.from('menu_categories').delete().eq('id', c.id); if (error) throw error })}><Trash2 size={14} /></button>}
            </div>
            <div className="card">
              <table className="t"><thead><tr><th>Dish</th><th>Food Finder</th><th>Price</th><th>In stock</th><th /></tr></thead><tbody>
                <AnimatePresence>{items.filter((i) => i.category_id === c.id).map((i) => (
                  <motion.tr key={i.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <td><div className="row">{i.image_url ? <img src={i.image_url} alt="" width={44} height={44} style={{ borderRadius: 10, objectFit: 'cover' }} /> : <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--saffron-tint)' }} />}
                      <div><b>{i.name}</b>{i.is_popular && <span className="chip" style={{ background: 'var(--sunshine-tint)', color: '#6B4A00', marginLeft: 6 }}>Popular</span>}<div className="muted" style={{ fontSize: 13 }}>{i.item_variants.length ? `${i.item_variants.length} sizes` : ''}{i.item_addons.length ? ` · ${i.item_addons.length} add-ons` : ''}</div></div></div></td>
                    <td><div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>{i.menu_item_dish_types.map((t: any) => <span key={t.dish_type_id} className="chip" style={{ background: 'var(--green-tint)', color: 'var(--green-deep)' }}><Tag size={11} aria-hidden />{typeName(t.dish_type_id)}</span>)}</div></td>
                    <td className="tabular">{formatRs(i.base_price)}</td>
                    <td><button className={`toggle ${i.in_stock ? 'on' : ''}`} role="switch" aria-checked={i.in_stock} aria-label={`${i.name} in stock`} onClick={() => act(() => rpc('set_item_stock', { p_item: i.id, p_in_stock: !i.in_stock }))} /></td>
                    <td>{canEdit && <button className="btn btn-ghost btn-sm" aria-label={`Edit ${i.name}`} onClick={() => setEdit({ ...i, dish_type_ids: i.menu_item_dish_types.map((t: any) => t.dish_type_id), variants: i.item_variants, addons: i.item_addons })}><Pencil size={14} /></button>}</td>
                  </motion.tr>))}</AnimatePresence>
              </tbody></table>
            </div>
          </section>))}
      </div>
      <AnimatePresence>{edit && <ItemEditor item={edit} cats={cats} groups={groups} types={types} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load() }} />}</AnimatePresence>
      <AnimatePresence>{importing && <MenuImport restaurantId={r.id} groups={groups} types={types} onClose={() => setImporting(false)} onDone={load} />}</AnimatePresence>
    </div>
  )
}

/** Placeholder rows shaped like the real table while the menu loads, so nothing jumps when it arrives. */
function MenuSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading menu">
      {[4, 3].map((rows, s) => (
        <section key={s} style={{ marginBottom: 26 }}>
          <div className="skel" style={{ width: 150, height: 26, marginBottom: 12, animationDelay: `${s * 0.15}s` }} />
          <div className="card" style={{ padding: '6px 14px' }}>
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className="row" style={{ gap: 14, padding: '12px 0', borderTop: i ? '1px solid var(--line)' : undefined }}>
                <div className="skel" style={{ width: 44, height: 44, flex: 'none' }} />
                <div style={{ flex: 1, display: 'grid', gap: 7 }}>
                  <div className="skel" style={{ width: `${46 + ((i * 17) % 30)}%`, height: 14 }} />
                  <div className="skel" style={{ width: `${22 + ((i * 11) % 18)}%`, height: 11 }} />
                </div>
                <div className="skel" style={{ width: 90, height: 22, borderRadius: 999 }} />
                <div className="skel" style={{ width: 64, height: 16 }} />
                <div className="skel" style={{ width: 42, height: 24, borderRadius: 999 }} />
              </div>))}
          </div>
        </section>))}
    </div>
  )
}

function ItemEditor({ item, cats, groups, types, onClose, onSaved }: { item: any; cats: any[]; groups: Group[]; types: DT[]; onClose: () => void; onSaved: () => void }) {
  const { r } = useRestaurant()
  const [f, setF] = useState<any>(item)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [uploading, setUploading] = useState<string | null>(null)
  const set = (k: string, v: unknown) => setF((x: any) => ({ ...x, [k]: v }))
  const toggleType = (id: string) => set('dish_type_ids', f.dish_type_ids.includes(id) ? f.dish_type_ids.filter((x: string) => x !== id) : [...f.dish_type_ids, id])

  async function upload(file: File) {
    setErr('')
    const preview = URL.createObjectURL(file)
    setUploading(preview)
    try {
      const url = await uploadImage(`restaurants/${r.id}/items`, file)
      await new Promise<void>((res) => { const im = new Image(); im.onload = im.onerror = () => res(); im.src = url }) // swap only once it can show
      set('image_url', url)
    } catch (e) { setErr(errorText(e)) } finally { setUploading(null); URL.revokeObjectURL(preview) }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('')
    if (uploading) return setErr('Wait a moment — the photo is still uploading.')
    if (!f.dish_group_id || !f.dish_type_ids.length) return setErr('Pick a Food Finder group and at least one dish type.')
    setBusy(true)
    try {
      await rpc('upsert_menu_item', { p: { ...f, id: f.id ?? null, base_price: Number(f.base_price),
        variants: f.variants.map((v: any) => ({ name: v.name, price: Number(v.price), is_default: !!v.is_default })),
        addons: f.addons.map((a: any) => ({ name: a.name, price: Number(a.price), max_qty: Number(a.max_qty ?? 1) })) } })
      onSaved()
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const listEditor = (key: 'variants' | 'addons', label: string) => (
    <div style={{ marginTop: 14 }}>
      <div className="row between"><span className="label">{label}</span><button type="button" className="btn btn-ghost btn-sm" onClick={() => set(key, [...f[key], { name: '', price: 0, max_qty: 1 }])}><Plus size={14} aria-hidden /> Add</button></div>
      {f[key].map((v: any, i: number) => (
        <div key={i} className="row" style={{ marginBottom: 6 }}>
          <input className="input" placeholder="Name" maxLength={40} value={v.name} required onChange={(e) => set(key, f[key].map((x: any, j: number) => (j === i ? { ...x, name: e.target.value } : x)))} />
          <input className="input" style={{ width: 120 }} type="number" min={0} max={100000} aria-label="Price" value={v.price} onChange={(e) => set(key, f[key].map((x: any, j: number) => (j === i ? { ...x, price: clampNum(e.target.value, 0, 100000) } : x)))} />
          <button type="button" className="btn btn-ghost btn-sm" aria-label="Remove" onClick={() => set(key, f[key].filter((_: any, j: number) => j !== i))}><X size={14} /></button>
        </div>))}
    </div>)

  return (
    <>
      <motion.div className="drawer-bg" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.form className="drawer" onSubmit={save} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.22 }}>
        <div className="row between"><h2 style={{ margin: 0 }}>{f.id ? 'Edit dish' : 'New dish'}</h2><button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <label className="row" style={{ marginTop: 14, cursor: uploading ? 'progress' : 'pointer', gap: 12 }} aria-busy={!!uploading}>
          <div className={`thumb ${uploading ? 'uploading' : ''}`}>
            {uploading || f.image_url ? <img src={uploading ?? f.image_url} alt="" /> : <ImagePlus aria-hidden />}
            {uploading && <span className="thumb-spin" aria-hidden />}
          </div>
          <span className="btn btn-ghost btn-sm">{uploading ? 'Uploading…' : f.image_url ? 'Change photo' : 'Upload photo'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden disabled={!!uploading}
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) upload(file) }} />
        </label>
        <label className="label" htmlFor="in" style={{ marginTop: 14 }}>Name</label><input id="in" className="input" required minLength={2} maxLength={60} value={f.name} onChange={(e) => set('name', e.target.value)} />
        <div className="grid2" style={{ marginTop: 12 }}>
          <div><label className="label" htmlFor="ip">Price (Rs)</label><input id="ip" className="input" type="number" min={0} max={100000} required value={f.base_price} onChange={(e) => set('base_price', clampNum(e.target.value, 0, 100000))} /></div>
          <div><label className="label" htmlFor="ic">Category</label><select id="ic" className="input" value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        </div>
        <label className="label" htmlFor="id" style={{ marginTop: 12 }}>Description</label><textarea id="id" className="input" rows={3} maxLength={300} style={{ resize: 'none', height: 92 }} value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} />
        <div className="card" style={{ padding: 14, marginTop: 14, border: '1.5px solid var(--saffron)' }}>
          <div className="label">Food Finder group (required)</div>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{groups.map((g) => <button type="button" key={g.id} className={`tag ${f.dish_group_id === g.id ? 'on' : ''}`} onClick={() => setF((x: any) => ({ ...x, dish_group_id: g.id, dish_type_ids: x.dish_group_id === g.id ? x.dish_type_ids : [] }))}>{g.name_en}</button>)}</div>
          {f.dish_group_id && <><div className="label" style={{ marginTop: 12 }}>Dish types (pick at least one)</div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{types.filter((t) => t.group_id === f.dish_group_id).map((t) => <button type="button" key={t.id} className={`tag ${f.dish_type_ids.includes(t.id) ? 'on' : ''}`} aria-pressed={f.dish_type_ids.includes(t.id)} onClick={() => toggleType(t.id)}>{t.name_en}</button>)}</div></>}
        </div>
        {listEditor('variants', 'Sizes (optional — price replaces the base price)')}
        {listEditor('addons', 'Add-ons (optional)')}
        {/* one time per row: two full pickers side by side are wider than the drawer and pushed it off-screen */}
        <div className="label" style={{ marginTop: 14 }}>Only available at certain times? (optional)</div>
        <div className="avail">
          <span className="muted">From</span><TimePicker label="Available from" optional value={f.available_from} onChange={(v) => set('available_from', v)} />
          <span className="muted">Until</span><TimePicker label="Available until" optional value={f.available_to} onChange={(v) => set('available_to', v)} />
        </div>
        <label className="row" style={{ marginTop: 14 }}><input type="checkbox" checked={!!f.is_popular} onChange={(e) => set('is_popular', e.target.checked)} /> Mark as popular</label>
        {err && <div className="err" role="alert" style={{ marginTop: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        <div className="row" style={{ marginTop: 18 }}>
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={busy}>{busy ? 'Saving…' : 'Save dish'}</button>
          {f.id && <button type="button" className="btn btn-danger" onClick={async () => { if (!(await ask({ title: 'Delete this dish?', body: 'Customers will no longer see it.', confirm: 'Delete dish', danger: true }))) return; const { error } = await sb.from('menu_items').delete().eq('id', f.id); if (error) setErr(errorText(error)); else onSaved() }}><Trash2 size={16} aria-hidden /> Delete</button>}
        </div>
      </motion.form>
    </>
  )
}
