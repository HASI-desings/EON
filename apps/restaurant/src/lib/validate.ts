/** Plain-language checks for restaurant details, run before anything is sent to the server. */
/** A Pakistani number people can actually dial: mobile 03XX XXXXXXX or landline with area code. */
export const phoneOk = (v?: string | null) => /^(92|0)?(3\d{9}|[1-9]\d{8,9})$/.test(String(v ?? '').replace(/\D/g, ''))
/** Phone boxes accept digits only, at most 11 (03XXXXXXXXX). */
export const phoneInput = (v: string) => v.replace(/\D/g, '').slice(0, 11)
/** Keeps a typed number inside sane limits; '' stays '' so the box can be cleared while typing. */
export const clampNum = (v: string, min: number, max: number, int = true) => {
  if (v === '') return ''
  let n = Number(v); if (!Number.isFinite(n)) return ''
  if (int) n = Math.round(n)
  return String(Math.min(max, Math.max(min, n)))
}
export type RestaurantFields = { name?: string; phone?: string | null; min_order?: number | string; prep_time_min?: number | string; delivery_radius_m?: number | string; lat?: number; lng?: number }

const num = (v: unknown) => (v === '' || v == null ? NaN : Number(v))

export function checkRestaurant(f: RestaurantFields): string | null {
  if (f.name !== undefined && String(f.name).trim().length < 2) return 'Enter your restaurant’s name.'
  if (f.phone) { const d = String(f.phone).replace(/\D/g, ''); if (!/^(92|0)?(3\d{9}|\d{9,10})$/.test(d)) return 'Enter a phone number customers can call, like 0300 1234567.' }
  if (f.delivery_radius_m !== undefined) {
    const km = num(f.delivery_radius_m) / 1000
    if (!Number.isFinite(km)) return 'Enter how far you deliver, in kilometres (for example 5).'
    if (km < 0.5) return 'Delivery distance is too small. Enter at least 0.5 km.'
    if (km > 30) return `You entered ${km.toLocaleString()} km — that’s too far for food to arrive hot. Enter 30 km or less (most kitchens use 3–8 km).`
  }
  if (f.prep_time_min !== undefined) {
    const m = num(f.prep_time_min)
    if (!Number.isFinite(m)) return 'Enter how many minutes an order usually takes to prepare.'
    if (m < 5) return 'Preparation time must be at least 5 minutes.'
    if (m > 120) return 'Preparation time can be at most 120 minutes (2 hours).'
  }
  if (f.min_order !== undefined) {
    const v = num(f.min_order)
    if (!Number.isFinite(v) || v < 0) return 'Minimum order must be 0 or more rupees.'
    if (v > 50000) return 'Minimum order looks too high. Enter Rs 50,000 or less.'
  }
  if (f.lat !== undefined && f.lng !== undefined) {
    if (!Number.isFinite(f.lat) || !Number.isFinite(f.lng)) return 'Pick your location on the map.'
    if (f.lat < 23.5 || f.lat > 37.2 || f.lng < 60.8 || f.lng > 77.9) return 'That location is outside Pakistan. Pick your restaurant on the map.'
  }
  return null
}

/** Turns a database rule name (check constraint) into words. */
export const CONSTRAINT_WORDS: Record<string, string> = {
  delivery_radius_m: 'Delivery distance must be between 0.5 km and 30 km.',
  prep_time_min: 'Preparation time must be between 5 and 120 minutes.',
  min_order: 'Minimum order must be 0 or more rupees.',
  price_level: 'Price level must be 1, 2 or 3.',
  slug: 'That web name can only use small letters, numbers and dashes.',
  per_delivery_rate: 'Per-delivery pay can’t be negative.',
  salary_monthly: 'Monthly salary must be between Rs 0 and Rs 10,00,000.',
  base_price: 'Price can’t be negative.',
  price: 'Price can’t be negative.',
}
