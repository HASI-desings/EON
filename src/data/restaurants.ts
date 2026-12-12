export interface Restaurant {
  id: string; name: string; area: string; cuisine: string
  rating: number; reviews: number; eta: string; fee: number; hue: number
}
export interface Mart { id: string; name: string; area: string; tag: string; eta: string; hue: number }
export interface Worker { id: string; name: string; skill: string; rating: number; jobs: number; distance: string; price: number }

export const OUR_RESTAURANT_ID = 'shahi'

export const RESTAURANTS: Restaurant[] = [
  { id: 'shahi', name: 'Shahi Karahi House', area: 'Circular Road', cuisine: 'Karahi · BBQ · Handi', rating: 4.8, reviews: 1240, eta: '25–30 min', fee: 70, hue: 24 },
  { id: 'tandoor', name: 'Tandoor Junction', area: 'Railway Road', cuisine: 'Tandoor · Naan', rating: 4.5, reviews: 610, eta: '20–25 min', fee: 60, hue: 8 },
  { id: 'biryani', name: 'Lal Qila Biryani', area: 'Sadar Bazaar', cuisine: 'Biryani · Pulao', rating: 4.6, reviews: 880, eta: '30–35 min', fee: 70, hue: 350 },
  { id: 'chaiwala', name: 'Chai Khana 92', area: 'Kachehri Chowk', cuisine: 'Chai · Paratha', rating: 4.4, reviews: 430, eta: '15–20 min', fee: 50, hue: 38 },
  { id: 'burger', name: 'Smash Bros. Narowal', area: 'Model Town', cuisine: 'Burgers · Fries', rating: 4.3, reviews: 390, eta: '25–30 min', fee: 80, hue: 12 },
  { id: 'pizza', name: 'Crust & Co.', area: 'Civil Lines', cuisine: 'Pizza · Pasta', rating: 4.2, reviews: 270, eta: '35–40 min', fee: 90, hue: 0 },
  { id: 'sajji', name: 'Balochi Sajji Point', area: 'Zafarwal Road', cuisine: 'Sajji · Rosh', rating: 4.7, reviews: 520, eta: '35–45 min', fee: 90, hue: 30 },
  { id: 'sweets', name: 'Mithaas Sweets', area: 'Shakargarh Road', cuisine: 'Mithai · Bakery', rating: 4.6, reviews: 700, eta: '20–30 min', fee: 60, hue: 330 },
]

export const MARTS: Mart[] = [
  { id: 'm1', name: 'Al-Madina Super Store', area: 'Railway Road', tag: 'Groceries · Daily needs', eta: '20 min', hue: 150 },
  { id: 'm2', name: 'Narowal Fresh Mart', area: 'Model Town', tag: 'Fruit · Sabzi · Dairy', eta: '25 min', hue: 110 },
  { id: 'm3', name: 'Shifa Pharmacy', area: 'Civil Lines', tag: 'Medicines · Baby care', eta: '15 min', hue: 190 },
  { id: 'm4', name: 'Bismillah Kiryana', area: 'Sadar Bazaar', tag: 'Atta · Daal · Ghee', eta: '30 min', hue: 45 },
  { id: 'm5', name: 'City Bakers & Mart', area: 'Circular Road', tag: 'Bread · Eggs · Snacks', eta: '20 min', hue: 25 },
]

export const WORKERS: Worker[] = [
  { id: 'w1', name: 'Rana Shahid', skill: 'Plumber', rating: 4.9, jobs: 312, distance: '1.2 km', price: 1100 },
  { id: 'w2', name: 'Muhammad Akram', skill: 'Plumber', rating: 4.7, jobs: 188, distance: '2.4 km', price: 950 },
  { id: 'w3', name: 'Imran Masih', skill: 'Plumber', rating: 4.8, jobs: 241, distance: '0.8 km', price: 1300 },
  { id: 'w4', name: 'Tariq Electric Works', skill: 'Electrician', rating: 4.6, jobs: 205, distance: '1.9 km', price: 900 },
  { id: 'w5', name: 'Ustad Nazir', skill: 'Carpenter', rating: 4.8, jobs: 167, distance: '3.1 km', price: 1500 },
  { id: 'w6', name: 'Asif AC Services', skill: 'AC Technician', rating: 4.5, jobs: 98, distance: '2.7 km', price: 1800 },
]
