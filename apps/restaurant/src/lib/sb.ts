import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useRef, useState } from 'react'
import { CONSTRAINT_WORDS } from './validate'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string
/** False when the build was made without Supabase config (then we show a setup screen instead of crashing). */
export const configured = Boolean(url && key)
export const sb = createClient(url || 'https://not-configured.supabase.co', key || 'not-configured', { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'eon-restaurant' } })

/** Calls an edge function; throws Error(code) with the server's error code (e.g. "invalid_transition: …"). */
export async function fn<T = any>(name: string, body: unknown): Promise<T> {
  const { data: s } = await sb.auth.getSession()
  const r = await fetch(`${url}/functions/v1/${name}`, {
    method: 'POST', body: JSON.stringify(body),
    headers: { apikey: key, 'Content-Type': 'application/json', ...(s.session ? { Authorization: `Bearer ${s.session.access_token}` } : {}) },
  })
  const j = await r.json().catch(() => ({ error: 'network_error' }))
  if (!r.ok) throw new Error(j.error ?? 'server_error')
  return j as T
}
export async function rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb.rpc(name, args)
  if (error) throw new Error(error.message)
  return data as T
}

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

/** Human copy for server error codes. */
export function errorText(e: unknown): string {
  const m = (e as Error)?.message ?? String(e)
  // Database rule broken → say which value is wrong, in words.
  const ck = /violates check constraint "[a-z_]+?_([a-z_]+)_check"/.exec(m)
  if (ck) { const hit = Object.keys(CONSTRAINT_WORDS).find((k) => ck[1].endsWith(k)); return hit ? CONSTRAINT_WORDS[hit] : 'One of the values is outside the allowed range. Please check the numbers you entered.' }
  if (/value too long|invalid input syntax for type (integer|numeric)/.test(m)) return 'One of the numbers or texts is not valid. Please check what you entered.'
  if (/duplicate key/.test(m)) return 'That already exists.'
  if (/permission denied|row-level security/.test(m)) return 'You do not have permission to change this.'
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'No internet connection. Check your connection and try again.'
  const map: Record<string, string> = {
    'Invalid login credentials': 'Email or password is wrong.',
    network_error: 'No internet connection. We will retry when you are back online.',
    forbidden: 'You do not have permission for this.',
    no_rider_assigned: 'Assign a rider before the order can be picked up.',
    rider_not_active: 'That rider has not joined yet or was removed.',
    nothing_to_hand_over: 'This rider has no cash to hand over.',
    email_taken: 'That email already has an account. Use a different email.',
    staff_name_required: 'Enter the staff member’s name.',
    invalid_email: 'Enter a valid email, like ali@gmail.com.',
    password_too_short: 'The password needs 8 to 72 characters.',
    cannot_remove_yourself: 'You can’t remove your own login.',
    invalid_phone: 'Enter your restaurant’s phone number, like 0300 1234567 — not a name.',
    owner_only: 'Only the owner can do this.',
    menu_item_untagged: 'Pick a Food Finder group and at least one dish type.',
  }
  const k = Object.keys(map).find((k) => m.startsWith(k))
  if (k) return map[k]
  if (m.startsWith('invalid_transition')) return 'This order already moved on — refreshing.'
  if (m.startsWith('cannot_assign_in_status')) return 'Riders can only be assigned before pickup.'
  return m.replace(/_/g, ' ')
}

/**
 * Live updates: re-runs `reload` (debounced) whenever any of `tables` changes in the database.
 * Supabase Realtime streams row changes the signed-in user is allowed to read (RLS applies).
 * `filter` narrows to e.g. `restaurant_id=eq.<id>`.
 */
export type LiveSpec = string | readonly [table: string, filter: string]
/**
 * Live data: one Realtime subscription per table, so a filter one table can't take
 * (e.g. a column it doesn't have) never silences the others. `filter` applies to plain
 * table names; pass [table, filter] to give a table its own. Reloads within ~150 ms,
 * re-subscribes if the socket drops, and polls every 15 s as a safety net.
 */
export function useLive(tables: readonly LiveSpec[], reload: () => unknown, filter?: string) {
  const specs = tables.map((s) => (typeof s === 'string' ? [s, filter] as const : s))
  const key = specs.map(([t, f]) => `${t}?${f ?? ''}`).join(',')
  const fn = useRef(reload); fn.current = reload
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined, dead = false
    const kick = () => { clearTimeout(t); t = setTimeout(() => { if (!dead) fn.current() }, 150) }
    const chans: ReturnType<typeof sb.channel>[] = []
    const open = (table: string, f?: string, tries = 0) => {
      let retrying = false // removeChannel() itself reports CLOSED; handle each channel's failure once
      const ch = sb.channel(`live:${table}:${f ?? ''}:${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes' as any, { event: '*', schema: 'public', table, ...(f ? { filter: f } : {}) }, kick)
        .subscribe((status: string) => {
          if (dead || retrying) return
          if (status === 'SUBSCRIBED' && tries) kick() // caught up after a reconnect
          if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') && tries < 20) {
            retrying = true
            setTimeout(() => sb.removeChannel(ch), 0); setTimeout(() => { if (!dead) open(table, f, tries + 1) }, Math.min(1000 * 2 ** tries, 15000))
          }
        })
      chans.push(ch)
    }
    for (const [table, f] of specs) open(table, f)
    const poll = setInterval(kick, 15000)
    const onFocus = () => kick() // also refresh when the window comes back into focus
    addEventListener('focus', onFocus)
    return () => { dead = true; clearTimeout(t); clearInterval(poll); removeEventListener('focus', onFocus); chans.forEach((c) => sb.removeChannel(c)) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

/** Uploads an image to the public `media` bucket and returns its URL. */
const EXT_TYPE: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

/** Shrinks big photos to at most 1600 px and re-encodes them, so uploads are small and fast on shop Wi-Fi. */
async function shrink(file: File, type: string): Promise<{ blob: Blob; type: string }> {
  try {
    const bmp = await createImageBitmap(file)
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    if (k === 1 && file.size < 900 * 1024) { bmp.close(); return { blob: file, type } }
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close()
    const out = type === 'image/png' ? 'image/png' : 'image/webp'
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, out, 0.86))
    return blob && blob.size < file.size ? { blob, type: out } : { blob: file, type }
  } catch { return { blob: file, type } }
}

/**
 * Uploads a picture to Storage and returns its public URL. Accepts files the OS sent without a type
 * (it reads the extension), shrinks big photos, and retries twice on a dropped connection.
 */
export async function uploadImage(folder: string, file: File): Promise<string> {
  const type = file.type || EXT_TYPE[(file.name.split('.').pop() ?? '').toLowerCase()] || ''
  if (!/^image\/(png|jpe?g|webp)$/.test(type)) throw new Error(/heic|heif/i.test(file.name + file.type) ? 'iPhone HEIC photos can’t be used. Export it as JPG first (Preview → File → Export → JPEG).' : 'Pick a JPG, PNG or WebP picture.')
  if (file.size > 15 * 1024 * 1024) throw new Error('That picture is over 15 MB. Pick a smaller one.')
  const { blob, type: outType } = await shrink(file, type)
  if (blob.size > 5 * 1024 * 1024) throw new Error('That picture is over 5 MB. Pick a smaller one.')
  const ext = outType === 'image/png' ? 'png' : outType === 'image/webp' ? 'webp' : 'jpg'
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  let last: unknown
  for (let i = 0; i < 3; i++) {
    const { error } = await sb.storage.from('media').upload(path, blob, { contentType: outType, upsert: false, cacheControl: '31536000' })
    // A retry after a reply was lost finds the file already there: that's a success.
    if (!error || (i > 0 && /exists|duplicate/i.test(error.message))) return sb.storage.from('media').getPublicUrl(path).data.publicUrl
    last = error
    if (/row-level|not allowed|unauthori|payload too large/i.test(error.message)) break // retrying won't help
    await new Promise((r) => setTimeout(r, 800 * (i + 1)))
  }
  throw new Error((last as Error)?.message ?? 'Upload failed. Check your internet and try again.')
}
