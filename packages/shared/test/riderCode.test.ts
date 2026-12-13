import { describe, expect, it } from 'vitest'
import { CODE_ALPHABET, generateRiderCode, hashRiderCode, isValidRiderCode, normalizeRiderCode } from '../src'

describe('rider codes', () => {
  it('format is EON-XXXX-XXXX from the safe alphabet', () => {
    for (let n = 0; n < 200; n++) {
      const code = generateRiderCode(crypto.getRandomValues(new Uint8Array(8)))
      expect(isValidRiderCode(code)).toBe(true)
      expect(code.slice(4)).not.toMatch(/[01OI]/)
    }
  })
  it('alphabet has 32 unambiguous symbols', () => {
    expect(CODE_ALPHABET).toHaveLength(32)
    expect(new Set(CODE_ALPHABET).size).toBe(32)
    for (const bad of '01OI') expect(CODE_ALPHABET).not.toContain(bad)
  })
  it('codes are not guessable: 200 draws, no repeats', () => {
    const seen = new Set(Array.from({ length: 200 }, () => generateRiderCode(crypto.getRandomValues(new Uint8Array(8)))))
    expect(seen.size).toBe(200)
  })
  it('needs 8 random bytes', () => expect(() => generateRiderCode(new Uint8Array(4))).toThrow())
  it('normalizes sloppy input', () => {
    expect(normalizeRiderCode(' eon 7k2p-q9xa ')).toBe('EON-7K2P-Q9XA')
    expect(normalizeRiderCode('7k2pq9xa')).toBe('EON-7K2P-Q9XA')
    expect(isValidRiderCode(normalizeRiderCode('EON-7K2P'))).toBe(false)
  })
  it('rejects look-alike characters instead of guessing', () => expect(isValidRiderCode('EON-0K2P-Q9XA')).toBe(false))
  it('hash is stable sha-256 hex and differs per code', async () => {
    const a = await hashRiderCode('EON-7K2P-Q9XA')
    expect(a).toMatch(/^[0-9a-f]{64}$/)
    expect(await hashRiderCode('EON-7K2P-Q9XA')).toBe(a)
    expect(await hashRiderCode('EON-7K2P-Q9XB')).not.toBe(a)
  })
})
