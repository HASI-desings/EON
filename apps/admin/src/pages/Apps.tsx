import { CountUp, SpotlightCard } from '@eon/ui/web'
import { Apple, Bike, Download, ExternalLink, Monitor, Smartphone } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { Head } from '../App'

const REPO = 'HASI-desings/eon'
const SITE = 'https://eon-download.vercel.app'
const dl = (f: string) => `https://github.com/${REPO}/releases/latest/download/${f}`
const APPS = [
  { file: 'EON-Customer.apk', name: 'Customer app', who: 'Customers · Android 7+', icon: Smartphone, bg: 'var(--saffron-tint)', public: true },
  { file: 'EON-Customer-iOS.ipa', name: 'Customer app — iPhone', who: 'iOS · unsigned, install with Sideloadly / AltStore', icon: Apple, bg: '#EEF0F3', public: true },
  { file: 'EON-Rider.apk', name: 'Rider app', who: 'Riders · Android 7+ · password on the download site (set in Settings)', icon: Bike, bg: 'var(--green-tint)' },
  { file: 'EON-Restaurant-mac.dmg', name: 'Restaurant — Mac', who: 'macOS (Intel + Apple Silicon) · right-click → Open first time', icon: Apple, bg: '#F1ECE6' },
  { file: 'EON-Restaurant-Setup.exe', name: 'Restaurant — Windows', who: 'Windows 10/11 · SmartScreen: More info → Run anyway', icon: Monitor, bg: 'var(--blue-tint)' },
]

/** Download centre: every app from the latest GitHub release + the public customer download page. */
export function Apps() {
  const [rel, setRel] = useState<{ tag: string; date: string; assets: Record<string, { size: number; downloads: number }> } | null>(null)
  const [qr, setQr] = useState(''), [err, setErr] = useState('')
  const page = SITE
  useEffect(() => {
    QRCode.toDataURL(page, { margin: 1, width: 200, color: { dark: '#1F1A17', light: '#FFFFFF' } }).then(setQr).catch(() => {})
    fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`GitHub ${r.status}`)))).then((j) => {
      setRel({ tag: j.tag_name, date: j.published_at, assets: Object.fromEntries((j.assets ?? []).map((a: any) => [a.name, { size: a.size, downloads: a.download_count }])) })
    }).catch((e) => setErr(String(e.message ?? e)))
  }, [page])
  return (
    <>
      <Head title="Download app" />
      <p className="muted" style={{ marginTop: -6 }}>
        {rel ? <>Latest release <b>{rel.tag}</b> · {new Date(rel.date).toLocaleString('en-PK')}</> : err ? `Couldn’t reach GitHub (${err}) — links below still work.` : 'Loading release…'}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {APPS.map((a) => {
          const info = rel?.assets[a.file]
          return (
            <SpotlightCard key={a.file} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: a.bg, display: 'grid', placeItems: 'center' }}><a.icon size={24} /></div>
              <div><b style={{ fontSize: 17 }}>{a.name}</b>{a.public && <span className="chip" style={{ marginLeft: 8 }}>Public</span>}</div>
              <div className="muted" style={{ fontSize: 13, minHeight: 36 }}>{a.who}</div>
              <div className="muted" style={{ fontSize: 13 }}>{info ? <>{(info.size / 1048576).toFixed(0)} MB · <CountUp to={info.downloads} /> downloads</> : rel ? '⚠ not in this release' : '—'}</div>
              <a className="btn btn-primary" href={dl(a.file)} style={{ marginTop: 'auto', textDecoration: 'none' }}><Download size={18} /> Download</a>
            </SpotlightCard>
          )
        })}
      </div>
      <div className="card" style={{ marginTop: 18, padding: 20, display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
        {qr && <img src={qr} width={150} height={150} alt="QR code for the public customer download page" style={{ borderRadius: 12, border: '1px solid var(--line, #EFE4D8)' }} />}
        <div style={{ flex: 1, minWidth: 240 }}>
          <h3 style={{ margin: '0 0 6px' }}>Public download site</h3>
          <p className="muted" style={{ margin: '0 0 10px' }}>Share this link or QR. Customers get Android or iPhone automatically; riders need the password from Settings.</p>
          <code style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>{page}</code>
          <a className="btn btn-primary" href={page} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><ExternalLink size={18} aria-hidden /> Open Page</a>
        </div>
      </div>
    </>
  )
}
