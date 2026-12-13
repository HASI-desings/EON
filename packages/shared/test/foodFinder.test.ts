import { describe, expect, it } from 'vitest'
import { availableDishTypes, findRestaurants, suggestClosest, type DishType, type FinderItem, type FinderRestaurant } from '../src'

const t = (id: string, group_id: DishType['group_id'], sort: number): DishType => ({ id, group_id, slug: id, name_en: id, name_ur: id, icon: '', sort })
const types = [t('burger', 'fast_food', 0), t('pizza', 'fast_food', 1), t('shawarma', 'fast_food', 2), t('karahi', 'desi', 0), t('kheer', 'dessert', 0)]
const r = (id: string, rating_avg: number, rating_count: number, eta_min: number, extra: Partial<FinderRestaurant> = {}): FinderRestaurant =>
  ({ id, name: id, rating_avg, rating_count, eta_min, distance_km: 1, delivery_fee: 60, accepting: true, delivers: true, ...extra })
const i = (id: string, restaurant_id: string, dish_type_ids: string[], price = 300, extra: Partial<FinderItem> = {}): FinderItem =>
  ({ id, name: id, price, image_url: null, restaurant_id, in_stock: true, available_now: true, dish_type_ids, ...extra })

const restaurants = [r('A', 4.8, 200, 30), r('B', 4.8, 200, 20), r('C', 3.0, 5, 10), r('Closed', 5, 500, 5, { accepting: false }), r('Far', 5, 500, 5, { delivers: false })]
const items = [
  i('a1', 'A', ['burger']), i('a2', 'A', ['shawarma']),
  i('b1', 'B', ['burger'], 500), i('b2', 'B', ['shawarma'], 200),
  i('c1', 'C', ['burger', 'shawarma']),
  i('x1', 'Closed', ['pizza']), i('x2', 'Far', ['pizza']),
  i('oos', 'A', ['karahi'], 900, { in_stock: false }),
  i('late', 'B', ['kheer'], 150, { available_now: false }),
]

describe('availableDishTypes', () => {
  it('only shows types that exist right now', () => {
    expect(availableDishTypes('fast_food', types, items, restaurants).map((x) => x.id)).toEqual(['burger', 'shawarma'])
  })
  it('out-of-stock and unavailable-now items disappear', () => {
    expect(availableDishTypes('desi', types, items, restaurants)).toEqual([])
    expect(availableDishTypes('dessert', types, items, restaurants)).toEqual([])
  })
  it('counts restaurants and items', () => {
    const burger = availableDishTypes('fast_food', types, items, restaurants)[0]
    expect(burger.restaurantCount).toBe(3)
    expect(burger.itemCount).toBe(3)
  })
})

describe('findRestaurants', () => {
  it('ranks by matches, then rating, then ETA', () => {
    const res = findRestaurants(['burger', 'shawarma'], items, restaurants)
    // A, B and C all match 2 types; A and B tie on rating → B is faster; C has the weakest rating
    expect(res.map((x) => x.restaurant.id)).toEqual(['B', 'A', 'C'])
    expect(res[0].matchCount).toBe(2)
  })
  it('more matched types beats a better rating', () => {
    const extra = [...items, i('c2', 'C', ['pizza'])]
    expect(findRestaurants(['burger', 'shawarma', 'pizza'], extra, restaurants)[0].restaurant.id).toBe('C')
  })
  it('items inside a result are cheapest first', () => {
    expect(findRestaurants(['burger', 'shawarma'], items, restaurants)[0].items.map((x) => x.id)).toEqual(['b2', 'b1'])
  })
  it('never returns closed or non-delivering restaurants', () => {
    expect(findRestaurants(['pizza'], items, restaurants)).toEqual([])
  })
  it('empty selection returns nothing', () => expect(findRestaurants([], items, restaurants)).toEqual([]))
})

describe('suggestClosest', () => {
  const available = { fast_food: availableDishTypes('fast_food', types, items, restaurants), desi: [], dessert: [] }
  it('suggests from the same group first', () => expect(suggestClosest('fast_food', available, ['burger']).map((x) => x.id)).toEqual(['shawarma']))
  it('falls back to other groups', () => expect(suggestClosest('desi', available).length).toBeGreaterThan(0))
})
