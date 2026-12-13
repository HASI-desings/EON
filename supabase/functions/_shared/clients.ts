import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2.120.0'
import { HttpError } from './http.ts'

const URL = Deno.env.get('SUPABASE_URL')!
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const opts = { auth: { persistSession: false, autoRefreshToken: false } }

/** Service-role client: bypasses RLS. Only used after the caller has been authorised. */
export const admin = (): SupabaseClient => createClient(URL, SERVICE, opts)
/** Anonymous client (used to sign users in and hand back a session). */
export const anon = (): SupabaseClient => createClient(URL, ANON, opts)

/** Client acting as the caller: RLS and auth.uid() apply exactly as in the apps. */
export async function caller(req: Request): Promise<{ sb: SupabaseClient; user: User }> {
  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.startsWith('Bearer ')) throw new HttpError(401, 'not_authenticated')
  const sb = createClient(URL, ANON, { ...opts, global: { headers: { Authorization: auth } } })
  const { data, error } = await sb.auth.getUser(auth.slice(7))
  if (error || !data.user) throw new HttpError(401, 'not_authenticated')
  return { sb, user: data.user }
}

export const rpcOrThrow = async <T = any>(sb: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await sb.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}

export async function appEnv(): Promise<string> {
  const { data } = await admin().from('app_settings').select('value').eq('key', 'app_env').maybeSingle()
  return (data?.value as string) ?? 'production'
}

export const randomPassword = () => {
  const b = crypto.getRandomValues(new Uint8Array(24))
  return 'x' + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}
