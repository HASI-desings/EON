import { Aurora, CountUp, Magnet, OrbitMark, ShinyText, SplitText, SpotlightCard } from '@eon/ui/web'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Banknote, Bike, Download, MapPin, ShieldCheck, Smartphone, Sparkles, Star } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useRef, useState } from 'react'

const REPO = 'HASI-desings/EON'
const APK = `https://github.com/${REPO}/releases/latest/download/EON-Customer.apk`

type Rel = { tag: string; size?: number; date?: string }

export function Page() {
  const [rel, setRel] = useState<Rel | null>(null), [qr, setQr] = useState(''), [android, setAndroid] = useState(true)
  const reduce = useReducedMotion()
  const hero = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const phoneY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120])
  const phoneR = useTransform(scrollYProgress, [0, 1], [-4, reduce ? -4 : 6])

  useEffect(() => {
    setAndroid(!/iphone|ipad|ipod/i.test(navigator.userAgent))
    QRCode.toDataURL(location.href.split('#')[0], { margin: 1, width: 220, color: { dark: '#1F1A17', light: '#FFFFFF' } }).then(setQr).catch(() => {})
    fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j) return
      const a = (j.assets ?? []).find((x: any) => x.name === 'EON-Customer.apk')
      setRel({ tag: j.tag_name, size: a?.size, date: j.published_at })
    }).catch(() => {})
  }, [])

  return (
    <main>
      <section className="hero" ref={hero}>
        <Aurora />
        <nav className="nav"><div className="brand"><OrbitMark size={34} /><b>EON</b></div><a className="btn btn-ghost btn-sm" href="#install">How to install</a></nav>
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="pill"><ShinyText>Now in Narowal · Shakargarh · Zafarwal</ShinyText></span>
            <h1><SplitText text="Narowal ki apni app." /></h1>
            <p className="lead">Karahi, burgers, mithai — from the kitchens you already love. Watch your rider on the map and pay cash at your door.</p>
            <div className="cta-row">
              <Magnet>
                <a className="btn btn-primary cta" href={APK} download aria-label="Download EON for Android (APK)">
                  <Download size={22} /> Download for Android
                </a>
              </Magnet>
              <span className="meta">{rel ? `${rel.tag}${rel.size ? ` · ${(rel.size / 1048576).toFixed(0)} MB` : ''}` : 'Free · APK'}</span>
            </div>
            {!android && <p className="note">📱 EON is Android-only for now. iPhone is coming soon.</p>}
            <div className="stats">
              <div><b><CountUp to={10} />+</b><span>restaurants</span></div>
              <div><b><CountUp to={80} />+</b><span>dishes</span></div>
              <div><b><CountUp to={3} /></b><span>towns</span></div>
            </div>
          </div>
          <motion.div className="phone-wrap" style={{ y: phoneY, rotate: phoneR }}>
            <Phone />
          </motion.div>
        </div>
      </section>

      <section className="features">
        {[
          { icon: Sparkles, t: 'Food Finder', d: 'Not sure what to eat? Pick a craving — it only shows what you can order right now.', c: 'var(--saffron-tint)' },
          { icon: Bike, t: 'Live tracking', d: 'Each restaurant’s own rider. See them on the map until they knock.', c: 'var(--green-tint)' },
          { icon: Banknote, t: 'Cash on delivery', d: 'No card, no wallet. Pay the rider when your food arrives.', c: '#FFF4D6' },
          { icon: MapPin, t: 'Truly local', d: 'Built for Narowal, Shakargarh and Zafarwal. Urdu and English.', c: 'var(--blue-tint)' },
        ].map((f, i) => (
          <motion.div key={f.t} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.28, delay: i * 0.06 }}>
            <SpotlightCard className="feature">
              <div className="ficon" style={{ background: f.c }}><f.icon size={24} /></div>
              <h3>{f.t}</h3><p>{f.d}</p>
            </SpotlightCard>
          </motion.div>
        ))}
      </section>

      <section className="install" id="install">
        <h2><SplitText text="Install in 3 steps" /></h2>
        <div className="steps">
          {[
            { n: 1, t: 'Download', d: 'Tap “Download for Android”. The file is EON-Customer.apk.' },
            { n: 2, t: 'Allow install', d: 'Android may ask to allow installs from your browser. Tap Settings → Allow from this source.' },
            { n: 3, t: 'Open EON', d: 'Pick your language, enter your mobile number and order.' },
          ].map((s, i) => (
            <motion.div key={s.n} className="step card" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.26, delay: i * 0.08 }}>
              <span className="num">{s.n}</span><h3>{s.t}</h3><p>{s.d}</p>
            </motion.div>
          ))}
        </div>
        <div className="qr-row card">
          {qr && <img src={qr} width={160} height={160} alt="QR code to open this page on your phone" />}
          <div>
            <h3><Smartphone size={20} /> On a computer?</h3>
            <p>Scan this code with your Android phone’s camera to open this page there.</p>
            <p className="safe"><ShieldCheck size={18} /> Official build from the EON GitHub releases. Only install EON from this page.</p>
          </div>
        </div>
      </section>

      <section className="final">
        <OrbitMark size={64} />
        <h2>Hungry? It’s one tap away.</h2>
        <Magnet><a className="btn btn-primary cta" href={APK} download><Download size={22} /> Download EON</a></Magnet>
      </section>
      <footer>© {new Date().getFullYear()} EON · Narowal, Pakistan · <a href={`https://github.com/${REPO}/releases`}>All releases</a></footer>
    </main>
  )
}

/** A CSS-only phone showing the real app's home screen. */
function Phone() {
  const rest = [
    { n: 'Karachi Karahi House', c: 'Desi · BBQ', r: 4.7, e: 28, g: ['#FF7A1A', '#FFB168'] },
    { n: 'Burger Lab Narowal', c: 'Burgers · Fries', r: 4.5, e: 22, g: ['#C2410C', '#FF7A1A'] },
    { n: 'Mithai Mahal', c: 'Mithai · Desserts', r: 4.8, e: 18, g: ['#22A861', '#7FD6A3'] },
  ]
  return (
    <div className="phone" aria-hidden>
      <div className="notch" />
      <div className="screen">
        <div className="p-head"><span className="p-pin">📍</span><div><small>Deliver to</small><b>Model Town, Narowal</b></div></div>
        <div className="p-search">🔍 Search restaurants or dishes</div>
        <div className="p-tiles"><div className="t-food">Food</div><div className="t-col"><div className="t-mart">Mart · soon</div><div className="t-serv">Services · soon</div></div></div>
        <div className="p-finder"><Sparkles size={16} /> Not sure what to eat? <em>NEW</em></div>
        <b className="p-sec">Top rated</b>
        {rest.map((r, i) => (
          <motion.div key={r.n} className="p-card" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.12, duration: 0.28 }}>
            <div className="p-img" style={{ background: `linear-gradient(135deg, ${r.g[0]}, ${r.g[1]})` }}>{r.n[0]}</div>
            <div><b>{r.n}</b><small>{r.c}</small><small><Star size={11} fill="#FFC83D" color="#B7791F" /> {r.r} · {r.e} min</small></div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
