// Restaurant accounts: self sign-up (creates a *pending* restaurant for admin approval) and staff management.
import { admin, anon, caller, rpcOrThrow } from '../_shared/clients.ts'
import { handle, json, need } from '../_shared/http.ts'

const emailOk = (e: unknown) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'restaurant'

Deno.serve(handle(async (req, body) => {
  const sb = admin()
  switch (body.action) {
    case 'signup': {
      need(emailOk(body.email), 400, 'invalid_email')
      need(typeof body.password === 'string' && body.password.length >= 8, 400, 'password_too_short')
      need(typeof body.restaurant_name === 'string' && body.restaurant_name.trim().length >= 2, 400, 'restaurant_name_required')
      need(/^(92|0)?(3\d{9}|[1-9]\d{8,9})$/.test(String(body.phone ?? '').replace(/\D/g, '')), 400, 'invalid_phone')
      const { data: u, error } = await sb.auth.admin.createUser({
        email: body.email, password: body.password, email_confirm: true,
        app_metadata: { role: 'restaurant' }, user_metadata: { full_name: String(body.owner_name ?? '').slice(0, 60) },
      })
      if (error) return json({ error: /already/i.test(error.message) ? 'email_taken' : error.message }, 400)
      const slug = `${slugify(body.restaurant_name)}-${crypto.randomUUID().slice(0, 4)}`
      const { data: r, error: e2 } = await sb.from('restaurants').insert({
        slug, name: body.restaurant_name.trim(), phone: String(body.phone ?? ''),
        location: 'SRID=4326;POINT(74.873 32.1014)', // Narowal centre until the setup wizard pins it
        status: 'pending',
      }).select('id').single()
      if (e2) { await sb.auth.admin.deleteUser(u.user.id); throw new Error(e2.message) }
      await sb.from('restaurant_staff').insert({ restaurant_id: r.id, user_id: u.user.id, role: 'owner' })
      const { data: s } = await anon().auth.signInWithPassword({ email: body.email, password: body.password })
      return json({ restaurant_id: r.id, session: s.session })
    }
    case 'add_staff': {
      const { sb: me } = await caller(req)
      need(await rpcOrThrow(me, 'is_staff_of', { p_restaurant: body.restaurant_id, p_roles: ['owner'] }), 403, 'owner_only')
      const email = String(body.email ?? '').trim().toLowerCase()
      const fullName = String(body.full_name ?? '').trim().slice(0, 60)
      need(fullName.length >= 2, 400, 'staff_name_required')
      need(emailOk(email), 400, 'invalid_email')
      need(['manager', 'cashier'].includes(body.role), 400, 'invalid_role')
      need(typeof body.password === 'string' && body.password.length >= 8 && body.password.length <= 72, 400, 'password_too_short')
      const { data: u, error } = await sb.auth.admin.createUser({
        email, password: body.password, email_confirm: true,
        app_metadata: { role: 'restaurant' }, user_metadata: { full_name: fullName },
      })
      if (error) return json({ error: /already/i.test(error.message) ? 'email_taken' : error.message }, 400)
      // never leave a login that isn't linked to the restaurant
      const { error: e2 } = await sb.from('restaurant_staff').insert({ restaurant_id: body.restaurant_id, user_id: u.user.id, role: body.role })
      if (e2) { await sb.auth.admin.deleteUser(u.user.id); throw new Error(e2.message) }
      await sb.from('profiles').update({ full_name: fullName }).eq('id', u.user.id)
      return json({ user_id: u.user.id })
    }
    case 'remove_staff': {
      const { sb: me, user } = await caller(req)
      need(await rpcOrThrow(me, 'is_staff_of', { p_restaurant: body.restaurant_id, p_roles: ['owner'] }), 403, 'owner_only')
      need(body.user_id !== user.id, 400, 'cannot_remove_yourself')
      await sb.from('restaurant_staff').delete().eq('restaurant_id', body.restaurant_id).eq('user_id', body.user_id).neq('role', 'owner')
      const { count } = await sb.from('restaurant_staff').select('*', { count: 'exact', head: true }).eq('user_id', body.user_id)
      if (!count) await sb.auth.admin.deleteUser(body.user_id) // signs them out everywhere
      return json({ ok: true })
    }
    default:
      return json({ error: 'unknown_action' }, 400)
  }
}))
