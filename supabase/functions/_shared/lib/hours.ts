// GENERATED from packages/shared/src/hours.ts — do not edit (pnpm sync:functions)
/**
 * Opening hours in Asia/Karachi (UTC+5, no DST).
 * hours = { "0": [["12:00","23:30"]], ..., "6": [["18:00","02:00"]] }  (0 = Sunday)
 * A range whose close is earlier than its open runs past midnight.
 */
export type Hours = Record<string, [string, string][]>
const PKT_OFFSET_MS = 5 * 3600_000

export function karachiParts(d: Date) {
  const k = new Date(d.getTime() + PKT_OFFSET_MS)
  return { dow: k.getUTCDay(), minutes: k.getUTCHours() * 60 + k.getUTCMinutes(), date: k.toISOString().slice(0, 10) }
}
const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }

export function isOpenAt(hours: Hours, holidays: string[], at: Date): boolean {
  const { dow, minutes, date } = karachiParts(at)
  if (holidays.includes(date)) return false
  for (const [o, c] of hours[String(dow)] ?? []) {
    const open = toMin(o), close = toMin(c)
    if (close > open ? minutes >= open && minutes < close : minutes >= open) return true
  }
  const prev = String((dow + 6) % 7)
  const prevDate = karachiParts(new Date(at.getTime() - 86400_000)).date
  if (!holidays.includes(prevDate)) {
    for (const [o, c] of hours[prev] ?? []) {
      const open = toMin(o), close = toMin(c)
      if (close <= open && minutes < close) return true
    }
  }
  return false
}

/** Delivery slots (every `stepMin`) when the restaurant is open, starting `leadMin` from now. */
export function scheduleSlots(hours: Hours, holidays: string[], now: Date, opts: { days?: number; stepMin?: number; leadMin?: number; max?: number } = {}): Date[] {
  const { days = 2, stepMin = 30, leadMin = 45, max = 48 } = opts
  const out: Date[] = []
  const start = new Date(Math.ceil((now.getTime() + leadMin * 60_000) / (stepMin * 60_000)) * stepMin * 60_000)
  for (let t = start.getTime(); t < now.getTime() + days * 86400_000 && out.length < max; t += stepMin * 60_000) {
    if (isOpenAt(hours, holidays, new Date(t))) out.push(new Date(t))
  }
  return out
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const ALL_DAY: Hours = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [String(d), [['00:00', '00:00']]])) as Hours
