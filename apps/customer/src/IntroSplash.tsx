import { colors } from '@eon/native'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useMemo } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import Animated, {
  Easing, runOnJS, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'

/**
 * Cold-start intro (plays once per app launch, never on resume from background):
 *  1. white shooting stars streak across the EON orange, top-right → bottom-left
 *  2. one star flares in the centre and zooms into a white disc holding the EON mark
 *  3. the mark's ring line spins round until it closes the full circle
 *  4. the whole scene lifts away and the app is underneath.
 */
const ORANGE = colors.saffron
const ACx = Animated.createAnimatedComponent(Circle)
const ANGLE = 145 // degrees: pointing from top-right down to bottom-left
const DIR = { x: Math.cos((ANGLE * Math.PI) / 180), y: Math.sin((ANGLE * Math.PI) / 180) }

// Fixed "random" layout so every launch looks composed, not noisy.
const STREAKS = [
  { x: 0.95, y: -0.06, len: 170, delay: 0, dur: 900, w: 2.2 },
  { x: 1.25, y: 0.10, len: 130, delay: 140, dur: 820, w: 1.6 },
  { x: 0.70, y: -0.12, len: 120, delay: 260, dur: 780, w: 1.4 },
  { x: 1.10, y: 0.32, len: 190, delay: 380, dur: 950, w: 2.4 },
  { x: 0.55, y: -0.02, len: 100, delay: 520, dur: 700, w: 1.2 },
  { x: 1.35, y: 0.45, len: 150, delay: 600, dur: 880, w: 1.8 },
  { x: 0.85, y: 0.05, len: 110, delay: 760, dur: 760, w: 1.3 },
  { x: 1.20, y: -0.10, len: 160, delay: 880, dur: 860, w: 2 },
]
const TWINKLES = Array.from({ length: 22 }, (_, i) => ({ x: ((i * 37) % 100) / 100, y: ((i * 61 + 13) % 100) / 100, r: 0.8 + ((i * 7) % 4) * 0.45, d: (i * 97) % 900 }))

const T_STAR = 1150, T_ZOOM = 1400, T_SPIN = 1900, SPIN = 950, T_OUT = T_SPIN + SPIN + 150, OUT = 380

function Streak({ s, W, H, reduce }: { s: (typeof STREAKS)[number]; W: number; H: number; reduce: boolean }) {
  const p = useSharedValue(0)
  const dist = Math.hypot(W, H) * 1.1
  useEffect(() => { if (!reduce) p.value = withDelay(s.delay, withTiming(1, { duration: s.dur, easing: Easing.in(Easing.quad) })) }, [p, s, reduce])
  const st = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : p.value < 0.15 ? p.value / 0.15 : p.value > 0.8 ? (1 - p.value) / 0.2 : 1,
    transform: [{ translateX: DIR.x * dist * p.value }, { translateY: DIR.y * dist * p.value }, { rotate: `${ANGLE}deg` }],
  }))
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: s.x * W - s.len / 2, top: s.y * H, width: s.len, height: 8, justifyContent: 'center' }, st]}>
      <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', '#FFFFFF']} locations={[0, 0.7, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
        style={{ height: s.w, borderRadius: s.w }} />
      <View style={{ position: 'absolute', right: -2, width: s.w * 2.6, height: s.w * 2.6, borderRadius: 9, backgroundColor: '#fff',
        shadowColor: '#fff', shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }} />
    </Animated.View>
  )
}

function Twinkle({ t, W, H }: { t: (typeof TWINKLES)[number]; W: number; H: number }) {
  const o = useSharedValue(0)
  useEffect(() => { o.value = withDelay(t.d, withSequence(withTiming(0.9, { duration: 400 }), withTiming(0.35, { duration: 700 }), withTiming(0.8, { duration: 600 }))) }, [o, t])
  const st = useAnimatedStyle(() => ({ opacity: o.value }))
  return <Animated.View style={[{ position: 'absolute', left: t.x * W, top: t.y * H, width: t.r * 2, height: t.r * 2, borderRadius: t.r, backgroundColor: '#fff' }, st]} />
}

/** Four-point sparkle, the star that becomes the logo. */
const Sparkle = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Path d="M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0 Z" fill="#fff" />
  </Svg>
)

/** The EON mark inside the disc; `spin` 0→1 turns the ring line once and grows it into a closed circle. */
function Mark({ size, spin }: { size: number; spin: SharedValue<number> }) {
  const c = size / 2, rad = size * 0.36, w = size * 0.11, C = 2 * Math.PI * rad
  const OPEN = 0.22 // the logo's gap: the ring line covers 78% of the circle
  const arc = useAnimatedProps(() => ({ strokeDashoffset: C * OPEN * (1 - spin.value) }))
  const rot = useAnimatedStyle(() => ({ transform: [{ rotate: `${-40 + spin.value * 360}deg` }] }))
    return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={c} cy={c} r={rad} stroke={colors.saffronTint} strokeWidth={w} fill="none" />
        <Circle cx={c} cy={c} r={rad * 0.2} fill={colors.ink} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, rot]}>
        <Svg width={size} height={size}>
          <ACx cx={c} cy={c} r={rad} stroke={ORANGE} strokeWidth={w} strokeLinecap="round" fill="none" strokeDasharray={[C, C]} animatedProps={arc} />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, rot]}>
        <Svg width={size} height={size}><Circle cx={c + rad} cy={c} r={w * 1.05} fill={colors.saffronDeep} /></Svg>
      </Animated.View>
    </View>
  )
}

export function IntroSplash({ onReady, onDone }: { onReady?: () => void; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions()
  const reduce = useReducedMotion()
  const star = useSharedValue(0), zoom = useSharedValue(0), spin = useSharedValue(0), out = useSharedValue(0)
  const disc = Math.min(W, H) * 0.46

  useEffect(() => {
    const k = reduce ? 0.25 : 1 // reduced motion: same story, much faster, no streaks
    star.value = withDelay(T_STAR * k, withTiming(1, { duration: 260, easing: Easing.out(Easing.back(2)) }))
    zoom.value = withDelay(T_ZOOM * k, withTiming(1, { duration: 520, easing: Easing.bezier(0.2, 0.9, 0.2, 1.15) }))
    spin.value = withDelay(T_SPIN * k, withTiming(1, { duration: SPIN * (reduce ? 0.5 : 1), easing: Easing.inOut(Easing.cubic) }))
    out.value = withDelay(T_OUT * k, withTiming(1, { duration: OUT, easing: Easing.in(Easing.cubic) }, (fin) => { if (fin) runOnJS(onDone)() }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const root = useAnimatedStyle(() => ({ opacity: 1 - out.value }))
  const sparkle = useAnimatedStyle(() => ({
    opacity: star.value * (1 - zoom.value),
    transform: [{ scale: 0.2 + star.value * 0.8 + zoom.value * 3 }, { rotate: `${star.value * 45 + zoom.value * 90}deg` }],
  }))
  const glow = useAnimatedStyle(() => ({ opacity: star.value * (0.5 - zoom.value * 0.32) * (1 - out.value), transform: [{ scale: 0.35 + star.value * 0.4 + zoom.value * 0.45 }] }))
  const discSt = useAnimatedStyle(() => ({
    opacity: Math.min(1, zoom.value * 1.6),
    transform: [{ scale: 0.12 + zoom.value * 0.88 + out.value * 0.5 }],
  }))

  const streaks = useMemo(() => (reduce ? [] : STREAKS), [reduce])
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: ORANGE, zIndex: 999, elevation: 999 }, root]} onLayout={onReady}
      accessible accessibilityLabel="EON" accessibilityRole="image" pointerEvents="none">
      <LinearGradient colors={['#FF9A4D', ORANGE, '#F0640C']} style={StyleSheet.absoluteFill} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} />
      {TWINKLES.map((t, i) => <Twinkle key={i} t={t} W={W} H={H} />)}
      {streaks.map((s, i) => <Streak key={i} s={s} W={W} H={H} reduce={reduce} />)}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Animated.View style={[{ position: 'absolute', width: disc * 1.5, height: disc * 1.5, borderRadius: disc, backgroundColor: '#FFD2A8' }, glow]} />
        <Animated.View style={[{ position: 'absolute' }, sparkle]}><Sparkle size={56} /></Animated.View>
        <Animated.View style={[{ width: disc, height: disc, borderRadius: disc / 2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
          shadowColor: '#7A2E00', shadowOpacity: 0.3, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 12 }, discSt]}>
          <Mark size={disc * 0.62} spin={spin} />
        </Animated.View>
      </View>
    </Animated.View>
  )
}

/** True only for the first mount after the JS runtime starts (a cold launch). Resume from background keeps it false. */
let played = false
export const introPending = () => !played
export const markIntroPlayed = () => { played = true }
