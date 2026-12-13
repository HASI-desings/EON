import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ACTOR_TRANSITIONS, ORDER_STATUSES, TRANSITIONS, assertTransition, canActorTransition, canAssignRider,
  canCustomerCancel, canTransition, isLocationSharing, isTerminal, kanbanColumn, riderNextStatus, TransitionError,
} from '../src'

const sql = readFileSync(resolve(__dirname, '../../../sql/2_functions.sql'), 'utf8')
const fnBody = (name: string) => sql.slice(sql.indexOf(`function public.${name}`)).split('$$')[1]
const pairs = (body: string) => [...body.matchAll(/'([a-z_]+(?::[a-z_]+)?>[a-z_]+)'/g)].map((m) => m[1]).filter((s) => s.includes('>'))

describe('order state machine', () => {
  it('golden path is valid end to end', () => {
    const path = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered'] as const
    for (let i = 0; i < path.length - 1; i++) expect(canTransition(path[i], path[i + 1])).toBe(true)
  })
  it('terminal states have no exits', () => {
    for (const s of ['delivered', 'rejected', 'cancelled'] as const) {
      expect(isTerminal(s)).toBe(true)
      for (const t of ORDER_STATUSES) expect(canTransition(s, t)).toBe(false)
    }
  })
  it('no skipping or going backwards', () => {
    expect(canTransition('placed', 'ready')).toBe(false)
    expect(canTransition('ready', 'preparing')).toBe(false)
    expect(canTransition('picked_up', 'cancelled')).toBe(false) // food left the kitchen
    expect(() => assertTransition('placed', 'delivered')).toThrow(TransitionError)
  })
  it('actors only do their own steps', () => {
    expect(canActorTransition('customer', 'placed', 'cancelled')).toBe(true)
    expect(canActorTransition('customer', 'accepted', 'cancelled')).toBe(false)
    expect(canActorTransition('rider', 'placed', 'accepted')).toBe(false)
    expect(canActorTransition('restaurant', 'ready', 'picked_up')).toBe(false)
    expect(canActorTransition('rider', 'ready', 'picked_up')).toBe(true)
    expect(() => assertTransition('ready', 'picked_up', 'restaurant')).toThrow()
  })
  it('helpers', () => {
    expect(canCustomerCancel('placed')).toBe(true)
    expect(canCustomerCancel('accepted')).toBe(false)
    expect(canAssignRider('preparing')).toBe(true)
    expect(canAssignRider('picked_up')).toBe(false)
    expect(isLocationSharing('on_the_way')).toBe(true)
    expect(isLocationSharing('ready')).toBe(false)
    expect(riderNextStatus('ready')).toBe('picked_up')
    expect(riderNextStatus('on_the_way')).toBe('delivered')
    expect(riderNextStatus('delivered')).toBeNull()
    expect(kanbanColumn('accepted')).toBe('preparing')
    expect(kanbanColumn('on_the_way')).toBe('out')
    expect(kanbanColumn('cancelled')).toBeNull()
  })
  it('TS transitions match the Postgres guard exactly', () => {
    const db = pairs(fnBody('order_transition_allowed')).sort()
    const ts = Object.entries(TRANSITIONS).flatMap(([f, ts]) => ts.map((t) => `${f}>${t}`)).sort()
    expect(ts).toEqual(db)
  })
  it('TS actor rules match the Postgres guard exactly', () => {
    const db = pairs(fnBody('actor_transition_allowed')).filter((s) => s.includes(':')).sort()
    const ts = Object.entries(ACTOR_TRANSITIONS).flatMap(([a, m]) => Object.entries(m).flatMap(([f, ts]) => (ts ?? []).map((t) => `${a}:${f}>${t}`))).sort()
    expect(ts).toEqual(db)
  })
})
