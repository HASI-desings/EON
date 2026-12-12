/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B0D10',
        graphite: '#15181D',
        saffron: '#FF8A1F',
        mint: '#3DDC97',
        cream: '#F4EFE6',
        muted: '#8A8F98',
        alert: '#FF5A5F',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,138,31,.35), 0 10px 32px -8px rgba(255,138,31,.6)',
        mint: '0 0 0 1px rgba(61,220,151,.35), 0 10px 32px -8px rgba(61,220,151,.55)',
      },
      keyframes: {
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgba(255,138,31,.5)' }, '100%': { boxShadow: '0 0 0 12px rgba(255,138,31,0)' } },
        dash: { to: { strokeDashoffset: '-24' } },
        float1: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(8%,6%) scale(1.15)' } },
        float2: { '0%,100%': { transform: 'translate(0,0) scale(1.1)' }, '50%': { transform: 'translate(-10%,-4%) scale(.95)' } },
        radar: { '0%': { transform: 'scale(.4)', opacity: '.7' }, '100%': { transform: 'scale(2.4)', opacity: '0' } },
      },
      animation: {
        'pulse-ring': 'pulseRing 1.8s ease-out infinite',
        dash: 'dash 1s linear infinite',
        float1: 'float1 18s ease-in-out infinite',
        float2: 'float2 22s ease-in-out infinite',
        radar: 'radar 2.4s ease-out infinite',
      },
    },
  },
  plugins: [],
}
