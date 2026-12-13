import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the built files load from file:// inside Electron.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../..', ['VITE_'])
  return {
    base: './',
    envDir: '../..',
    plugins: [react()], resolve: { dedupe: ['react', 'react-dom'] },
    define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.1.0') },
    server: { port: 5174 },
    build: { outDir: 'dist', chunkSizeWarningLimit: 1500 },
    ...(env.VITE_SUPABASE_URL ? {} : {}),
  }
})
