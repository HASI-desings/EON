export function LogoMark({ size = 32, glow = true }: { size?: number; glow?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" aria-hidden className={glow ? 'drop-shadow-[0_0_18px_rgba(255,138,31,.45)]' : ''}>
      <defs>
        <linearGradient id="lm-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1A1D24" /><stop offset="1" stopColor="#0B0D10" /></linearGradient>
        <linearGradient id="lm-sf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFB25E" /><stop offset="1" stopColor="#FF7A0A" /></linearGradient>
        <linearGradient id="lm-tr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FF8A1F" /><stop offset="1" stopColor="#FF8A1F" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="1024" height="1024" rx="228" fill="url(#lm-bg)" />
      <rect x="5" y="5" width="1014" height="1014" rx="223" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="6" />
      <rect x="232" y="262" width="132" height="500" rx="30" fill="url(#lm-sf)" />
      <rect x="232" y="262" width="400" height="118" rx="30" fill="url(#lm-sf)" />
      <rect x="232" y="644" width="400" height="118" rx="30" fill="url(#lm-sf)" />
      <rect x="232" y="453" width="330" height="118" rx="30" fill="url(#lm-sf)" />
      <rect x="540" y="460" width="270" height="30" rx="15" fill="url(#lm-tr)" />
      <rect x="560" y="497" width="330" height="30" rx="15" fill="url(#lm-tr)" />
      <rect x="540" y="534" width="220" height="30" rx="15" fill="url(#lm-tr)" />
    </svg>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`font-display font-bold tracking-[0.18em] ${className}`}>EON</span>
}
