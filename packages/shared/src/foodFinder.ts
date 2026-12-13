/**
 * Food Finder — a deterministic guided picker (no AI).
 * Inputs come from live data (the `food_finder_candidates` RPC): items that are in stock
 * and available now, at restaurants that are open, deliver to the address and accept orders.
 * These pure functions decide which dish types to show and how to rank results.
 */
import { bayesianRating } from './ranking'

export type DishGroupId = 'fast_food' | 'desi' | 'dessert'
export interface DishType { id: string; group_id: DishGroupId; slug: string; name_en: string; name_ur: string; icon: string; sort: number }
export interface FinderItem { id: string; name: string; name_ur?: string | null; price: number; image_url: string | null; restaurant_id: string; in_stock: boolean; available_now: boolean; dish_type_ids: string[] }
export interface FinderRestaurant { id: string; name: string; rating_avg: number; rating_count: number; eta_min: number; distance_km: number; delivery_fee: number; image_url?: string | null; accepting: boolean; delivers: boolean }
export interface AvailableDishType extends DishType { restaurantCount: number; itemCount: number }
export interface FinderResult { restaurant: FinderRestaurant; matchedTypeIds: string[]; matchCount: number; items: FinderItem[] }

const usable = (i: FinderItem, rs: Map<string, FinderRestaurant>) => {
  const r = rs.get(i.restaurant_id)
  return !!r && r.accepting && r.delivers && i.in_stock && i.available_now
}

/** Dish types of `group` that have ≥1 usable item right now. Zero-match types never appear. */
export function availableDishTypes(group: DishGroupId, types: DishType[], items: FinderItem[], restaurants: FinderRestaurant[]): AvailableDishType[] {
  const rs = new Map(restaurants.map((r) => [r.id, r]))
  const live = items.filter((i) => usable(i, rs))
  return types
    .filter((t) => t.group_id === group)
    .map((t) => {
      const its = live.filter((i) => i.dish_type_ids.includes(t.id))
      return { ...t, itemCount: its.length, restaurantCount: new Set(its.map((i) => i.restaurant_id)).size }
    })
    .filter((t) => t.itemCount > 0)
    .sort((a, b) => a.sort - b.sort)
}

/** Restaurants offering ≥1 chosen type, sorted by #types matched, then rating, then ETA. */
export function findRestaurants(selected: string[], items: FinderItem[], restaurants: FinderRestaurant[]): FinderResult[] {
  if (!selected.length) return []
  const rs = new Map(restaurants.map((r) => [r.id, r]))
  const by = new Map<string, FinderResult>()
  for (const i of items) {
    if (!usable(i, rs)) continue
    const hit = i.dish_type_ids.filter((d) => selected.includes(d))
    if (!hit.length) continue
    const r = rs.get(i.restaurant_id)!
    const cur = by.get(r.id) ?? { restaurant: r, matchedTypeIds: [], matchCount: 0, items: [] }
    cur.items.push(i)
    for (const h of hit) if (!cur.matchedTypeIds.includes(h)) cur.matchedTypeIds.push(h)
    cur.matchCount = cur.matchedTypeIds.length
    by.set(r.id, cur)
  }
  return [...by.values()]
    .map((x) => ({ ...x, items: [...x.items].sort((a, b) => a.price - b.price) }))
    .sort((a, b) =>
      b.matchCount - a.matchCount ||
      bayesianRating(b.restaurant.rating_avg, b.restaurant.rating_count) - bayesianRating(a.restaurant.rating_avg, a.restaurant.rating_count) ||
      a.restaurant.eta_min - b.restaurant.eta_min)
}

/** Kind empty state: closest available alternatives (same group first, most items first). */
export function suggestClosest(group: DishGroupId, available: Record<DishGroupId, AvailableDishType[]>, exclude: string[] = [], n = 3): AvailableDishType[] {
  const same = available[group].filter((t) => !exclude.includes(t.id)).sort((a, b) => b.itemCount - a.itemCount)
  if (same.length) return same.slice(0, n)
  return (Object.keys(available) as DishGroupId[])
    .flatMap((g) => available[g])
    .filter((t) => !exclude.includes(t.id))
    .sort((a, b) => b.itemCount - a.itemCount)
    .slice(0, n)
}
