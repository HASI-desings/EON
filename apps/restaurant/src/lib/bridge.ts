/** Desktop features via the Electron preload; graceful web fallbacks in a browser. */
type EonBridge = {
  isElectron: true
  notify: (t: string, b: string) => Promise<void>
  badge: (n: number) => Promise<void>
  print: (html: string, copies?: number) => Promise<{ ok: boolean; reason?: string }>
  version: () => Promise<string>
  onUpdateReady: (cb: () => void) => void
  installUpdate: () => Promise<void>
}
declare global { interface Window { eon?: EonBridge } }
export const desktop = typeof window !== 'undefined' ? window.eon : undefined

export async function notify(title: string, body: string) {
  if (desktop) return desktop.notify(title, body)
  if ('Notification' in window) {
    if (Notification.permission === 'default') await Notification.requestPermission()
    if (Notification.permission === 'granted') new Notification(title, { body, icon: './favicon.png' })
  }
}
export function badge(n: number) {
  desktop?.badge(n)
  document.title = n ? `(${n}) EON Restaurant` : 'EON Restaurant'
}
export async function printReceipt(html: string) {
  if (desktop) return desktop.print(html)
  const f = document.createElement('iframe')
  Object.assign(f.style, { position: 'fixed', width: '0', height: '0', border: '0' })
  document.body.appendChild(f)
  f.contentDocument!.write(html); f.contentDocument!.close()
  f.contentWindow!.focus(); f.contentWindow!.print()
  setTimeout(() => f.remove(), 2000)
  return { ok: true }
}
