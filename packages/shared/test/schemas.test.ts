import { describe, expect, it } from 'vitest'
import { menuItemSchema, normalizePhone, placeOrderSchema } from '../src'

describe('validation', () => {
  it('normalizes Pakistani mobile numbers', () => {
    expect(normalizePhone('0300 1234567')).toBe('+923001234567')
    expect(normalizePhone('+92 300-1234567')).toBe('+923001234567')
    expect(normalizePhone('3001234567')).toBe('+923001234567')
    expect(normalizePhone('042 1234567')).toBeNull()
    expect(normalizePhone('12345')).toBeNull()
  })
  it('menu items must be tagged for Food Finder', () => {
    const base = { name: 'Zinger', category_id: crypto.randomUUID(), base_price: 480, dish_group_id: 'fast_food' as const, dish_type_ids: [crypto.randomUUID()] }
    expect(menuItemSchema.safeParse(base).success).toBe(true)
    expect(menuItemSchema.safeParse({ ...base, dish_type_ids: [] }).success).toBe(false)
    expect(menuItemSchema.safeParse({ ...base, dish_group_id: undefined }).success).toBe(false)
  })
  it('orders are cash on delivery only', () => {
    const o = { restaurant_id: crypto.randomUUID(), address_id: crypto.randomUUID(), lines: [{ item_id: crypto.randomUUID(), variant_id: null, qty: 1 }], payment_method: 'cod', idempotency_key: crypto.randomUUID() }
    expect(placeOrderSchema.safeParse(o).success).toBe(true)
    expect(placeOrderSchema.safeParse({ ...o, payment_method: 'jazzcash' }).success).toBe(false)
  })
})
