import { MotionConfig } from 'framer-motion'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { demo } from './store'
import { openWindow, type Pov } from './hooks'
import { DemoControls } from './components/DemoControls'
import { LogoMark } from './components/Logo'
import { Launcher } from './pov/Launcher'
import { RestaurantDashboard } from './pov/RestaurantDashboard'
import { PhoneStage } from './pov/PhoneStage'
import { Presenter } from './pov/Presenter'
import { PlanToggle } from './components/PlanToggle'

const POVS: Pov[] = ['launcher', 'dashboard', 'customer', 'rider', 'presenter']
const readPov = (): Pov => { const p = new URLSearchParams(location.search).get('pov') as Pov; return POVS.includes(p) ? p : 'launcher' }
const solo = new URLSearchParams(location.search).get('solo') === '1'

export default function App() {
  const [pov, setPov] = useState<Pov>(readPov)
  const [hidden, setHidden] = useState(false)

  const go = (p: Pov) => { history.pushState(null, '', p === 'launcher' ? location.pathname : `${location.pathname}?pov=${p}`); setPov(p) }
  useEffect(() => { const f = () => setPov(readPov()); window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f) }, [])

  // Global shortcuts: Space = next step, R = reset, H = hide demo controls
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey) return
      if (e.code === 'Space') { e.preventDefault(); demo.next() }
      else if (e.key === 'r' || e.key === 'R') demo.reset()
      else if (e.key === 'h' || e.key === 'H') setHidden((h) => !h)
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])

  const back = !solo && (
    <button onClick={() => go('launcher')} className="flex items-center gap-2 rounded-full bg-white/5 py-1.5 pl-2 pr-3 text-xs text-cream/80 hover:bg-white/10">
      <ArrowLeft size={14} /><LogoMark size={20} glow={false} />EON
    </button>
  )

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-full w-full">
        {pov === 'launcher' && <Launcher go={go} />}
        {pov === 'dashboard' && (
          <div className="flex h-full flex-col">
            {!solo && <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2">{back}<PlanToggle size="sm" /></div>}
            <div className="min-h-0 flex-1"><RestaurantDashboard /></div>
          </div>
        )}
        {(pov === 'customer' || pov === 'rider') && (
          <div className="relative h-full">
            {!solo && (
              <div className="absolute left-4 right-4 top-4 z-10 flex items-center justify-between">
                {back}
                <div className="flex items-center gap-2"><PlanToggle size="sm" /><button onClick={() => openWindow(pov)} className="btn-ghost px-3 py-1.5 text-xs"><ExternalLink size={12} />Own window</button></div>
              </div>
            )}
            <PhoneStage kind={pov} solo={solo} />
          </div>
        )}
        {pov === 'presenter' && <Presenter topbar={back} />}
        <DemoControls hidden={hidden} />
      </div>
    </MotionConfig>
  )
}
