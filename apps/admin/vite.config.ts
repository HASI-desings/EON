import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { noCrossorigin } from '../../packages/ui/src/vite-no-crossorigin'
export default defineConfig({ base: './', envDir: '../..', plugins: [react(), noCrossorigin()], resolve: { dedupe: ['react', 'react-dom'] }, worker: { format: 'es' }, server: { port: 5175 }, build: { chunkSizeWarningLimit: 2000 } })
