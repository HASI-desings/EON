export type Category = 'Karahi' | 'BBQ' | 'Handi' | 'Naan & Roti' | 'Drinks'
export interface MenuItem { id: string; cat: Category; name: string; desc: string; price: number; popular?: boolean }

export const CATEGORIES: Category[] = ['Karahi', 'BBQ', 'Handi', 'Naan & Roti', 'Drinks']

export const MENU: MenuItem[] = [
  { id: 'chicken-karahi-full', cat: 'Karahi', name: 'Chicken Karahi (Full)', desc: 'Desi ghee, tomato, green chilli, fresh ginger', price: 1850, popular: true },
  { id: 'chicken-karahi-half', cat: 'Karahi', name: 'Chicken Karahi (Half)', desc: 'Same karahi, half portion for 2', price: 1000 },
  { id: 'mutton-karahi', cat: 'Karahi', name: 'Mutton Karahi (Full)', desc: 'Tender mutton, slow-cooked in its own fat', price: 3200, popular: true },
  { id: 'shinwari-karahi', cat: 'Karahi', name: 'Shinwari Karahi', desc: 'Salt, pepper, tomato — Peshawari style', price: 2100 },
  { id: 'seekh-kabab', cat: 'BBQ', name: 'Seekh Kabab (4 pcs)', desc: 'Charcoal-grilled beef seekh', price: 650 },
  { id: 'chicken-tikka', cat: 'BBQ', name: 'Chicken Tikka (Leg)', desc: 'Overnight marinade, smoky char', price: 450, popular: true },
  { id: 'malai-boti', cat: 'BBQ', name: 'Malai Boti', desc: 'Cream & cheese marinated boneless', price: 750 },
  { id: 'reshmi-kabab', cat: 'BBQ', name: 'Reshmi Kabab', desc: 'Silky minced chicken skewers', price: 700 },
  { id: 'chicken-handi', cat: 'Handi', name: 'Chicken Handi', desc: 'Boneless in creamy masala', price: 1350 },
  { id: 'white-handi', cat: 'Handi', name: 'White Handi', desc: 'Yogurt, cream, black pepper', price: 1500 },
  { id: 'daal-mash', cat: 'Handi', name: 'Daal Mash Handi', desc: 'Butter tarka, fried onions', price: 550 },
  { id: 'palak-paneer', cat: 'Handi', name: 'Palak Paneer', desc: 'Fresh spinach, homemade paneer', price: 650 },
  { id: 'naan', cat: 'Naan & Roti', name: 'Naan', desc: 'Fresh from the tandoor', price: 30, popular: true },
  { id: 'roghni-naan', cat: 'Naan & Roti', name: 'Roghni Naan', desc: 'Sesame, brushed with butter', price: 70 },
  { id: 'garlic-naan', cat: 'Naan & Roti', name: 'Garlic Naan', desc: 'Garlic butter, coriander', price: 90 },
  { id: 'tandoori-roti', cat: 'Naan & Roti', name: 'Tandoori Roti', desc: 'Whole wheat', price: 20 },
  { id: 'mint-margarita', cat: 'Drinks', name: 'Mint Margarita', desc: 'Crushed mint, lemon, ice', price: 220 },
  { id: 'lassi', cat: 'Drinks', name: 'Meethi Lassi', desc: 'Thick, chilled, malai on top', price: 180 },
  { id: 'soft-drink', cat: 'Drinks', name: 'Soft Drink 1.5L', desc: 'Chilled', price: 220 },
  { id: 'kashmiri-chai', cat: 'Drinks', name: 'Kashmiri Chai', desc: 'Pink tea, pistachio', price: 150 },
]

export const menuById = (id: string) => MENU.find((m) => m.id === id)
