/**
 * 12-hour clock picker: hour · minute · AM/PM.
 * Replaces <input type="time">, whose hour field cycles 9 → 10 → 11 → 12 → 1 while typing or scrolling and
 * re-renders mid-edit. Three plain dropdowns can't loop and always hold a complete value.
 * Value is "HH:MM" (24 h), the format the database and the order checks use. '' = not set (optional only).
 */
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5)
const pad = (n: number) => String(n).padStart(2, '0')

export function parseTime(v: string | null | undefined) {
  const m = /^(\d{1,2}):(\d{2})/.exec(v ?? '')
  if (!m) return null
  const h24 = Math.min(23, Number(m[1])), min = Math.min(59, Number(m[2]))
  return { h12: h24 % 12 === 0 ? 12 : h24 % 12, min, pm: h24 >= 12 }
}
const build = (h12: number, min: number, pm: boolean) => `${pad((h12 % 12) + (pm ? 12 : 0))}:${pad(min)}`

/** "21:30" → "9:30 PM" */
export const formatTime = (v: string) => { const t = parseTime(v); return t ? `${t.h12}:${pad(t.min)} ${t.pm ? 'PM' : 'AM'}` : '' }

export function TimePicker({ value, onChange, label, optional, disabled }: {
  value: string | null | undefined; onChange: (v: string) => void; label: string; optional?: boolean; disabled?: boolean
}) {
  const t = parseTime(value)
  // a minute that isn't on the 5-minute grid (older data) stays selectable instead of silently changing
  const minutes = t && !MINUTES.includes(t.min) ? [...MINUTES, t.min].sort((a, b) => a - b) : MINUTES
  const set = (p: Partial<{ h12: number; min: number; pm: boolean }>) => {
    const base = t ?? { h12: 12, min: 0, pm: true }
    const n = { ...base, ...p }
    onChange(build(n.h12, n.min, n.pm))
  }
  return (
    <div className="tp" role="group" aria-label={label}>
      <select className="input tp-h" aria-label={`${label} hour`} disabled={disabled} value={t ? t.h12 : ''}
        onChange={(e) => (e.target.value === '' ? onChange('') : set({ h12: Number(e.target.value) }))}>
        {(optional || !t) && <option value="">{optional ? 'Any' : '--'}</option>}
        {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
      </select>
      <span className="tp-colon" aria-hidden>:</span>
      <select className="input tp-m" aria-label={`${label} minutes`} disabled={disabled || !t} value={t ? t.min : ''} onChange={(e) => set({ min: Number(e.target.value) })}>
        {!t && <option value="">--</option>}
        {minutes.map((m) => <option key={m} value={m}>{pad(m)}</option>)}
      </select>
      <div className="seg tp-ap" aria-label={`${label} AM or PM`}>
        <button type="button" disabled={disabled || !t} className={t && !t.pm ? 'on' : ''} onClick={() => set({ pm: false })}>AM</button>
        <button type="button" disabled={disabled || !t} className={t?.pm ? 'on' : ''} onClick={() => set({ pm: true })}>PM</button>
      </div>
    </div>
  )
}
