import { useMemo } from 'react'
// @ts-ignore – tiny UMD lib, generated fully on-device (no API)
import qrcode from 'qrcode-generator'

export function QRCode({ value, size = 200 }: { value: string; size?: number }) {
  const { n, cells } = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(value)
    q.make()
    const n: number = q.getModuleCount()
    const cells: [number, number][] = []
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) cells.push([c, r])
    return { n, cells }
  }, [value])
  return (
    <svg viewBox={`-3 -3 ${n + 6} ${n + 6}`} width={size} height={size} shapeRendering="crispEdges">
      <rect x={-3} y={-3} width={n + 6} height={n + 6} rx={3} fill="#F4EFE6" />
      <g fill="#0B0D10">{cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} />)}</g>
    </svg>
  )
}
