import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Modal, Pressable, View } from 'react-native'
import { colors } from '@eon/ui'
import { Txt } from './ui'

/**
 * EON's own message box for the phone apps (replaces the grey system Alert).
 * `await ask({...})` → true when confirmed; `tell(title, body)` shows one OK button.
 * Mount <DialogHost /> once inside the app root.
 */
type Opts = { title: string; body?: string; confirm?: string; cancel?: string | null; danger?: boolean }
type Req = Opts & { resolve: (ok: boolean) => void }
let push: ((r: Req) => void) | null = null
const early: Req[] = []

export function ask(o: Opts): Promise<boolean> {
  return new Promise((resolve) => { const r = { ...o, resolve }; if (push) push(r); else early.push(r) })
}
export const tell = (title: string, body?: string, ok = 'OK') => ask({ title, body, confirm: ok, cancel: null }).then(() => undefined)

export function DialogHost() {
  const [cur, setCur] = useState<Req | null>(null)
  const pending = useRef<Req[]>([])
  const a = useRef(new Animated.Value(0)).current
  useEffect(() => {
    push = (r) => setCur((c) => { if (c) { pending.current.push(r); return c } return r })
    if (early.length) { const [first, ...rest] = early.splice(0); pending.current.push(...rest); setCur(first) }
    return () => { push = null }
  }, [])
  useEffect(() => {
    if (!cur) return
    a.setValue(0)
    Animated.spring(a, { toValue: 1, useNativeDriver: true, stiffness: 380, damping: 28, mass: 0.9 }).start()
  }, [cur, a])
  const close = (ok: boolean) => {
    const r = cur
    Animated.timing(a, { toValue: 0, duration: 130, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      r?.resolve(ok); setCur(pending.current.shift() ?? null)
    })
  }
  if (!cur) return null
  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={() => close(cur.cancel === null)}>
      <Animated.View style={{ flex: 1, backgroundColor: 'rgba(31,26,23,0.45)', opacity: a, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <Pressable style={{ position: 'absolute', inset: 0 }} onPress={() => cur.cancel !== null && close(false)} accessibilityLabel="Close" />
        <Animated.View accessibilityRole="alert" style={{ width: '100%', maxWidth: 380, backgroundColor: '#fff', borderRadius: 26, padding: 22, gap: 8,
          shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 16,
          transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }, { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
          <Txt size={19} weight="black">{cur.title}</Txt>
          {!!cur.body && <Txt size={15} color={colors.inkSoft} style={{ lineHeight: 22 }}>{cur.body}</Txt>}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            {cur.cancel !== null && (
              <Pressable onPress={() => close(false)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4EEE8', opacity: pressed ? 0.75 : 1 })}>
                <Txt weight="bold">{cur.cancel ?? 'Cancel'}</Txt>
              </Pressable>
            )}
            <Pressable onPress={() => close(true)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
              backgroundColor: cur.danger ? '#FDE4E4' : colors.saffron, opacity: pressed ? 0.8 : 1 })}>
              <Txt weight="bold" color={cur.danger ? '#B42318' : colors.onSaffron}>{cur.confirm ?? 'OK'}</Txt>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  )
}
