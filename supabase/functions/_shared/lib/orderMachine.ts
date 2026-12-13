// GENERATED from packages/shared/src/orderMachine.ts — do not edit (pnpm sync:functions)
/**
 * Order state machine — the single source of truth for which status changes are legal
 * and who may make them. The same rules are enforced in Postgres (sql/3_functions.sql:
 * order_transition_allowed + transition_order), and vitest checks both agree.
 */
export const ORDER_STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'rejected', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type Actor = 'customer' | 'restaurant' | 'rider' | 'admin'

export const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  placed: ['accepted', 'rejected', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['picked_up', 'cancelled'],
  picked_up: ['on_the_way'],
  on_the_way: ['delivered'],
  delivered: [],
  rejected: [],
  cancelled: [],
}

export const ACTOR_TRANSITIONS: Record<Actor, Partial<Record<OrderStatus, readonly OrderStatus[]>>> = {
  customer: { placed: ['cancelled'] },
  restaurant: { placed: ['accepted', 'rejected'], accepted: ['preparing', 'cancelled'], preparing: ['ready', 'cancelled'], ready: ['cancelled'] },
  rider: { ready: ['picked_up'], picked_up: ['on_the_way'], on_the_way: ['delivered'] },
  admin: { placed: ['cancelled'], accepted: ['cancelled'], preparing: ['cancelled'], ready: ['cancelled'] },
}

export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from].includes(to)
export const canActorTransition = (actor: Actor, from: OrderStatus, to: OrderStatus) =>
  canTransition(from, to) && (ACTOR_TRANSITIONS[actor][from] ?? []).includes(to)

export class TransitionError extends Error {
  constructor(public from: OrderStatus, public to: OrderStatus, public actor?: Actor) {
    super(`Invalid order transition ${from} → ${to}${actor ? ` by ${actor}` : ''}`)
  }
}
export function assertTransition(from: OrderStatus, to: OrderStatus, actor?: Actor) {
  const ok = actor ? canActorTransition(actor, from, to) : canTransition(from, to)
  if (!ok) throw new TransitionError(from, to, actor)
}

export const TERMINAL: readonly OrderStatus[] = ['delivered', 'rejected', 'cancelled']
export const isTerminal = (s: OrderStatus) => TERMINAL.includes(s)
export const isActive = (s: OrderStatus) => !isTerminal(s)
export const canCustomerCancel = (s: OrderStatus) => s === 'placed'
export const canAssignRider = (s: OrderStatus) => s === 'accepted' || s === 'preparing' || s === 'ready'
export const isLocationSharing = (s: OrderStatus) => s === 'picked_up' || s === 'on_the_way'

/** What the rider's single big button does next. */
export function riderNextStatus(s: OrderStatus): OrderStatus | null {
  return s === 'ready' ? 'picked_up' : s === 'picked_up' ? 'on_the_way' : s === 'on_the_way' ? 'delivered' : null
}

/** Customer-facing timeline (Rejected/Cancelled are shown as an end state instead). */
export const TIMELINE: readonly OrderStatus[] = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered']
export const timelineIndex = (s: OrderStatus) => TIMELINE.indexOf(s)

/** Restaurant kanban columns. */
export type KanbanColumn = 'new' | 'preparing' | 'ready' | 'out' | 'delivered'
export const KANBAN_COLUMNS: readonly KanbanColumn[] = ['new', 'preparing', 'ready', 'out', 'delivered']
export function kanbanColumn(s: OrderStatus): KanbanColumn | null {
  switch (s) {
    case 'placed': return 'new'
    case 'accepted': case 'preparing': return 'preparing'
    case 'ready': return 'ready'
    case 'picked_up': case 'on_the_way': return 'out'
    case 'delivered': return 'delivered'
    default: return null
  }
}
