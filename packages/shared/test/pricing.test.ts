import { describe, expect, it } from 'vitest'
import { deliveryFee, formatRs, priceOrder, promoDiscount, type FeeSettings } from '../src'

const fees: FeeSettings = { platform_fee: 15, delivery_base_fee: 60, delivery_included_km: 2, delivery_per_km: 15, delivery_max_fee: 200, global_min_order: 200 }

describe('delivery fee', () => {
  it('base fee inside included distance', () => { expect(deliveryFee(0, fees)).toBe(60); expect(deliveryFee(2, fees)).toBe(60) })
  it('charges each started km beyond included', () => { expect(deliveryFee(2.1, fees)).toBe(75); expect(deliveryFee(4, fees)).toBe(90) })
  it('is capped', () => expect(deliveryFee(50, fees)).toBe(200))
  it('negative distance is treated as zero', () => expect(deliveryFee(-3, fees)).toBe(60))
})

describe('promos', () => {
  it('flat requires min order', () => {
    expect(promoDiscount(499, { kind: 'flat', value: 50, max_discount: null, min_order: 500 })).toBe(0)
    expect(promoDiscount(500, { kind: 'flat', value: 50, max_discount: null, min_order: 500 })).toBe(50)
  })
  it('percent is floored and capped', () => {
    expect(promoDiscount(999, { kind: 'percent', value: 10, max_discount: 150, min_order: 0 })).toBe(99)
    expect(promoDiscount(5000, { kind: 'percent', value: 10, max_discount: 150, min_order: 0 })).toBe(150)
  })
  it('never exceeds subtotal', () => expect(promoDiscount(80, { kind: 'flat', value: 100, max_discount: null, min_order: 0 })).toBe(80))
})

describe('priceOrder', () => {
  const lines = [
    { unitPrice: 750, qty: 2, addons: [{ price: 80, qty: 1 }] }, // (750+80)*2 = 1660
    { unitPrice: 380, qty: 1, addons: [] },                       // 380
  ]
  it('totals add up', () => {
    const p = priceOrder({ lines, fees, distanceKm: 3.2, restaurantMinOrder: 300 })
    expect(p.subtotal).toBe(2040)
    expect(p.deliveryFee).toBe(90)
    expect(p.platformFee).toBe(15)
    expect(p.total).toBe(2145)
    expect(p.meetsMinimum).toBe(true)
  })
  it('credit is capped at the bill and only used when asked', () => {
    expect(priceOrder({ lines, fees, distanceKm: 1, restaurantMinOrder: 0, creditAvailable: 100 }).creditUsed).toBe(0)
    const p = priceOrder({ lines: [{ unitPrice: 100, qty: 1, addons: [] }], fees, distanceKm: 1, restaurantMinOrder: 0, creditAvailable: 9999, useCredit: true })
    expect(p.creditUsed).toBe(175)
    expect(p.total).toBe(0)
  })
  it('minimum is the higher of restaurant and global', () => {
    const p = priceOrder({ lines: [{ unitPrice: 150, qty: 1, addons: [] }], fees, distanceKm: 1, restaurantMinOrder: 100 })
    expect(p.minOrder).toBe(200)
    expect(p.meetsMinimum).toBe(false)
  })
  it('rejects tampered input', () => {
    expect(() => priceOrder({ lines: [{ unitPrice: 100, qty: 0, addons: [] }], fees, distanceKm: 1, restaurantMinOrder: 0 })).toThrow()
    expect(() => priceOrder({ lines: [{ unitPrice: 100, qty: 1.5, addons: [] }], fees, distanceKm: 1, restaurantMinOrder: 0 })).toThrow()
    expect(() => priceOrder({ lines: [{ unitPrice: -100, qty: 1, addons: [] }], fees, distanceKm: 1, restaurantMinOrder: 0 })).toThrow()
    expect(() => priceOrder({ lines: [{ unitPrice: 100, qty: 51, addons: [] }], fees, distanceKm: 1, restaurantMinOrder: 0 })).toThrow()
  })
  it('empty cart has no platform fee', () => expect(priceOrder({ lines: [], fees, distanceKm: 1, restaurantMinOrder: 0 }).platformFee).toBe(0))
  it('formats rupees', () => expect(formatRs(1850)).toBe('Rs 1,850'))
})

describe('free delivery', () => {
  it('charges no delivery fee but keeps the platform fee', () => {
    const lines = [{ unitPrice: 500, qty: 1, addons: [] }]
    const paid = priceOrder({ lines, fees: { ...fees, platform_fee: 20 }, distanceKm: 4, restaurantMinOrder: 0 })
    const free = priceOrder({ lines, fees: { ...fees, platform_fee: 20 }, distanceKm: 4, restaurantMinOrder: 0, freeDelivery: true })
    expect(paid.deliveryFee).toBeGreaterThan(0)
    expect(free.deliveryFee).toBe(0)
    expect(free.platformFee).toBe(20)
    expect(free.total).toBe(520)
  })
})
