import type { ReactNode } from 'react'
import { BatteryFull, Signal, Wifi } from 'lucide-react'

export const SCREEN_W = 390
export const SCREEN_H = 844
export const FRAME_W = SCREEN_W + 26
export const FRAME_H = SCREEN_H + 26

/** CSS-only phone frames. `scale` uses CSS zoom so layout shrinks too. */
export function DeviceFrame({ kind, scale = 1, children }: { kind: 'iphone' | 'android'; scale?: number; children: ReactNode }) {
  const iphone = kind === 'iphone'
  return (
    <div style={{ zoom: scale }} className="shrink-0">
      <div
        className={iphone ? 'relative rounded-[66px] p-[13px]' : 'relative rounded-[46px] p-[13px]'}
        style={{
          width: FRAME_W, height: FRAME_H,
          background: iphone
            ? 'linear-gradient(145deg,#3a3d44 0%,#1b1d22 35%,#2b2e34 60%,#121317 100%)'
            : 'linear-gradient(160deg,#25282e 0%,#111317 50%,#1d2025 100%)',
          boxShadow: '0 0 0 1px rgba(255,255,255,.08) inset, 0 0 0 2px #050607, 0 40px 80px -20px rgba(0,0,0,.8), 0 0 60px -10px rgba(255,138,31,.12)',
        }}
      >
        {/* side buttons */}
        {iphone ? (
          <>
            <span className="absolute -left-[3px] top-[150px] h-8 w-[3px] rounded-l bg-[#2a2c31]" />
            <span className="absolute -left-[3px] top-[205px] h-14 w-[3px] rounded-l bg-[#2a2c31]" />
            <span className="absolute -left-[3px] top-[275px] h-14 w-[3px] rounded-l bg-[#2a2c31]" />
            <span className="absolute -right-[3px] top-[230px] h-20 w-[3px] rounded-r bg-[#2a2c31]" />
          </>
        ) : (
          <>
            <span className="absolute -right-[3px] top-[170px] h-16 w-[3px] rounded-r bg-[#2a2c31]" />
            <span className="absolute -right-[3px] top-[260px] h-10 w-[3px] rounded-r bg-[#2a2c31]" />
          </>
        )}
        <div className={iphone ? 'relative h-full w-full overflow-hidden rounded-[54px] bg-ink' : 'relative h-full w-full overflow-hidden rounded-[34px] bg-ink'}>
          {/* status bar */}
          {iphone ? (
            <div className="absolute inset-x-0 top-0 z-[60] flex h-[54px] items-center justify-between px-8 pt-1 text-[15px] font-semibold text-cream">
              <span className="font-display">9:41</span>
              <span className="absolute left-1/2 top-[11px] h-[34px] w-[122px] -translate-x-1/2 rounded-full bg-black" />
              <span className="flex items-center gap-1.5"><Signal size={15} /><Wifi size={15} /><BatteryFull size={20} /></span>
            </div>
          ) : (
            <div className="absolute inset-x-0 top-0 z-[60] flex h-[34px] items-center justify-between px-6 text-[12px] font-medium text-cream">
              <span>12:30</span>
              <span className="absolute left-1/2 top-[9px] h-[15px] w-[15px] -translate-x-1/2 rounded-full bg-black ring-2 ring-[#1a1c20]" />
              <span className="flex items-center gap-1"><Signal size={12} /><Wifi size={12} /><BatteryFull size={15} /></span>
            </div>
          )}
          <div className={iphone ? 'absolute inset-x-0 bottom-0 top-[54px]' : 'absolute inset-x-0 bottom-[26px] top-[34px]'}>{children}</div>
          {iphone ? (
            <span className="absolute bottom-2 left-1/2 z-[60] h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-cream/80" />
          ) : (
            <div className="absolute inset-x-0 bottom-0 z-[60] flex h-[26px] items-center justify-center bg-ink">
              <span className="h-[4px] w-[100px] rounded-full bg-cream/60" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
