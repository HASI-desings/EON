export const maskPhone = (p: string | null | undefined) => {
  if (!p) return ''
  const d = p.replace(/\D/g, '')
  return d.length < 7 ? p : `${d.startsWith('92') ? '0' + d.slice(2, 5) : d.slice(0, 4)}-•••-${d.slice(-4)}`
}
export const localPhone = (p: string) => { const d = p.replace(/\D/g, ''); return d.startsWith('92') ? '0' + d.slice(2) : d }
export const timeAgo = (iso: string, now = Date.now()) => {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000))
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  if (m < 1440) return `${Math.floor(m / 60)}h ago`
  return `${Math.floor(m / 1440)}d ago`
}
export const pkTime = (iso: string) => new Date(iso).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })
export const pkDate = (iso: string) => new Date(iso).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })
export const orderCode = (code: string | null | undefined, id: string) => code ?? `#${id.slice(0, 6).toUpperCase()}`

/** Public download site (separate repo HASI-desings/eon-download): apps + privacy policy. */
export const DOWNLOAD_SITE = 'https://eon-download.vercel.app'
