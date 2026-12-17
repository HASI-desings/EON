import { NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu'
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { AppUpdater } from '@eon/updater'
import { DialogHost, I18nProvider, NotConfigured, Orbit, colors, configured, useI18n } from '@eon/native'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as Font from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { AppState, Platform, Pressable, Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { IntroSplash, introPending, markIntroPlayed } from '../src/IntroSplash'
import { profileComplete, useMe } from '../src/profile'
import { registerPush } from '../src/push'
import { rpc, sb, useSession } from '../src/sb'
import { StoreProvider } from '../src/store'

SplashScreen.preventAutoHideAsync().catch(() => {})

function Gate() {
  const session = useSession(), { ready, chosen } = useI18n(), seg = useSegments(), router = useRouter()
  const { me } = useMe(session?.user?.id)
  // Signed in but no name/phone yet → finish the profile first. Offline (null) lets them in; ordering re-checks on the server.
  const needsProfile = !session ? false : me === undefined ? undefined : me === null ? false : !profileComplete(me)
  const waiting = session === undefined || !ready || needsProfile === undefined
  useEffect(() => {
    if (waiting) return
    SplashScreen.hideAsync().catch(() => {})
    const top = seg[0] as string | undefined
    if (!chosen && top !== 'language') router.replace('/language')
    else if (chosen && !session && top !== 'login' && top !== 'language') router.replace('/login')
    else if (session && needsProfile && top !== 'complete-profile') router.replace('/complete-profile')
    else if (session && !needsProfile && (top === 'login' || top === 'language' || top === 'complete-profile' || !top)) router.replace('/(tabs)')
  }, [waiting, session, needsProfile, chosen, seg, router])
  useEffect(() => { if (session?.user) registerPush(session.user.id) }, [session?.user?.id])
  // Tell the admin which phone this is (Android / iPhone), every launch.
  useEffect(() => { if (session?.user) rpc('report_app_platform', { p_platform: Platform.OS }).catch(() => {}) }, [session?.user?.id])
  // "Live now" on the admin dashboard: present only while the app is open in the foreground.
  // Shares an anonymous random id + platform only — never who the customer is.
  useEffect(() => {
    if (!session?.user) return
    const ch = sb.channel('eon-live', { config: { presence: { key: Math.random().toString(36).slice(2) } } })
    const track = () => ch.track({ p: Platform.OS }).catch(() => {})
    ch.subscribe((st) => { if (st === 'SUBSCRIBED' && AppState.currentState === 'active') track() })
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') track(); else ch.untrack().catch(() => {}) })
    return () => { sub.remove(); sb.removeChannel(ch) }
  }, [session?.user?.id])
  if (waiting) return <View style={{ flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}><Orbit size={72} /></View>
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: 'slide_from_right', animationDuration: 220 }} />
}

export default function Root() {
  // Cold launch only: the intro plays over the app while it loads underneath.
  const [intro, setIntro] = useState(introPending)
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <App />
      {intro && <StatusBar style="light" />}
      {intro && <IntroSplash onReady={() => SplashScreen.hideAsync().catch(() => {})} onDone={() => { markIntroPlayed(); setIntro(false) }} />}
    </View>
  )
}

function App() {
  // Only the Latin fonts block the first frame; the large Urdu fonts load in the background.
  const [loaded, fontError] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold })
  useEffect(() => { Font.loadAsync({ NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold }).catch(() => {}) }, [])
  // The logo must never stay up forever: hide it after 5 s whatever happens (slow fonts, no network…).
  useEffect(() => { const t = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 5000); return () => clearTimeout(t) }, [])
  useEffect(() => { if (!configured) SplashScreen.hideAsync().catch(() => {}) }, [])
  if (!loaded && !fontError) return null // a font that fails to load falls back to the system font
  if (!configured) return <I18nProvider><NotConfigured /></I18nProvider>
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nProvider><StoreProvider><StatusBar style="dark" /><Gate /><DialogHost /><AppUpdater app="customer" name="EON" /></StoreProvider></I18nProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

/** Any crash while starting shows this (expo-router) instead of freezing on the logo. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}) }, [])
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', padding: 28, gap: 14 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink }}>Something went wrong</Text>
      <Text style={{ fontSize: 15, color: colors.inkSoft }}>EON couldn’t start. Check your internet and try again.</Text>
      <Text style={{ fontSize: 12, color: colors.inkSoft }} selectable>{String(error?.message ?? error).slice(0, 300)}</Text>
      <Pressable onPress={() => { retry() }} style={{ backgroundColor: colors.saffron, borderRadius: 16, paddingVertical: 16, alignItems: 'center' }} accessibilityRole="button">
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.onSaffron }}>Try again</Text>
      </Pressable>
    </View>
  )
}
