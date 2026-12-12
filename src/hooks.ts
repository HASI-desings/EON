import { useEffect, useState } from 'react'

export function useWindowSize() {
  const [s, set] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const f = () => set({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

export type Pov = 'launcher' | 'dashboard' | 'customer' | 'rider' | 'presenter'
const SIZES: Record<string, string> = {
  customer: 'width=430,height=900',
  rider: 'width=430,height=900',
  dashboard: 'width=1440,height=900',
}
/** Opens a POV in its own sized window; all windows stay synced via BroadcastChannel. */
export function openWindow(pov: Pov) {
  const url = `${location.pathname}?pov=${pov}&solo=1`
  window.open(url, `eon-${pov}`, `${SIZES[pov] ?? 'width=1280,height=860'},menubar=no,toolbar=no,location=no`)
}
