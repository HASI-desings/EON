import { makeClient } from '@eon/native'
export const { sb, fn, rpc, useSession, getMe } = makeClient('eon-customer')

/** Maps server error codes to friendly text. */
export function errText(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e)
  const [code, detail] = m.split(':')
  const map: Record<string, string> = {
    network_error: 'No internet connection. Check your data and try again.',
    profile_incomplete: 'Add your name and mobile number in Profile before ordering.',
    phone_taken: 'This number is already used by another EON account.',
    not_authenticated: 'Please sign in again.',
    server_error: 'EON is having trouble right now. Please try again in a minute.',
    invalid_phone: 'Enter a valid mobile number like 0300 1234567.',
    wrong_code: 'That code didn’t work. Try again.',
    outside_delivery_area: 'This restaurant doesn’t deliver to your address.',
    restaurant_not_accepting: 'The restaurant isn’t taking orders right now.',
    below_minimum_order: 'Your cart is below the minimum order.',
    item_out_of_stock: `Sold out: ${detail ?? 'an item'}`,
    item_not_available_now: `Not available right now: ${detail ?? 'an item'}`,
    choose_a_size: `Choose a size for ${detail ?? 'an item'}`,
    promo_invalid: 'This promo code is not valid.',
    schedule_out_of_range: 'Pick a time between 30 minutes and 2 days from now.',
    restaurant_closed_at_that_time: 'The restaurant is closed at that time.',
  }
  return map[code] ?? (m.length < 90 ? m : 'Something went wrong. Please try again.')
}
