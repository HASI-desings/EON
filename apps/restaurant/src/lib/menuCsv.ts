/**
 * Menu CSV import: parse a spreadsheet export into dishes ready for `upsert_menu_item`.
 * Pure functions only (no network), so the whole template can be checked before anything uploads.
 *
 * One row = one dish. Required: category, name, price, food_group, dish_types.
 * Lists inside a cell use "|":  sizes "Small:550|Large:850"  ·  addons "Cheese:100|Dip:50:3" (name:price[:max qty])
 */

export type DishType = { id: string; group_id: string; slug?: string | null; name_en: string }
export type Group = { id: string; name_en: string }
export type Variant = { name: string; price: number; is_default: boolean }
export type Addon = { name: string; price: number; max_qty: number }
export type Dish = {
  category: string; name: string; name_ur: string; description: string; image_url: string
  base_price: number; dish_group_id: string; dish_type_ids: string[]
  variants: Variant[]; addons: Addon[]; available_from: string; available_to: string; is_popular: boolean; in_stock: boolean
}
export type Row = { line: number; dish: Dish | null; errors: string[]; warnings: string[] }

export const MAX_ROWS = 500
const MAX_PRICE = 100000

export const COLUMNS = ['category', 'name', 'price', 'food_group', 'dish_types', 'description', 'sizes', 'addons',
  'available_from', 'available_to', 'popular', 'in_stock', 'name_ur', 'image_url'] as const
type Col = (typeof COLUMNS)[number]

// Headers people actually type in Excel → our column names.
const ALIASES: Record<string, Col> = {
  category: 'category', section: 'category', menu_category: 'category',
  name: 'name', dish: 'name', item: 'name', dish_name: 'name', item_name: 'name',
  price: 'price', base_price: 'price', rs: 'price', price_rs: 'price',
  food_group: 'food_group', group: 'food_group', dish_group: 'food_group', food_finder_group: 'food_group',
  dish_types: 'dish_types', dish_type: 'dish_types', types: 'dish_types', type: 'dish_types', tags: 'dish_types',
  description: 'description', details: 'description', desc: 'description',
  sizes: 'sizes', size: 'sizes', variants: 'sizes', options: 'sizes',
  addons: 'addons', add_ons: 'addons', addon: 'addons', extras: 'addons',
  available_from: 'available_from', from: 'available_from', start: 'available_from',
  available_to: 'available_to', available_until: 'available_to', to: 'available_to', until: 'available_to', end: 'available_to',
  popular: 'popular', is_popular: 'popular',
  in_stock: 'in_stock', stock: 'in_stock', available: 'in_stock',
  name_ur: 'name_ur', urdu_name: 'name_ur', urdu: 'name_ur',
  image_url: 'image_url', image: 'image_url', photo: 'image_url', picture: 'image_url',
}
const key = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

/** RFC 4180 CSV: quoted fields, "" escapes, commas/newlines inside quotes, CRLF, BOM. Also reads ; or tab files. */
export function parseCsv(text: string): string[][] {
  text = text.replace(/^\uFEFF/, '')
  const first = text.split(/\r?\n/, 1)[0] ?? ''
  const count = (c: string) => first.split(c).length
  const sep = count(',') >= count(';') && count(',') >= count('\t') ? ',' : count(';') >= count('\t') ? ';' : '\t'
  const rows: string[][] = []
  let row: string[] = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++ } else q = false }
      else cell += ch
    } else if (ch === '"' && cell === '') q = true
    else if (ch === sep) { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

const money = (s: string) => { const n = Number(s.replace(/rs\.?|pkr|,|\s/gi, '')); return Number.isFinite(n) ? Math.round(n) : NaN }
const yes = (s: string, dflt: boolean) => { const v = s.trim().toLowerCase(); return v === '' ? dflt : ['yes', 'y', 'true', '1', 'haan', 'ha'].includes(v) }
const isBool = (s: string) => ['', 'yes', 'y', 'true', '1', 'haan', 'ha', 'no', 'n', 'false', '0', 'nahi'].includes(s.trim().toLowerCase())

/** "11:00 AM", "11am", "11.30 pm", "23:00", "9" → "HH:MM"; '' stays ''; anything else → null */
export function parseTime(s: string): string | null {
  const v = s.trim().toLowerCase().replace(/\s+/g, '')
  if (!v) return ''
  const m = /^(\d{1,2})(?:[:.](\d{2}))?(am|pm|a|p)?$/.exec(v)
  if (!m) return null
  let h = Number(m[1]); const min = Number(m[2] ?? 0), ap = m[3]
  if (min > 59) return null
  if (ap) { if (h < 1 || h > 12) return null; h = (h % 12) + (ap.startsWith('p') ? 12 : 0) }
  else if (h > 23) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** "Small:550|Large:850" → list; returns an error text for the first bad part */
function parseList(s: string, what: 'size' | 'add-on'): { items: { name: string; price: number; max_qty: number }[]; error?: string } {
  const items: { name: string; price: number; max_qty: number }[] = []
  for (const part of s.split('|').map((p) => p.trim()).filter(Boolean)) {
    const bits = part.split(':').map((b) => b.trim())
    const name = bits[0], price = money(bits[1] ?? ''), max = bits[2] ? Number(bits[2]) : 1
    if (!name || bits.length < 2 || bits.length > (what === 'size' ? 2 : 3)) return { items, error: `${what} “${part}” should look like ${what === 'size' ? 'Large:850' : 'Cheese:100 or Cheese:100:3'}` }
    if (name.length > 40) return { items, error: `${what} name “${name}” is longer than 40 letters` }
    if (!Number.isFinite(price) || price < 0 || price > MAX_PRICE) return { items, error: `${what} “${name}” has a wrong price “${bits[1]}”` }
    if (!Number.isInteger(max) || max < 1 || max > 20) return { items, error: `add-on “${name}” max quantity must be 1–20` }
    if (items.some((x) => x.name.toLowerCase() === name.toLowerCase())) return { items, error: `${what} “${name}” is listed twice` }
    items.push({ name, price, max_qty: max })
  }
  return { items }
}

/** Turn parsed CSV rows into checked dishes. Every problem is reported with its spreadsheet line number. */
export function readMenu(table: string[][], groups: Group[], types: DishType[]): { rows: Row[]; fatal?: string; unknownColumns: string[] } {
  if (table.length < 2) return { rows: [], fatal: 'The file is empty — it needs a header row and at least one dish.', unknownColumns: [] }
  const header = table[0].map((h) => ALIASES[key(h)] ?? null)
  const unknownColumns = table[0].filter((_, i) => !header[i] && table[0][i].trim()).map((h) => h.trim())
  const missing = (['category', 'name', 'price', 'food_group', 'dish_types'] as Col[]).filter((c) => !header.includes(c))
  if (missing.length) return { rows: [], fatal: `Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. Download the sample to see the right headers.`, unknownColumns }
  if (table.length - 1 > MAX_ROWS) return { rows: [], fatal: `That is ${table.length - 1} dishes — import at most ${MAX_ROWS} at a time.`, unknownColumns }

  const groupOf = (s: string) => { const v = key(s); return groups.find((g) => g.id === v || key(g.name_en) === v)?.id ?? null }
  const typeOf = (s: string, group: string) => {
    const v = key(s)
    return types.find((t) => t.group_id === group && (key(t.slug ?? '') === v || key(t.name_en) === v))
      ?? types.find((t) => key(t.slug ?? '') === v || key(t.name_en) === v)
  }
  const seen = new Map<string, number>()

  const rows = table.slice(1).map((cells, i): Row => {
    const line = i + 2 // spreadsheet line (header is line 1)
    const get = (c: Col) => { const at = header.indexOf(c); return at < 0 ? '' : (cells[at] ?? '').trim() }
    const errors: string[] = [], warnings: string[] = []
    const category = get('category'), name = get('name')
    if (!category) errors.push('category is empty')
    else if (category.length > 40) errors.push('category is longer than 40 letters')
    if (name.length < 2) errors.push('name is empty or too short')
    else if (name.length > 60) errors.push('name is longer than 60 letters')
    const price = money(get('price'))
    if (!get('price') || !Number.isFinite(price) || price < 0 || price > MAX_PRICE) errors.push(`price “${get('price')}” must be a number from 0 to ${MAX_PRICE}`)

    const group = groupOf(get('food_group'))
    if (!group) errors.push(`food_group “${get('food_group')}” must be fast_food, desi or dessert`)
    const typeIds: string[] = []
    const typeNames = get('dish_types').split(/[|,;/]/).map((t) => t.trim()).filter(Boolean)
    if (!typeNames.length) errors.push('dish_types is empty — add at least one, like burger or biryani')
    for (const t of typeNames) {
      const hit = group ? typeOf(t, group) : null
      if (!group) continue
      if (!hit) errors.push(`unknown dish type “${t}”`)
      else if (hit.group_id !== group) errors.push(`dish type “${t}” belongs to ${groups.find((g) => g.id === hit.group_id)?.name_en ?? hit.group_id}, not ${groups.find((g) => g.id === group)?.name_en}`)
      else if (!typeIds.includes(hit.id)) typeIds.push(hit.id)
    }

    const sizes = parseList(get('sizes'), 'size'); if (sizes.error) errors.push(sizes.error)
    const addons = parseList(get('addons'), 'add-on'); if (addons.error) errors.push(addons.error)
    const from = parseTime(get('available_from')), to = parseTime(get('available_to'))
    if (from === null) errors.push(`available_from “${get('available_from')}” is not a time like 11:00 AM`)
    if (to === null) errors.push(`available_to “${get('available_to')}” is not a time like 11:30 PM`)
    if (from !== null && to !== null && (from === '') !== (to === '')) warnings.push('only one of available_from / available_to is set')
    for (const c of ['popular', 'in_stock'] as Col[]) if (!isBool(get(c))) errors.push(`${c} “${get(c)}” must be yes or no`)
    const description = get('description')
    if (description.length > 300) errors.push(`description is ${description.length} letters — keep it under 300`)
    const image = get('image_url')
    if (image && !/^https:\/\/\S+$/i.test(image)) errors.push('image_url must be a full https:// link')
    if (get('name_ur').length > 60) errors.push('name_ur is longer than 60 letters')

    const dupKey = `${category.toLowerCase()}|${name.toLowerCase()}`
    if (category && name && seen.has(dupKey)) errors.push(`same dish as line ${seen.get(dupKey)}`)
    else seen.set(dupKey, line)

    if (errors.length) return { line, dish: null, errors, warnings }
    return {
      line, errors, warnings,
      dish: {
        category, name, name_ur: get('name_ur'), description, image_url: image, base_price: price,
        dish_group_id: group!, dish_type_ids: typeIds,
        variants: sizes.items.map((s, j) => ({ name: s.name, price: s.price, is_default: j === 0 })),
        addons: addons.items, available_from: from ?? '', available_to: to ?? '',
        is_popular: yes(get('popular'), false), in_stock: yes(get('in_stock'), true),
      },
    }
  })
  return { rows, unknownColumns }
}

const cell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

/** The downloadable example file — real dish types, so it imports cleanly as-is. */
export function sampleCsv(): string {
  const rows = [
    [...COLUMNS],
    ['Burgers', 'Zinger Burger', '650', 'fast_food', 'zinger|burger', 'Crispy chicken fillet, mayo and lettuce', 'Regular:650|Large:850', 'Extra cheese:100|Garlic dip:50:3', '', '', 'yes', 'yes', 'زنگر برگر', ''],
    ['Burgers', 'Beef Smash Burger', '900', 'fast_food', 'beef-burger|burger', 'Double smashed beef patty with cheese', '', 'Extra patty:300|Jalapenos:60', '', '', 'no', 'yes', '', ''],
    ['Pizza', 'Chicken Tikka Pizza', '1200', 'fast_food', 'pizza', 'Tikka chunks, onion, capsicum', 'Small:700|Medium:1200|Large:1700', 'Extra cheese:200|Stuffed crust:250', '11:00 AM', '11:30 PM', 'yes', 'yes', '', ''],
    ['Desi', 'Chicken Karahi', '1600', 'desi', 'karahi', 'Half kg, cooked in desi ghee', 'Half kg:1600|Full kg:3000', 'Naan:40:10|Raita:80', '', '', 'yes', 'yes', 'چکن کڑاہی', ''],
    ['Desi', 'Chicken Biryani', '450', 'desi', 'biryani', 'Single plate with raita and salad', 'Single:450|Double:800', '', '12:00 PM', '4:00 PM', 'no', 'yes', '', ''],
    ['Desserts', 'Chocolate Shake', '450', 'dessert', 'shakes', '', '', 'Ice cream scoop:120', '', '', 'no', 'yes', '', ''],
  ]
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
