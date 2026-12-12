import { DeviceFrame, FRAME_H, FRAME_W } from '../components/DeviceFrame'
import { useWindowSize } from '../hooks'
import { CustomerApp } from './CustomerApp'
import { RiderApp } from './RiderApp'

/** Renders one phone POV centred and scaled to fit the window. */
export function PhoneStage({ kind, solo }: { kind: 'customer' | 'rider'; solo?: boolean }) {
  const { w, h } = useWindowSize()
  const pad = solo ? 8 : 120
  const scale = Math.min(1, (w - 16) / FRAME_W, (h - pad) / FRAME_H)
  return (
    <div className="grid h-full w-full place-items-center">
      <DeviceFrame kind={kind === 'customer' ? 'iphone' : 'android'} scale={scale}>
        {kind === 'customer' ? <CustomerApp /> : <RiderApp />}
      </DeviceFrame>
    </div>
  )
}
