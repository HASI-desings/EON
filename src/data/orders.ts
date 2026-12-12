import type { Order, OrderItem, Payment } from '../types'
import { MENU } from './menu'

const NAMES = ['Ayesha Khan', 'Fatima Noor', 'Hassan Javed', 'Sana Malik', 'Ali Hamza', 'Mehwish Iqbal', 'Umar Farooq', 'Zainab Ali', 'Kamran Shah', 'Hira Aslam', 'Saad Butt', 'Maryam Tariq', 'Waqas Cheema', 'Rabia Anwar', 'Noman Sadiq']
const AREAS = ['Railway Road', 'Model Town', 'Civil Lines', 'Zafarwal Road', 'Shakargarh Road', 'Kachehri Chowk', 'Sadar Bazaar', 'Circular Road']
const PAYMENTS: Payment[] = ['cod', 'jazzcash', 'cod', 'easypaisa', 'cod']
const BASKETS: [string, number][][] = [
  [['chicken-karahi-half', 1], ['naan', 3]],
  [['mutton-karahi', 1], ['roghni-naan', 4], ['soft-drink', 1]],
  [['seekh-kabab', 2], ['garlic-naan', 2]],
  [['chicken-handi', 1], ['naan', 4], ['lassi', 2]],
  [['chicken-tikka', 3], ['tandoori-roti', 4], ['mint-margarita', 1]],
  [['shinwari-karahi', 1], ['naan', 6]],
  [['malai-boti', 1], ['reshmi-kabab', 1], ['garlic-naan', 2]],
  [['daal-mash', 1], ['tandoori-roti', 4], ['kashmiri-chai', 2]],
]

const RIDER_IDS = ['r1', 'r2', 'r4', 'r1', 'r2']

function items(b: [string, number][]): OrderItem[] {
  return b.map(([id, qty]) => { const m = MENU.find((x) => x.id === id)!; return { id, name: m.name, qty, price: m.price } })
}

/** 15 past orders: 13 delivered today, 1 new and 1 preparing so the board feels alive on load. */
export function makePastOrders(now: number): Order[] {
  return NAMES.map((customer, i) => {
    const its = items(BASKETS[i % BASKETS.length])
    const subtotal = its.reduce((a, x) => a + x.price * x.qty, 0)
    const status = i === 0 ? 'new' : i === 1 ? 'preparing' : 'delivered'
    return {
      id: `EON-${2400 - i}`,
      customer,
      area: AREAS[i % AREAS.length],
      phone: `03${(i * 7 + 10) % 50} ${String(4000000 + i * 734917).slice(0, 7)}`,
      items: its,
      payment: PAYMENTS[i % PAYMENTS.length],
      subtotal,
      deliveryFee: 70,
      total: subtotal + 70,
      status,
      riderId: status === 'delivered' ? RIDER_IDS[i % RIDER_IDS.length] : null,
      riderStage: status === 'delivered' ? 'delivered' : 'none',
      createdAt: now - (i === 0 ? 90_000 : i === 1 ? 6 * 60_000 : i * 27 * 60_000),
      rating: status === 'delivered' ? (i % 4 === 0 ? 4 : 5) : null,
      tags: [],
      source: i % 3 === 0 ? 'link' : 'marketplace',
      drive: { startedAt: null, frozen: status === 'delivered' ? 1 : 0, duration: 22_000 },
    } satisfies Order
  })
}

/** Previous 6 days of gross sales (PKR); today's bar comes from live state. */
export const WEEK_BARS = [
  { day: 'Sat', value: 21400 }, { day: 'Sun', value: 28900 }, { day: 'Mon', value: 15200 },
  { day: 'Tue', value: 16800 }, { day: 'Wed', value: 19700 }, { day: 'Thu', value: 23100 },
]
