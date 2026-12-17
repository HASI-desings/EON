// GENERATED from packages/shared/src/pricing.ts — do not edit (pnpm sync:functions)
/**
 * Pricing — pure functions. The client uses them to show the bill; the place-order
 * edge function runs the SAME file (copied by scripts/sync-functions-shared.mjs) against
 * fresh database prices, so the server total is authoritative.
 */
export interface FeeSettings {
  platform_fee: number
  delivery_base_fee: number
  delivery_included_km: number
  delivery_per_km: number
  delivery_max_fee: number
  global_min_order: number
}
export interface Promo { kind: 'percent' | 'flat'; value: number; max_discount: number | null; min_order: number }
export interface PriceLine { unitPrice: number; addons: { price: number; qty: number }[]; qty: number }

export const lineUnit = (l: PriceLine) => l.unitPrice + l.addons.reduce((a, x) => a + x.price * x.qty, 0)
export const lineTotal = (l: PriceLine) => lineUnit(l) * l.qty

export function deliveryFee(km: number, f: FeeSettings): number {
  const extra = Math.max(0, Math.ceil(Math.max(0, km) - f.delivery_included_km))
  return Math.min(f.delivery_max_fee, f.delivery_base_fee + extra * f.delivery_per_km)
}

export function promoDiscount(subtotal: number, p: Promo | null | undefined): number {
  if (!p || subtotal < p.min_order) return 0
  const raw = p.kind === 'percent' ? Math.floor((subtotal * p.value) / 100) : p.value
  const capped = p.max_discount != null ? Math.min(raw, p.max_discount) : raw
  return Math.max(0, Math.min(capped, subtotal))
}

export interface PriceInput {
  lines: PriceLine[]
  fees: FeeSettings
  distanceKm: number
  restaurantMinOrder: number
  /** The restaurant delivers for free: delivery fee is Rs 0. */
  freeDelivery?: boolean
  promo?: Promo | null
  creditAvailable?: number
  useCredit?: boolean
}
export interface PriceResult {
  subtotal: number
  deliveryFee: number
  platformFee: number
  discount: number
  creditUsed: number
  total: number
  minOrder: number
  meetsMinimum: boolean
}

export function priceOrder(i: PriceInput): PriceResult {
  for (const l of i.lines) {
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > 50) throw new Error('Invalid quantity')
    if (l.unitPrice < 0 || l.addons.some((a) => a.price < 0 || a.qty < 0)) throw new Error('Invalid price')
  }
  const subtotal = i.lines.reduce((a, l) => a + lineTotal(l), 0)
  const dFee = i.freeDelivery ? 0 : deliveryFee(i.distanceKm, i.fees)
  const platformFee = subtotal > 0 ? i.fees.platform_fee : 0
  const discount = promoDiscount(subtotal, i.promo)
  const beforeCredit = subtotal + dFee + platformFee - discount
  const creditUsed = i.useCredit ? Math.max(0, Math.min(i.creditAvailable ?? 0, beforeCredit)) : 0
  const minOrder = Math.max(i.restaurantMinOrder, i.fees.global_min_order)
  return { subtotal, deliveryFee: dFee, platformFee, discount, creditUsed, total: beforeCredit - creditUsed, minOrder, meetsMinimum: subtotal >= minOrder }
}

/** `Rs 1,850` */
export const formatRs = (n: number) => `Rs ${Math.round(n).toLocaleString('en-US')}`
