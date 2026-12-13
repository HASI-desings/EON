// Phone sign-in. Development: OTP 123456 is accepted (only while app_settings.app_env = 'development').
// Production: refuses, and the apps use Supabase phone auth (signInWithOtp) with a real SMS provider.
import { admin, anon, appEnv, randomPassword } from '../_shared/clients.ts'
import { handle, json, need } from '../_shared/http.ts'

const normalizePhone = (input: string) => {
  const d = String(input ?? '').replace(/\D/g, '')
  const local = d.startsWith('92') ? d.slice(2) : d.startsWith('0') ? d.slice(1) : d
  return /^3\d{9}$/.test(local) ? `+92${local}` : null
}

Deno.serve(handle(async (_req, body) => {
  const phone = normalizePhone(body.phone)
  need(phone, 400, 'invalid_phone')
  if ((await appEnv()) !== 'development') return json({ error: 'use_sms_otp' }, 400)
  if (!body.code) return json({ sent: true, dev: true }) // step 1: "send" — nothing to send in dev
  need(String(body.code) === '123456', 400, 'wrong_code')

  const sb = admin()
  let email = `p${phone!.slice(1)}@phone.eon.local`
  const password = randomPassword()
  const { data: prof } = await sb.from('profiles').select('id, role').eq('phone', phone).maybeSingle()
  if (prof) {
    need(prof.role === 'customer', 403, 'not_a_customer_account')
    const { data: u, error } = await sb.auth.admin.updateUserById(prof.id, { password })
    if (error || !u.user?.email) throw new Error(error?.message ?? 'account_has_no_email')
    email = u.user.email // sign in with the account's real email, never a re-derived one
  } else {
    const { error } = await sb.auth.admin.createUser({
      email, password, email_confirm: true,
      app_metadata: { role: 'customer' },
      user_metadata: { phone, full_name: String(body.full_name ?? '').slice(0, 60) },
    })
    if (error) throw new Error(error.message)
  }
  const { data, error } = await anon().auth.signInWithPassword({ email, password })
  if (error || !data.session) throw new Error(error?.message ?? 'sign_in_failed')
  return json({ session: data.session, is_new: !prof })
}))
