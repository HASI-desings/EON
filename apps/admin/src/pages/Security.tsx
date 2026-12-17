import { Aurora, OrbitMark, ask } from '@eon/ui/web'
import { Bike, CircleAlert, Eye, EyeOff, Fingerprint, KeyRound, ShieldCheck, Smartphone, Trash2 } from 'lucide-react'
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
    if (!(await ask({ title: 'Remove this passkey?', body: 'You can still sign in with your password.', confirm: 'Remove', danger: true }))) return
    const { error } = await sb.auth.passkey.delete({ passkeyId: id })
    if (error) setErr(authErr(error)); else load()
  }
  const date = (s?: string) => s ? new Date(s).toLocaleString() : '—'

  return (<>
    <Head title="Settings"><button className="btn btn-primary" onClick={add} disabled={busy}><Fingerprint size={18} aria-hidden />{busy ? 'Waiting for device…' : 'Add passkey'}</button></Head>
    {msg && <div className="card" style={{ padding: 14, marginBottom: 14, color: '#15803D' }}>{msg}</div>}
    {err && <div className="err" role="alert" style={{ marginBottom: 14 }}><CircleAlert size={16} aria-hidden />{err}</div>}
    <RiderPassword />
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

const DOWNLOAD_SITE = 'https://eon-download.vercel.app'

/**
 * Rider app download password. Only a bcrypt hash is stored (private table, no API read access).
 * The public download site checks it through the `rider-download` edge function, which locks a
 * device out for 15 minutes after 5 wrong tries.
 */
function RiderPassword() {
  const [st, setSt] = useState<{ set: boolean; updated_at?: string } | null>(null)
  const [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('rider_download_password_status')
    if (error) setErr(errorText(error)); else setSt(data as any)
  }, [])
  useEffect(() => { load() }, [load])
  const problem = !pw ? '' : pw.length < 6 ? 'At least 6 characters.' : pw.length > 72 ? 'At most 72 characters.' : pw2 && pw !== pw2 ? 'The two passwords don’t match.' : ''
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setMsg('')
    if (problem || pw !== pw2) { setErr(problem || 'Type the same password twice.'); return }
    setBusy(true)
    const { error } = await sb.rpc('set_rider_download_password', { p_password: pw })
    setBusy(false)
    if (error) { setErr(/password_too_short/.test(error.message) ? 'At least 6 characters.' : errorText(error)); return }
    setPw(''); setPw2(''); setMsg('Saved. Riders need this new password to download the app — the old one stops working now.'); load()
  }
  const clear = async () => {
    if (!(await ask({ title: 'Turn off rider downloads?', body: 'Nobody can download the rider app until you set a new password.', confirm: 'Turn off', danger: true }))) return
    const { error } = await sb.rpc('clear_rider_download_password')
    if (error) setErr(errorText(error)); else { setMsg('Rider downloads are off.'); load() }
  }
  return (
    <form className="card" onSubmit={save} style={{ padding: 22, marginBottom: 18 }}>
      <h3 style={{ marginTop: 0, display: 'flex', gap: 8, alignItems: 'center' }}><Bike size={18} aria-hidden /> Rider app password</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        Riders type this on <a href={DOWNLOAD_SITE} target="_blank" rel="noreferrer">{DOWNLOAD_SITE.replace('https://', '')}</a> to download the rider app.
        Share it only with your riders. Changing it locks out the old one instantly.
      </p>
      <div className="row" style={{ marginBottom: 14, gap: 8 }}>
        {st == null ? <span className="muted">Checking…</span> : st.set
          ? <><span className="chip" style={{ background: 'var(--green-tint)', color: '#15803D' }}>Active</span><span className="muted" style={{ fontSize: 13 }}>Last changed {new Date(st.updated_at!).toLocaleString()}</span></>
          : <><span className="chip" style={{ background: '#FEE2E2', color: '#991B1B' }}>Not set</span><span className="muted" style={{ fontSize: 13 }}>Rider downloads are locked until you set one.</span></>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <div>
          <label className="label" htmlFor="rpw">{st?.set ? 'New password' : 'Password'}</label>
          <div style={{ position: 'relative' }}>
            <input id="rpw" className="input" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} maxLength={72} style={{ paddingRight: 44 }} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', padding: 6 }}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="rpw2">Type it again</label>
          <input id="rpw2" className="input" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} maxLength={72} />
        </div>
      </div>
      {problem && <div className="muted" style={{ color: '#B45309', fontSize: 13, marginTop: 8 }}>{problem}</div>}
      {err && <div className="err" role="alert" style={{ marginTop: 12 }}><CircleAlert size={16} aria-hidden />{err}</div>}
      {msg && <div style={{ marginTop: 12, color: '#15803D' }} role="status">{msg}</div>}
      <div className="row" style={{ marginTop: 16, gap: 10 }}>
        <button className="btn btn-primary" disabled={busy || !pw || !pw2 || !!problem}><KeyRound size={18} aria-hidden />{busy ? 'Saving…' : st?.set ? 'Change password' : 'Set password'}</button>
        {st?.set && <button type="button" className="btn btn-ghost" onClick={clear}>Turn off downloads</button>}
      </div>
    </form>
  )
}
