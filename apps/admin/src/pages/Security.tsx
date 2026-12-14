import { Aurora, OrbitMark } from '@eon/ui/web'
import { CircleAlert, Fingerprint, KeyRound, ShieldCheck, Smartphone, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Head } from '../App'
import { errorText, sb } from '../lib/sb'

/** Supabase error codes → plain words for the passkey and authenticator screens. */
export function authErr(e: unknown): string {
  const m = (e as { code?: string; message?: string })?.code ?? (e as Error)?.message ?? String(e)
  if (/passkey_disabled|Passkeys are disabled/i.test(m)) return 'Passkeys are switched off in Supabase. Turn them on under Authentication → Passkeys, then try again.'
  if (/NotAllowedError|cancel|abort/i.test(m)) return 'Passkey prompt was closed. Try again when ready.'
  if (/webauthn_credential_exists/.test(m)) return 'This device already has a passkey for your account.'
  if (/webauthn_credential_not_found/.test(m)) return 'That passkey is not registered for EON Admin.'
  if (/invalid.*code|Invalid TOTP|mfa_verification_failed/i.test(m)) return 'That code is wrong or expired. Enter the newest 6-digit code.'
  return errorText(e)
}

const sixDigits = (v: string) => v.replace(/\D/g, '').slice(0, 6)

/**
 * Second step of every admin sign-in. Admin data is locked to sessions that passed an
 * authenticator code (database check `is_admin()` requires aal2), so this screen is the gate:
 * - no authenticator yet → scan a QR with Google Authenticator / Authy / 1Password and confirm a code
 * - authenticator already set up → enter its current 6-digit code
 */
export function MfaGate({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<'loading' | 'ok' | 'challenge' | 'enroll'>('loading')
  const [factorId, setFactorId] = useState('')
  const [qr, setQr] = useState(''), [secret, setSecret] = useState('')
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)

  const check = useCallback(async () => {
    setErr('')
    const { data: aal, error } = await sb.auth.mfa.getAuthenticatorAssuranceLevel()
    if (error) { setErr(authErr(error)); return }
    // A passkey is already two factors (the device + Face ID / Touch ID / PIN): no authenticator code needed.
    const viaPasskey = (aal.currentAuthenticationMethods ?? []).some((m: any) => /passkey|webauthn/i.test(String(m?.method ?? m)))
    if (aal.currentLevel === 'aal2' || viaPasskey) { setStage('ok'); return }
    const { data: f } = await sb.auth.mfa.listFactors()
    const verified = f?.totp?.[0]
    if (verified) { setFactorId(verified.id); setStage('challenge'); return }
    // Clear half-finished enrolments (QR shown but never confirmed) before starting a new one.
    for (const x of f?.all ?? []) if (x.status === 'unverified') await sb.auth.mfa.unenroll({ factorId: x.id })
    const { data: en, error: e2 } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Authenticator ${new Date().toLocaleDateString()}`, issuer: 'EON Admin' })
    if (e2 || !en) { setErr(authErr(e2)); return }
    setFactorId(en.id); setQr(en.totp.qr_code); setSecret(en.totp.secret); setStage('enroll')
  }, [])
  useEffect(() => { check() }, [check])

  const verify = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code })
    setBusy(false)
    if (error) { setErr(authErr(error)); setCode(''); return }
    setStage('ok')
  }

  if (stage === 'ok') return <>{children}</>
  return (
    <div className="login"><Aurora />
      <form className="card" style={{ padding: 30, width: 420, position: 'relative' }} onSubmit={verify}>
        <OrbitMark size={40} />
        {stage === 'loading' && <p className="muted">Checking your sign-in…</p>}
        {stage === 'enroll' && <>
          <h2 style={{ margin: '14px 0 4px' }}>Set up your authenticator</h2>
          <p className="muted" style={{ marginTop: 0 }}>Scan this with Google Authenticator, Authy or 1Password. You will enter its code every time you sign in.</p>
          {qr && <img src={qr} alt="Authenticator QR code" width={180} height={180} style={{ display: 'block', margin: '8px auto', background: '#fff', borderRadius: 12, padding: 8 }} />}
          <p className="muted" style={{ fontSize: 13, textAlign: 'center', wordBreak: 'break-all' }}>Can't scan? Enter this key: <b className="tabular">{secret}</b></p>
        </>}
        {stage === 'challenge' && <>
          <h2 style={{ margin: '14px 0 4px' }}>Enter your code</h2>
          <p className="muted" style={{ marginTop: 0 }}>Open your authenticator app and type the 6-digit code for EON Admin.</p>
        </>}
        {stage !== 'loading' && <>
          <label className="label" htmlFor="otp">6-digit code</label>
          <input id="otp" className="input tabular" inputMode="numeric" autoComplete="one-time-code" autoFocus required pattern="\d{6}"
            style={{ fontSize: 24, letterSpacing: '.35em', textAlign: 'center' }} value={code} onChange={(e) => setCode(sixDigits(e.target.value))} />
        </>}
        {err && <div className="err" role="alert" style={{ marginTop: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
        {stage !== 'loading' && <button className="btn btn-primary" style={{ width: '100%', marginTop: 18 }} disabled={busy || code.length !== 6}><ShieldCheck size={18} aria-hidden />{busy ? 'Checking…' : 'Verify'}</button>}
        <button type="button" className="btn btn-ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => sb.auth.signOut()}>Use a different account</button>
      </form>
    </div>
  )
}

type Passkey = { id: string; friendly_name?: string; created_at: string; last_used_at?: string }

/** Security tab: passkeys for this admin account, plus the authenticators on file. */
export function Security() {
  const [keys, setKeys] = useState<Passkey[]>([]), [apps, setApps] = useState<{ id: string; friendly_name?: string; created_at: string }[]>([])
  const [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    const { data: f } = await sb.auth.mfa.listFactors(); setApps(f?.totp ?? [])
    const { data, error } = await sb.auth.passkey.list()
    if (error) setErr(authErr(error)); else setKeys((data as Passkey[]) ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  const add = async () => {
    setBusy(true); setErr(''); setMsg('')
    const { data, error } = await sb.auth.registerPasskey()
    setBusy(false)
    if (error) { setErr(authErr(error)); return }
    setMsg(`Passkey added${data?.friendly_name ? ` (${data.friendly_name})` : ''}. Next time, tap "Sign in with passkey" — no code needed.`); load()
  }
  const remove = async (id: string) => {
    if (!confirm('Remove this passkey? You can still sign in with your password.')) return
    const { error } = await sb.auth.passkey.delete({ passkeyId: id })
    if (error) setErr(authErr(error)); else load()
  }
  const date = (s?: string) => s ? new Date(s).toLocaleString() : '—'

  return (<>
    <Head title="Security"><button className="btn btn-primary" onClick={add} disabled={busy}><Fingerprint size={18} aria-hidden />{busy ? 'Waiting for device…' : 'Add passkey'}</button></Head>
    {msg && <div className="card" style={{ padding: 14, marginBottom: 14, color: '#15803D' }}>{msg}</div>}
    {err && <div className="err" role="alert" style={{ marginBottom: 14 }}><CircleAlert size={16} aria-hidden />{err}</div>}
    <div className="card" style={{ padding: 22, marginBottom: 18 }}>
      <h3 style={{ marginTop: 0, display: 'flex', gap: 8, alignItems: 'center' }}><KeyRound size={18} aria-hidden /> Passkeys</h3>
      <p className="muted" style={{ marginTop: 0 }}>Sign in with Touch ID, Face ID or your phone instead of the password — no authenticator code needed.</p>
      {keys.length === 0 ? <p className="muted">No passkeys yet.</p> : keys.map((k) => (
        <div key={k.id} className="row" style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
          <div><b>{k.friendly_name || 'Passkey'}</b><div className="muted" style={{ fontSize: 13 }}>Added {date(k.created_at)} · Last used {date(k.last_used_at)}</div></div>
          <button className="btn btn-sm btn-danger" style={{ marginLeft: 'auto' }} onClick={() => remove(k.id)} aria-label="Remove passkey"><Trash2 size={16} aria-hidden /></button>
        </div>))}
    </div>
    <div className="card" style={{ padding: 22 }}>
      <h3 style={{ marginTop: 0, display: 'flex', gap: 8, alignItems: 'center' }}><Smartphone size={18} aria-hidden /> Authenticator app</h3>
      <p className="muted" style={{ marginTop: 0 }}>Required at every sign-in. Keep the app on your phone — without it you cannot open the admin panel.</p>
      {apps.map((a) => <div key={a.id} className="row" style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}><ShieldCheck size={18} color="#15803D" aria-hidden /><b>{a.friendly_name || 'Authenticator'}</b><span className="muted" style={{ fontSize: 13 }}>since {date(a.created_at)}</span></div>)}
    </div>
  </>)
}
