import { describe, expect, it } from 'vitest'
import { ALL_DAY, isOpenAt, scheduleSlots, type Hours } from '../src'

// PKT = UTC+5. 2026-12-14 is a Monday (dow 1).
const pkt = (iso: string) => new Date(iso + '+05:00')
const lateNight: Hours = { '1': [['12:00', '01:00']] }       // Monday noon → Tuesday 1am
const split: Hours = { '1': [['06:00', '14:00'], ['17:00', '23:00']] }

describe('opening hours (Asia/Karachi)', () => {
  it('open inside range, closed outside', () => {
    expect(isOpenAt(split, [], pkt('2026-12-14T07:00:00'))).toBe(true)
    expect(isOpenAt(split, [], pkt('2026-12-14T15:00:00'))).toBe(false)
    expect(isOpenAt(split, [], pkt('2026-12-14T23:00:00'))).toBe(false) // close is exclusive
  })
  it('past-midnight ranges spill into the next day', () => {
    expect(isOpenAt(lateNight, [], pkt('2026-12-14T23:59:00'))).toBe(true)
    expect(isOpenAt(lateNight, [], pkt('2026-12-15T00:30:00'))).toBe(true)
    expect(isOpenAt(lateNight, [], pkt('2026-12-15T01:30:00'))).toBe(false)
  })
  it('holidays close the whole day, including the spill-over from it', () => {
    expect(isOpenAt(lateNight, ['2026-12-14'], pkt('2026-12-14T13:00:00'))).toBe(false)
    expect(isOpenAt(lateNight, ['2026-12-14'], pkt('2026-12-15T00:30:00'))).toBe(false)
  })
  it('00:00–00:00 means open all day', () => {
    expect(isOpenAt(ALL_DAY, [], pkt('2026-12-14T03:17:00'))).toBe(true)
  })
  it('uses Karachi time, not the machine timezone', () => {
    // 2026-12-14T02:00Z is 07:00 PKT Monday → open; 01:00 UTC on Monday in London would be closed
    expect(isOpenAt(split, [], new Date('2026-12-14T02:00:00Z'))).toBe(true)
  })
  it('schedule slots respect lead time and hours', () => {
    const slots = scheduleSlots(split, [], pkt('2026-12-14T13:00:00'), { days: 1 })
    expect(slots[0].getTime()).toBe(pkt('2026-12-14T17:00:00').getTime())
    for (const s of slots) expect(isOpenAt(split, [], s)).toBe(true)
  })
})

import { parseEwkbPoint } from '../src'
describe('geo', () => {
  it('parses PostGIS EWKB hex points', () => {
    const p = parseEwkbPoint('0101000020E61000008FC2F5285C3F52409A99999999194040')
    expect(p!.lng).toBeCloseTo(72.99, 2); expect(p!.lat).toBeCloseTo(32.2, 2)
  })
})
