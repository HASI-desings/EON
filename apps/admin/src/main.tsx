import { DialogHost } from '@eon/ui/web'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import '@fontsource/plus-jakarta-sans/800.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import '@eon/ui/web.css'
import '../../restaurant/src/app.css'
import '../../restaurant/src/apple.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { configured } from './lib/sb'

function NotConfigured() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#FFF8F1', fontFamily: 'Plus Jakarta Sans, system-ui', padding: 24 }}>
      <div className="card" style={{ maxWidth: 460, padding: 28 }}>
        <h2 style={{ marginTop: 0 }}>⚠️ EON isn’t configured</h2>
        <p>This build was made without the Supabase URL/key, so it can’t connect. Add the repository secret <b>SUPABASE_ANON_KEY</b> and re-run the Release workflow, or build locally with a <code>.env</code>.</p>
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(configured ? <><App /><DialogHost /></> : <NotConfigured />)
