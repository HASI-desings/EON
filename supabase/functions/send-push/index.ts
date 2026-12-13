// Admin broadcast / targeted push. Order pushes are sent by the order functions themselves.
import { admin, caller, rpcOrThrow } from '../_shared/clients.ts'
import { handle, json, need } from '../_shared/http.ts'
import { notify } from '../_shared/push.ts'

Deno.serve(handle(async (req, b) => {
  const { sb } = await caller(req)
  need(await rpcOrThrow(sb, 'is_admin', {}), 403, 'admin_only')
  need(typeof b.title === 'string' && b.title.length >= 2 && b.title.length <= 80, 400, 'title_required')
  let ids: string[] = Array.isArray(b.user_ids) ? b.user_ids.slice(0, 1000) : []
  if (b.audience === 'all_customers') {
    const { data } = await admin().from('profiles').select('id').eq('role', 'customer').limit(5000)
    ids = (data ?? []).map((p) => p.id)
  }
  need(ids.length, 400, 'no_recipients')
  await notify(ids, b.title, String(b.body ?? '').slice(0, 200), b.data ?? {}, { inbox: true })
  return json({ sent: ids.length })
}))
