import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

/**
 * EON's own confirm / message box for the web apps (replaces the browser's confirm() and alert(),
 * which show a grey system pop-up). `await ask({...})` resolves true when the person confirms.
 * Mount <DialogHost /> once near the root.
 */
type Opts = { title: string; body?: string; confirm?: string; cancel?: string | null; danger?: boolean }
type Req = Opts & { resolve: (ok: boolean) => void }
let push: ((r: Req) => void) | null = null
const queue: Req[] = []

export function ask(o: Opts): Promise<boolean> {
  return new Promise((resolve) => { const r = { ...o, resolve }; if (push) push(r); else queue.push(r) })
}
/** A message with a single OK button. */
export const tell = (title: string, body?: string) => ask({ title, body, confirm: 'OK', cancel: null }).then(() => undefined)

export function DialogHost() {
  const [cur, setCur] = useState<Req | null>(null)
  const pending = useRef<Req[]>([])
  const okBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    push = (r) => setCur((c) => { if (c) { pending.current.push(r); return c } return r })
    if (queue.length) { const [first, ...rest] = queue.splice(0); pending.current.push(...rest); setCur(first) }
    return () => { push = null }
  }, [])
  const close = (ok: boolean) => { cur?.resolve(ok); setCur(pending.current.shift() ?? null) }
  useEffect(() => {
    if (!cur) return
    okBtn.current?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(false) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur])
  return (
    <AnimatePresence>
      {cur && (
        <motion.div key="bg" className="eon-dialog-bg" onMouseDown={(e) => { if (e.target === e.currentTarget && cur.cancel !== null) close(false) }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <motion.div role="alertdialog" aria-modal="true" aria-labelledby="eon-dlg-t" className="eon-dialog"
            initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
            <h3 id="eon-dlg-t" style={{ margin: 0, fontSize: 19 }}>{cur.title}</h3>
            {cur.body && <p style={{ margin: '8px 0 0', color: 'var(--ink-soft, #6B625B)', lineHeight: 1.5 }}>{cur.body}</p>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
              {cur.cancel !== null && <button className="btn btn-ghost" onClick={() => close(false)}>{cur.cancel ?? 'Cancel'}</button>}
              <button ref={okBtn} className={`btn ${cur.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => close(true)}>{cur.confirm ?? 'OK'}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
