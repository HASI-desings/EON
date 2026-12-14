/**
 * React Bits–inspired effects for React Native (reactbits.dev is web-only, so these are Reanimated
 * re-implementations of the same ideas): SplitText, ShinyText, CountUp, FadeIn list items, OrbitSpinner.
 * All honour the system "reduce motion" setting and stay under 300 ms per step.
 */
import { colors } from '@eon/ui'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useState, type ReactNode } from 'react'
import { View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { Easing, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'
import { Txt } from './ui'

function Letter({ ch, i, size, weight, color }: { ch: string; i: number; size: number; weight: any; color: string }) {
  const v = useSharedValue(0)
  useEffect(() => { v.value = withDelay(i * 22, withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) })) }, [i, v])
  const a = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 10 }] }))
  return <Animated.View style={a}><Txt size={size} weight={weight} color={color}>{ch === ' ' ? ' ' : ch}</Txt></Animated.View>
}
/** Letters rise in one after another (Latin only — Urdu joins letters, so it fades in as a whole). */
export function SplitText({ text, size = 28, weight = 'black', color = colors.ink, style }: { text: string; size?: number; weight?: 'bold' | 'black'; color?: string; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion()
  if (reduce || /[؀-ۿ]/.test(text)) return <Animated.View entering={reduce ? undefined : FadeInDown.duration(260)} style={style}><Txt size={size} weight={weight} color={color}>{text}</Txt></Animated.View>
  // Wrap by whole words: each word is one unbreakable row, so "number" never splits into "nu / mber".
  let n = 0
  const words = text.split(' ')
  return (
    <View accessible accessibilityLabel={text} style={[{ flexDirection: 'row', flexWrap: 'wrap' }, style]}>
      {words.map((w, wi) => (
        <View key={wi} style={{ flexDirection: 'row', flexShrink: 0 }}>
          {[...w, ...(wi < words.length - 1 ? [' '] : [])].map((ch) => { const i = n++; return <Letter key={i} ch={ch} i={i} size={size} weight={weight} color={color} /> })}
        </View>
      ))}
    </View>
  )
}

/** A light sweep travelling across a pill/badge. */
export function ShinyText({ children, style, textStyle }: { children: string; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle> }) {
  const x = useSharedValue(-1), reduce = useReducedMotion()
  useEffect(() => { if (!reduce) x.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1) }, [reduce, x])
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 160 }] }))
  return (
    <View style={[{ overflow: 'hidden', borderRadius: 999, backgroundColor: colors.ink, paddingHorizontal: 12, paddingVertical: 5, alignSelf: 'flex-start' }, style]}>
      <Txt size={12} weight="bold" color="#FFD9BF" style={textStyle}>{children}</Txt>
      {!reduce && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, width: 60 }, a]}>
        <LinearGradient colors={['transparent', 'rgba(255,255,255,0.35)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </Animated.View>}
    </View>
  )
}

export function CountUp({ to, format = (n: number) => String(Math.round(n)), size = 28, color = colors.ink }: { to: number; format?: (n: number) => string; size?: number; color?: string }) {
  const [v, setV] = useState(0), reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return setV(to)
    const start = Date.now(), from = 0, d = 700
    const t = setInterval(() => { const p = Math.min(1, (Date.now() - start) / d); setV(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p === 1) clearInterval(t) }, 16)
    return () => clearInterval(t)
  }, [to, reduce])
  return <Txt size={size} weight="black" color={color} style={{ fontVariant: ['tabular-nums'] }}>{format(v)}</Txt>
}

/** List items fade/slide in with a small stagger. */
export const FadeIn = ({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const reduce = useReducedMotion()
  return <Animated.View entering={reduce ? undefined : FadeInDown.delay(Math.min(i, 8) * 40).duration(240)} style={style}>{children}</Animated.View>
}

/** The EON orbit mark; the dot travels around the ring (loader + logo). */
export function Orbit({ size = 44, spin = true }: { size?: number; spin?: boolean }) {
  const r = useSharedValue(0), reduce = useReducedMotion()
  useEffect(() => { if (spin && !reduce) r.value = withRepeat(withTiming(360, { duration: 2400, easing: Easing.linear }), -1) }, [spin, reduce, r])
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }))
  const c = size / 2, rad = size * 0.36, w = size * 0.11
  const p = (ang: number) => `${c + rad * Math.cos(ang)} ${c + rad * Math.sin(ang)}`
  return (
    <View style={{ width: size, height: size }} accessibilityLabel="EON">
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={rad} stroke={colors.saffronTint} strokeWidth={w} fill="none" />
        <Path d={`M ${p(2.356)} A ${rad} ${rad} 0 1 1 ${p(-0.61)}`} stroke={colors.saffron} strokeWidth={w} strokeLinecap="round" fill="none" />
        <Circle cx={c} cy={c} r={rad * 0.2} fill={colors.ink} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', width: size, height: size }, a]}>
        <Svg width={size} height={size}><Circle cx={c + rad * Math.cos(-0.61)} cy={c + rad * Math.sin(-0.61)} r={w * 1.05} fill={colors.saffronDeep} /></Svg>
      </Animated.View>
    </View>
  )
}
