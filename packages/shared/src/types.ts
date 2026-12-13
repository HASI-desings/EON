import type { Database } from './database.types';

export type { Database, Json } from './database.types';
type T = Database['public']['Tables'];
type E = Database['public']['Enums'];

/** Row type for any public table: `Row<'orders'>`. */
export type Row<K extends keyof T> = T[K]['Row'];

export type Profile = Row<'profiles'>;
export type Restaurant = Row<'restaurants'>;
export type MenuItem = Row<'menu_items'>;
export type MenuCategory = Row<'menu_categories'>;
export type ItemVariant = Row<'item_variants'>;
export type ItemAddon = Row<'item_addons'>;
export type DishTypeRow = Row<'dish_types'>;
export type Order = Row<'orders'>;
export type OrderItem = Row<'order_items'>;
export type OrderEvent = Row<'order_events'>;
export type Rider = Row<'riders'>;
export type Address = Row<'addresses'>;
export type Review = Row<'reviews'>;
export type InboxNotification = Row<'notifications'>;
export type OrderMessage = Row<'order_messages'>;
export type Area = Row<'areas'>;
export type Banner = Row<'banners'>;
export type Complaint = Row<'complaints'>;

export type OrderStatusDb = E['order_status'];
export type PlanType = E['plan_type'];
export type StaffRole = E['staff_role'];
export type UserRole = E['user_role'];
export type RiderPayType = E['rider_pay_type'];
