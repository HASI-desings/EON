import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { noCrossorigin } from '../../packages/ui/src/vite-no-crossorigin'
// Relative base so the page works on GitHub Pages (/EON/) or any static host.
export default defineConfig({ base: './', plugins: [react(), noCrossorigin()], resolve: { dedupe: ['react', 'react-dom'] }, server: { port: 5176 } })
