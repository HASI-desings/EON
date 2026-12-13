// GENERATED from packages/shared/src/riderCode.ts — do not edit (pnpm sync:functions)
/**
 * Rider join codes: EON-XXXX-XXXX from a 32-char alphabet without look-alikes (0/O, 1/I).
 * 32^8 ≈ 1.1 trillion combinations; single use, 48 h expiry, stored only as SHA-256,
 * and redemption is rate-limited per device — so codes can't be reused or guessed.
 * Generation happens in Postgres (generate_rider_code) with the same alphabet.
 */
export const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export const CODE_RE = /^EON-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/

export function generateRiderCode(bytes: Uint8Array): string {
  if (bytes.length < 8) throw new Error('need 8 random bytes')
  const c = Array.from(bytes.slice(0, 8), (b) => CODE_ALPHABET[b & 31]).join('')
  return `EON-${c.slice(0, 4)}-${c.slice(4)}`
}

/** Accepts sloppy input: lowercase, spaces, missing dashes/prefix, O→0 is NOT guessed. */
export function normalizeRiderCode(input: string): string {
  let s = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (s.startsWith('EON')) s = s.slice(3)
  if (s.length !== 8) return input.trim().toUpperCase()
  return `EON-${s.slice(0, 4)}-${s.slice(4)}`
}
export const isValidRiderCode = (code: string) => CODE_RE.test(code)

export async function hashRiderCode(code: string): Promise<string> {
  const data = new TextEncoder().encode(code)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

export const CODE_TTL_HOURS = 48
export const MAX_REDEEM_ATTEMPTS_PER_HOUR = 10
