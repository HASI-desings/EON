// Rider joins with a single-use code. The code is hashed before it touches the database, consumed
// atomically (two phones racing → one wins), rate-limited per device and IP, and binds this device.
import { admin, anon, randomPassword, rpcOrThrow } from '../_shared/clients.ts'
import { handle, json, need } from '../_shared/http.ts'
import { hashRiderCode, isValidRiderCode, normalizeRiderCode } from '../_shared/lib/riderCode.ts'

Deno.serve(handle(async (req, b) => {
  const device = String(b.device_id ?? '').slice(0, 100)
  need(device.length >= 8, 400, 'device_id_required')
  const code = normalizeRiderCode(String(b.code ?? ''))
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || null
  const sb = admin()
  // Malformed codes still go through consume so they count toward the rate limit.
  const hash = await hashRiderCode(isValidRiderCode(code) ? code : `invalid:${code}`)
  const res = await rpcOrThrow(sb, 'consume_rider_code', { p_hash: hash, p_device: device, p_ip: ip })
  if (!res.ok) return json({ error: res.reason }, res.reason === 'too_many_attempts' ? 429 : 400)

  const email = `r-${res.rider_id.slice(0, 8)}-${crypto.randomUUID().slice(0, 8)}@riders.eon.local`
  const password = randomPassword()
  try {
    const { data: u, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: 'rider' }, user_metadata: { full_name: res.full_name } })
    if (error) throw new Error(error.message)
    await rpcOrThrow(sb, 'link_rider_user', { p_rider: res.rider_id, p_user: u.user.id, p_device: device })
    const { data: s, error: e2 } = await anon().auth.signInWithPassword({ email, password })
    if (e2 || !s.session) throw new Error(e2?.message ?? 'sign_in_failed')
    const { data: rider } = await sb.from('riders').select('id, full_name, phone, photo_url, bike_number, pay_type, per_delivery_rate, restaurant_id, restaurants(name, logo_url, phone)').eq('id', res.rider_id).single()
    return json({ session: s.session, rider })
  } catch (e) {
    // Don't burn the code on our own failure — let the rider try again.
    await sb.from('rider_codes').update({ redeemed_at: null }).eq('code_hash', hash)
    throw e
  }
}))
