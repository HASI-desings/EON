// Public: the download site sends the rider password here. Only a correct password gets the
// rider APK link back. Wrong guesses are counted per caller (hashed IP): 5 in 15 minutes locks it.
import { admin } from '../_shared/clients.ts'
import { handle, HttpError, json } from '../_shared/http.ts'

const APK = 'https://github.com/HASI-desings/eon/releases/latest/download/EON-Rider.apk'

async function fingerprint(req: Request): Promise<string> {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('cf-connecting-ip') || 'unknown'
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('eon-dl:' + ip))
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}

Deno.serve(handle(async (req, body) => {
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!password.trim()) return json({ error: 'password_required' }, 400)
  if (password.length > 200) return json({ error: 'wrong_password', left: 0 }, 401)
  const { data, error } = await admin().rpc('check_rider_download_password', { p_password: password, p_who: await fingerprint(req) })
  if (error) { console.error(error.message); throw new HttpError(500, 'server_error') }
  const r = data as { ok: boolean; reason?: string; retry_after?: number; left?: number }
  if (r.ok) return json({ url: APK, file: 'EON-Rider.apk' })
  if (r.reason === 'locked') return new Response(JSON.stringify({ error: 'too_many_attempts', retry_after: r.retry_after }), {
    status: 429, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json', 'Retry-After': String(r.retry_after ?? 900) },
  })
  if (r.reason === 'not_configured') return json({ error: 'not_configured' }, 503)
  return json({ error: 'wrong_password', left: r.left ?? 0 }, 401)
}))
