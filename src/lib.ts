export const rs = (n: number) => 'Rs ' + Math.round(n).toLocaleString('en-US')
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const mask = (p: string) => { const d = p.replace(/\D/g, ''); return `${d.slice(0, 4)}-•••-${d.slice(-4)}` }
export const initials = (n: string) => n.split(' ').map((s) => s[0]).slice(0, 2).join('')
export function ago(ts: number, now = Date.now()) {
  const m = Math.max(0, Math.round((now - ts) / 60000))
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`
}
export const PAYMENT_LABEL = { cod: 'Cash on Delivery', jazzcash: 'JazzCash', easypaisa: 'Easypaisa' } as const
export const PAYMENT_SHORT = { cod: 'COD', jazzcash: 'JazzCash', easypaisa: 'Easypaisa' } as const
