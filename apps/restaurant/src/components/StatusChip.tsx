import { statusStyle } from '@eon/ui'
import { Ban, Bike, Check, ChefHat, CircleCheckBig, CircleX, Navigation, PackageCheck, Receipt } from 'lucide-react'

const ICONS = { placed: Receipt, accepted: Check, preparing: ChefHat, ready: PackageCheck, picked_up: Bike, on_the_way: Navigation, delivered: CircleCheckBig, rejected: CircleX, cancelled: Ban }
const LABEL: Record<string, string> = { placed: 'New', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', picked_up: 'Picked up', on_the_way: 'On the way', delivered: 'Delivered', rejected: 'Rejected', cancelled: 'Cancelled' }

/** Status is shown with icon + text + colour — never colour alone. */
export function StatusChip({ status }: { status: keyof typeof statusStyle }) {
  const s = statusStyle[status], I = ICONS[status]
  return <span className="chip" style={{ background: s.bg, color: s.fg }}><I size={14} aria-hidden />{LABEL[status]}</span>
}
