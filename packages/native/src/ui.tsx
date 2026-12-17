import { colors, radius, statusStyle } from '@eon/ui'
import { CircleAlert } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useI18n } from './i18n'

export { colors, radius }
export const font = { regular: 'PlusJakartaSans_400Regular', semibold: 'PlusJakartaSans_600SemiBold', bold: 'PlusJakartaSans_700Bold', black: 'PlusJakartaSans_800ExtraBold', urdu: 'NotoNastaliqUrdu_400Regular', urduBold: 'NotoNastaliqUrdu_700Bold' }

type TxtProps = { children: ReactNode; size?: number; weight?: 'regular' | 'semibold' | 'bold' | 'black'; color?: string; style?: StyleProp<TextStyle>; numberOfLines?: number; center?: boolean }
/** Text that switches to Noto Nastaliq (with taller line height) in Urdu, and aligns for RTL. */
export function Txt({ children, size = 15, weight = 'regular', color = colors.ink, style, numberOfLines, center }: TxtProps) {
  const { locale, rtl } = useI18n()
  const ur = locale === 'ur'
  const family = ur ? (weight === 'bold' || weight === 'black' ? font.urduBold : font.urdu) : font[weight]
  return <Text numberOfLines={numberOfLines} maxFontSizeMultiplier={1.4}
    style={[{ fontFamily: family, fontSize: ur ? size * 0.92 : size, lineHeight: ur ? size * 2 : size * 1.35, color, textAlign: center ? 'center' : rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' }, style]}>{children}</Text>
}

/** Press feedback: quick scale-down (< 160 ms), skipped with reduce-motion. */
export function PressableScale({ children, onPress, style, disabled, accessibilityLabel, accessibilityRole = 'button' }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean; accessibilityLabel?: string; accessibilityRole?: 'button' | 'link' | 'tab' }) {
  const s = useSharedValue(1), reduce = useReducedMotion()
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole={accessibilityRole} accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled }}
      onPressIn={() => { if (!reduce) s.value = withTiming(0.96, { duration: 120 }) }} onPressOut={() => { s.value = withTiming(1, { duration: 140 }) }}>
      <Animated.View style={[a, style, disabled && { opacity: 0.5 }]}>{children}</Animated.View>
    </Pressable>
  )
}

export function Btn({ label, onPress, kind = 'primary', loading, disabled, icon, style }: { label: string; onPress?: () => void; kind?: 'primary' | 'green' | 'ghost' | 'danger'; loading?: boolean; disabled?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const bg = { primary: colors.saffron, green: colors.green, ghost: colors.surface, danger: colors.coralTint }[kind]
  const fg = { primary: colors.onSaffron, green: '#06210F', ghost: colors.ink, danger: '#8E1B1F' }[kind]
  return (
    <PressableScale onPress={onPress} disabled={disabled || loading} accessibilityLabel={label}
      style={[s.btn, { backgroundColor: bg }, kind === 'ghost' && { borderWidth: 1.5, borderColor: colors.line }, kind === 'primary' && s.btnShadow, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{icon}<Txt weight="bold" color={fg} size={16}>{label}</Txt></>}
    </PressableScale>
  )
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>

export function Input(p: TextInputProps & { label?: string }) {
  const { rtl, locale } = useI18n()
  return (
    <View style={{ gap: 6 }}>
      {p.label && <Txt size={13} weight="bold" color={colors.inkSoft}>{p.label}</Txt>}
      <TextInput placeholderTextColor="#A89B8F" {...p} accessibilityLabel={p.label ?? p.placeholder}
        // Multi-line boxes keep one fixed, compact size and scroll inside instead of growing with the text.
        style={[s.input, { textAlign: rtl ? 'right' : 'left', fontFamily: locale === 'ur' ? font.urdu : font.regular }, p.multiline && { height: 104, paddingTop: 12, textAlignVertical: 'top' }, p.style]}
        scrollEnabled={p.multiline ? true : p.scrollEnabled} />
    </View>
  )
}

/** Errors are coral and always carry an icon (never colour alone). */
export const ErrorBox = ({ text }: { text: string }) => (
  <View style={s.err} accessibilityRole="alert"><CircleAlert size={18} color="#8E1B1F" /><Txt color="#8E1B1F" size={14} style={{ flex: 1 }}>{text}</Txt></View>
)

export function StatusPill({ status, label }: { status: keyof typeof statusStyle; label: string }) {
  const st = statusStyle[status]
  const glyph = ({ placed: '•', accepted: '✓', preparing: '♨', ready: '▣', picked_up: '➜', on_the_way: '➜', delivered: '✓', rejected: '✕', cancelled: '⊘' } as Record<string, string>)[status]
  return <View style={[s.pill, { backgroundColor: st.bg }]}><Txt size={12} weight="bold" color={st.fg}>{glyph} {label}</Txt></View>
}

export const Chip = ({ label, on, onPress, color = colors.saffron }: { label: string; on?: boolean; onPress?: () => void; color?: string }) => (
  <PressableScale onPress={onPress} accessibilityLabel={label} style={[s.chip, on && { borderColor: color, backgroundColor: color === colors.saffron ? colors.saffronTint : colors.greenTint }]}>
    <Txt size={14} weight="semibold" color={on ? (color === colors.saffron ? colors.saffronDeep : colors.greenDeep) : colors.ink}>{on ? '✓ ' : ''}{label}</Txt>
  </PressableScale>
)

export const Empty = ({ title, body, children }: { title: string; body?: string; children?: ReactNode }) => (
  <View style={{ alignItems: 'center', padding: 32, gap: 8 }}><Txt size={18} weight="bold" center>{title}</Txt>{body && <Txt color={colors.inkSoft} center>{body}</Txt>}{children}</View>
)
export const Loading = () => <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={colors.saffron} size="large" /></View>

export const s = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  btnShadow: { shadowColor: colors.saffron, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: '#F3E9DE', shadowColor: '#1F1A17', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  input: { minHeight: 52, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, fontSize: 16, color: colors.ink },
  err: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.coralTint, padding: 12, borderRadius: 12 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
})

export const NotConfigured = () => (
  <View style={{ flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', padding: 28, gap: 12 }}>
    <Txt size={22} weight="black">⚠️ EON isn’t configured</Txt>
    <Txt color={colors.inkSoft}>This build was made without the server address/key, so it can’t connect. Please install the latest version from the EON download page.</Txt>
  </View>
)
