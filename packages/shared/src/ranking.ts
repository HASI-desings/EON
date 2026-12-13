/** Default feed ranking: rating weighted by review count (Bayesian), plus distance. */
export interface RankableRestaurant {
  id: string
  rating_avg: number
  rating_count: number
  distance_km: number
  eta_min: number
  is_featured: boolean
  has_deal: boolean
  ordered_before?: boolean
  is_open: boolean
}
export const bayesianRating = (avg: number, count: number, prior = 4.2, weight = 20) => (count * avg + weight * prior) / (count + weight)
export const rankScore = (r: RankableRestaurant) => bayesianRating(r.rating_avg, r.rating_count) - 0.08 * r.distance_km + (r.is_open ? 0 : -10)
export const byRank = <T extends RankableRestaurant>(a: T, b: T) => rankScore(b) - rankScore(a)

export function homeSections<T extends RankableRestaurant>(list: T[]) {
  const ranked = [...list].sort(byRank)
  return {
    featured: ranked.filter((r) => r.is_featured),
    topRated: [...list].filter((r) => r.rating_count >= 5).sort((a, b) => bayesianRating(b.rating_avg, b.rating_count) - bayesianRating(a.rating_avg, a.rating_count)).slice(0, 10),
    nearYou: [...list].sort((a, b) => a.distance_km - b.distance_km).slice(0, 10),
    fastDelivery: [...list].filter((r) => r.is_open).sort((a, b) => a.eta_min - b.eta_min).slice(0, 10),
    deals: ranked.filter((r) => r.has_deal),
    orderAgain: ranked.filter((r) => r.ordered_before),
    all: ranked,
  }
}
