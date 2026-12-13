import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Relative base so the page works on GitHub Pages (/EON/) or any static host.
export default defineConfig({ base: './', plugins: [react()], resolve: { dedupe: ['react', 'react-dom'] }, server: { port: 5176 } })
