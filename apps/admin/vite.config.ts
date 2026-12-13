import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ base: './', envDir: '../..', plugins: [react()], resolve: { dedupe: ['react', 'react-dom'] }, server: { port: 5175 }, build: { chunkSizeWarningLimit: 2000 } })
