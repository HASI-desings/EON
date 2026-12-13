/**
 * EON design tokens — the single source of truth for colour, radius, motion and type.
 * Saffron = action, green = success/fresh, ink = text. ~70% cream/white, 20% ink, 10% colour.
 * Blue is reserved for the Services teaser; coral is for errors only (always with an icon).
 */
export const colors = {
  canvas: '#FFF8F1',
  surface: '#FFFFFF',
  ink: '#1F1A17',
  inkSoft: '#6B625B',
  line: '#EFE4D8',
  saffron: '#FF7A1A',
  saffronDeep: '#C2410C',
  saffronTint: '#FFEDDF',
  onSaffron: '#2B1A0E', // button label on saffron — never white (contrast)
  green: '#22A861',
  greenDeep: '#15803D',
  greenTint: '#E3F7EC',
  blue: '#2F6FED',
  blueTint: '#E6F0FF',
  sunshine: '#FFC83D',
  sunshineTint: '#FFF4D6',
  coral: '#E5484D',
  coralTint: '#FDECEC',
} as const

export const radius = { sm: 12, md: 16, lg: 20, pill: 999 } as const
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const
export const tap = 48 // minimum tap target
export const motion = { fast: 160, base: 220, slow: 280 } as const // all < 300 ms
export const fonts = {
  en: 'PlusJakartaSans',
  ur: 'NotoNastaliqUrdu',
} as const

/** Status → colour + icon name (lucide) + label key. Status is never colour alone. */
export const statusStyle = {
  placed: { fg: colors.saffronDeep, bg: colors.saffronTint, icon: 'receipt' },
  accepted: { fg: colors.saffronDeep, bg: colors.saffronTint, icon: 'check' },
  preparing: { fg: colors.saffronDeep, bg: colors.saffronTint, icon: 'chef-hat' },
  ready: { fg: colors.greenDeep, bg: colors.greenTint, icon: 'package-check' },
  picked_up: { fg: colors.greenDeep, bg: colors.greenTint, icon: 'bike' },
  on_the_way: { fg: colors.greenDeep, bg: colors.greenTint, icon: 'navigation' },
  delivered: { fg: colors.greenDeep, bg: colors.greenTint, icon: 'circle-check-big' },
  rejected: { fg: colors.coral, bg: colors.coralTint, icon: 'circle-x' },
  cancelled: { fg: colors.inkSoft, bg: '#F1ECE7', icon: 'ban' },
} as const

/** The orbit mark: saffron ring + travelling dot on cream. Used by the icon generator and splash screens. */
export function orbitSvg(size = 1024, opts: { bg?: string | null; padding?: number; dotAngle?: number } = {}) {
  const { bg = colors.canvas, padding = 0.2, dotAngle = -35 } = opts
  const c = size / 2
  const r = (size / 2) * (1 - padding * 2) * 0.82
  const stroke = size * 0.075
  const a = (dotAngle * Math.PI) / 180
  const dx = c + r * Math.cos(a), dy = c + r * Math.sin(a)
  const corner = size * 0.225
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${bg ? `<rect width="${size}" height="${size}" rx="${corner}" fill="${bg}"/>` : ''}
  <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${colors.saffronTint}" stroke-width="${stroke}"/>
  <path d="M ${c + r * Math.cos(2.356)} ${c + r * Math.sin(2.356)} A ${r} ${r} 0 1 1 ${dx} ${dy}" fill="none" stroke="${colors.saffron}" stroke-width="${stroke}" stroke-linecap="round"/>
  <circle cx="${dx}" cy="${dy}" r="${stroke * 1.05}" fill="${colors.saffronDeep}"/>
  <circle cx="${c}" cy="${c}" r="${r * 0.2}" fill="${colors.ink}"/>
</svg>`
}
