export interface Area { id: string; name: string; x: number; y: number }

// Positions are in CityMap's 600×420 viewBox
export const AREAS: Area[] = [
  { id: 'circular', name: 'Circular Road', x: 150, y: 120 },
  { id: 'railway', name: 'Railway Road', x: 214, y: 210 },
  { id: 'model', name: 'Model Town', x: 470, y: 300 },
  { id: 'civil', name: 'Civil Lines', x: 352, y: 58 },
  { id: 'zafarwal', name: 'Zafarwal Road', x: 520, y: 84 },
  { id: 'shakargarh', name: 'Shakargarh Road', x: 92, y: 40 },
  { id: 'kachehri', name: 'Kachehri Chowk', x: 300, y: 205 },
  { id: 'sadar', name: 'Sadar Bazaar', x: 205, y: 292 },
]
export const AREA_NAMES = AREAS.map((a) => a.name)
