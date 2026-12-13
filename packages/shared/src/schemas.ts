import { z } from 'zod'

/** Pakistani mobile → E.164 (+923XXXXXXXXX). Returns null if invalid. */
export function normalizePhone(input: string): string | null {
  const d = input.replace(/\D/g, '')
  const local = d.startsWith('92') ? d.slice(2) : d.startsWith('0') ? d.slice(1) : d
  return /^3\d{9}$/.test(local) ? `+92${local}` : null
}
export const phoneSchema = z.string().refine((v) => normalizePhone(v) !== null, 'Enter a valid mobile number like 0300 1234567')

export const addressSchema = z.object({
  label: z.enum(['home', 'work', 'other']),
  area_id: z.string().uuid().nullable(),
  line: z.string().min(3, 'Add house / street'),
  landmark: z.string().max(120).optional().default(''),
  lat: z.number().min(31).max(33.5),
  lng: z.number().min(73.5).max(76),
})
export type AddressInput = z.infer<typeof addressSchema>

export const riderFormSchema = z.object({
  full_name: z.string().min(2),
  phone: phoneSchema,
  bike_number: z.string().min(3).max(20),
  pay_type: z.enum(['salary', 'per_delivery']),
  per_delivery_rate: z.number().int().min(0).max(5000),
}).refine((r) => r.pay_type === 'salary' || r.per_delivery_rate > 0, { message: 'Set the amount per delivery', path: ['per_delivery_rate'] })
export type RiderForm = z.infer<typeof riderFormSchema>

export const menuItemSchema = z.object({
  id: z.string().uuid().optional(),
  category_id: z.string().uuid({ message: 'Pick a category' }),
  name: z.string().min(2),
  name_ur: z.string().optional().default(''),
  description: z.string().max(300).optional().default(''),
  base_price: z.number().int().min(0),
  image_url: z.string().nullable().optional(),
  is_popular: z.boolean().default(false),
  in_stock: z.boolean().default(true),
  available_from: z.string().nullable().optional(),
  available_to: z.string().nullable().optional(),
  dish_group_id: z.enum(['fast_food', 'desi', 'dessert'], { message: 'Food Finder group is required' }),
  dish_type_ids: z.array(z.string().uuid()).min(1, 'Pick at least one Food Finder dish type'),
  variants: z.array(z.object({ name: z.string().min(1), price: z.number().int().min(0), is_default: z.boolean().default(false) })).default([]),
  addons: z.array(z.object({ name: z.string().min(1), price: z.number().int().min(0), max_qty: z.number().int().min(1).max(10).default(1) })).default([]),
})
export type MenuItemInput = z.infer<typeof menuItemSchema>

export const cartLineSchema = z.object({
  item_id: z.string().uuid(),
  variant_id: z.string().uuid().nullable(),
  addons: z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(10) })).default([]),
  spice_level: z.enum(['mild', 'medium', 'hot']).nullable().default(null),
  instructions: z.string().max(200).default(''),
  qty: z.number().int().min(1).max(50),
})
export const placeOrderSchema = z.object({
  restaurant_id: z.string().uuid(),
  address_id: z.string().uuid(),
  lines: z.array(cartLineSchema).min(1),
  payment_method: z.literal('cod'),
  promo_code: z.string().max(30).nullable().default(null),
  use_credit: z.boolean().default(false),
  note_restaurant: z.string().max(300).default(''),
  note_rider: z.string().max(300).default(''),
  scheduled_for: z.string().datetime().nullable().default(null),
  idempotency_key: z.string().min(8).max(80),
})
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>

export const reviewSchema = z.object({
  order_id: z.string().uuid(),
  food_rating: z.number().int().min(1).max(5),
  rider_rating: z.number().int().min(1).max(5).nullable(),
  tags: z.array(z.string()).default([]),
  rider_tags: z.array(z.string()).default([]),
  comment: z.string().max(500).default(''),
  photo_url: z.string().nullable().default(null),
})

export const complaintSchema = z.object({
  order_id: z.string().uuid(),
  category: z.enum(['missing_item', 'wrong_item', 'late', 'quality', 'rider', 'payment', 'other']),
  description: z.string().min(5).max(1000),
})

export const restaurantSetupSchema = z.object({
  name: z.string().min(2),
  phone: phoneSchema,
  description: z.string().max(300).default(''),
  address_line: z.string().min(3),
  lat: z.number(),
  lng: z.number(),
  cuisines: z.array(z.string()).min(1),
  min_order: z.number().int().min(0),
  delivery_radius_m: z.number().int().min(500).max(30000),
  prep_time_min: z.number().int().min(5).max(120),
})
