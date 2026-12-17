import { Aurora, Magnet, OrbitMark, ShinyText, SplitText } from '@eon/ui/web'
import { CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { phoneInput, phoneOk } from '../lib/validate'
import { errorText, fn, sb } from '../lib/sb'

export function Login() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [f, setF] = useState({ email: '', password: '', restaurant_name: '', owner_name: '', phone: '' })
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      if (mode === 'in') {
        const { error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
        if (error) throw error
      } else {
        if (!phoneOk(f.phone)) throw new Error('Enter your restaurant’s phone number, like 0300 1234567 — not a name.')
        const r = await fn('restaurant-admin', { action: 'signup', ...f, email: f.email.trim() })
        await sb.auth.setSession(r.session)
      }
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <div className="login">
      <Aurora />
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 420px', gap: 56, alignItems: 'center', width: 'min(1040px, 92vw)' }}>
        <div>
          <OrbitMark size={64} />
          <h1 style={{ fontSize: 52, lineHeight: 1.05, letterSpacing: '-.03em', margin: '18px 0 10px' }}>
            <SplitText text="Your kitchen," /><br /><ShinyText>running on EON.</ShinyText>
          </h1>
          <p className="muted" style={{ fontSize: 18, maxWidth: 460 }}>Orders ring loud, riders get assigned in one click, and receipts print themselves. Built for Narowal, Shakargarh and Zafarwal.</p>
        </div>
        <form className="card" style={{ padding: 28 }} onSubmit={submit}>
          <div className="seg" style={{ marginBottom: 18 }}>
            <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>Sign in</button>
            <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>Register restaurant</button>
          </div>
          {mode === 'up' && <>
            <label className="label" htmlFor="rn">Restaurant name</label><input id="rn" className="input" required maxLength={60} value={f.restaurant_name} onChange={set('restaurant_name')} />
            <div className="grid2" style={{ marginTop: 12 }}>
              <div><label className="label" htmlFor="on">Your name</label><input id="on" className="input" maxLength={60} value={f.owner_name} onChange={set('owner_name')} /></div>
              <div><label className="label" htmlFor="ph">Phone</label><input id="ph" className="input" inputMode="numeric" maxLength={11} placeholder="03001234567" value={f.phone} onChange={(e) => setF({ ...f, phone: phoneInput(e.target.value) })} /></div>
            </div><div style={{ height: 12 }} />
          </>}
          <label className="label" htmlFor="em">Email</label>
          <input id="em" className="input" type="email" autoComplete="username" required value={f.email} onChange={set('email')} />
          <div style={{ height: 12 }} />
          <label className="label" htmlFor="pw">Password</label>
          <input id="pw" className="input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={mode === 'up' ? 8 : undefined} maxLength={72} required value={f.password} onChange={set('password')} />
          {err && <div className="err" role="alert" style={{ marginTop: 14 }}><CircleAlert size={16} aria-hidden />{err}</div>}
          <div style={{ marginTop: 18 }}><Magnet strength={0.08} max={3} block><button className="btn btn-primary" disabled={busy} style={{ width: '100%' }}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create restaurant'}</button></Magnet></div>
        </form>
      </div>
    </div>
  )
}
