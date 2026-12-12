export type Plan = 'free' | 'paid'
export type OrderStatus = 'new' | 'preparing' | 'ready' | 'out' | 'delivered' | 'rejected'
export type RiderStage = 'none' | 'requested' | 'accepted' | 'pickedup' | 'arrived' | 'delivered'
export type Payment = 'cod' | 'jazzcash' | 'easypaisa'
export type CustomerScreen = 'home' | 'link' | 'restaurant' | 'checkout' | 'tracking' | 'rating'
export type RiderStatus = 'online' | 'offline' | 'delivery'

export interface OrderItem { id: string; name: string; qty: number; price: number }
export interface Drive { startedAt: number | null; frozen: number; duration: number }

export interface Order {
  id: string
  customer: string
  area: string
  phone: string
  items: OrderItem[]
  payment: Payment
  subtotal: number
  deliveryFee: number
  total: number
  status: OrderStatus
  riderId: string | null
  riderStage: RiderStage
  createdAt: number
  rating: number | null
  tags: string[]
  source: 'link' | 'marketplace'
  drive: Drive
}
