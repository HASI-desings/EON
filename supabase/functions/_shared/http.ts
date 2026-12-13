export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-idempotency-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

/** Wraps a handler: CORS preflight, JSON body, and errors → { error } with a proper status. */
export function handle(fn: (req: Request, body: any) => Promise<Response>) {
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
    try {
      const body = await req.json().catch(() => ({}))
      return await fn(req, body)
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status)
      const msg = (e as { message?: string })?.message ?? String(e)
      console.error(msg)
      // Postgres business errors (raise exception 'xyz') are safe to surface; everything else is generic.
      return /^[a-z_]+(:|$)/.test(msg) ? json({ error: msg }, 400) : json({ error: 'server_error' }, 500)
    }
  }
}
export const need = (cond: unknown, status: number, msg: string): void => { if (!cond) throw new HttpError(status, msg) }
