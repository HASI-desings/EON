import { animate, useMotionValue } from 'framer-motion'
import { useEffect, useState } from 'react'

/** React Bits–style CountUp: eases from the previous value to the new one. */
export function CountUp({ value, prefix = '', suffix = '', className = '', duration = 1.4 }: { value: number; prefix?: string; suffix?: string; className?: string; duration?: number }) {
  const mv = useMotionValue(0)
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    const c = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setDisplay(v) })
    return () => c.stop()
  }, [value, duration, mv])
  return <span className={className}>{prefix}{Math.round(display).toLocaleString('en-US')}{suffix}</span>
}
