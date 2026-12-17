import { ErrorBox, FadeIn, Orbit, SplitText, Txt, colors, useI18n } from '@eon/native'
import { DOWNLOAD_SITE } from '@eon/shared'
import { useState } from 'react'
import { ActivityIndicator, Linking, Pressable, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { signInWithGoogle, type GoogleFail } from '../src/google'

/** Google's four-colour "G" (brand guidelines: white button, dark text). */
const GoogleG = () => (
  <Svg width={22} height={22} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
)

export default function Login() {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  async function go() {
    if (busy) return
    setErr(''); setBusy(true)
    try { await signInWithGoogle() } // the root Gate moves on as soon as the session lands
    catch (e) {
      const k = e as GoogleFail
      setErr(k === '' ? '' : k === 'network' ? 'No internet connection. Check your data and try again.' : t(k))
    } finally { setBusy(false) }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={{ flex: 1, padding: 28, justifyContent: 'center', gap: 18 }}>
        <FadeIn><Orbit size={64} /></FadeIn>
        <SplitText text={t('googleTitle')} size={34} />
        <FadeIn i={2}><Txt size={16} color={colors.inkSoft}>{t('googleBody')}</Txt></FadeIn>
      </View>
      <View style={{ paddingHorizontal: 24, paddingBottom: 28, gap: 14 }}>
        {!!err && <ErrorBox text={err} />}
        <FadeIn i={4}>
          <Pressable onPress={go} disabled={busy} accessibilityRole="button" accessibilityLabel={t('googleBtn')} accessibilityState={{ busy }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, height: 58, borderRadius: 18, backgroundColor: '#fff',
              borderWidth: 1, borderColor: '#DADCE0', transform: [{ scale: pressed ? 0.98 : 1 }], opacity: busy ? 0.85 : 1,
              shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 })}>
            {busy ? <ActivityIndicator color={colors.saffron} /> : <GoogleG />}
            <Txt size={17} weight="bold" color="#1F1F1F">{busy ? t('signingIn') : t('googleBtn')}</Txt>
          </Pressable>
        </FadeIn>
        <Pressable onPress={() => Linking.openURL(`${DOWNLOAD_SITE}/privacy`).catch(() => {})} accessibilityRole="link">
          <Txt size={12} color={colors.inkSoft} center>{t('legalNote')}</Txt>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}
