import { NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu'
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { I18nProvider, NotConfigured, Orbit, colors, configured } from '@eon/native'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as Font from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Alert, AppState, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { deviceId, rpc, sb, useSession } from '../src/sb'
import { stopTracking } from '../src/tracker'
import { RiderProvider } from '../src/useRider'

SplashScreen.preventAutoHideAsync().catch(() => {})

function Gate() {
  const session = useSession(), seg = useSegments(), router = useRouter()
  useEffect(() => {
    if (session === undefined) return
    SplashScreen.hideAsync().catch(() => {})
    const top = seg[0] as string | undefined
    if (!session && top !== 'join') router.replace('/join')
    else if (session && (top === 'join' || !top)) router.replace('/(tabs)')
  }, [session, seg, router])
  // Revoked by the restaurant, or the code was used on another phone → sign out.
  useEffect(() => {
    if (!session) return
    let done = false
    const kick = async () => {
      if (done) return
      done = true; stopTracking()
      await sb.auth.signOut({ scope: 'local' }).catch(() => {})
      Alert.alert('EON Rider', 'You were removed by your restaurant, so this phone was signed out.')
    }
    const check = async () => {
      if (done) return
      // A removed rider's login is deleted on the server: either check below reports it.
      const u = await sb.auth.getUser().catch(() => null)
      if (u && u.error && /not.?found|does not exist|invalid|jwt/i.test(u.error.message)) return kick()
      const r = await rpc<any>('rider_session_check', { p_device: await deviceId() }).catch(() => null)
      if (r && !r.ok) kick()
    }
    check()
    // Instant: any change to riders wakes a check. Fallback: every 10 s and on app resume.
    const ch = sb.channel(`rider-gate-${session.user.id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'riders' }, () => check()).subscribe()
    const iv = setInterval(check, 10_000)
    const s = AppState.addEventListener('change', (st) => { if (st === 'active') check() })
    return () => { s.remove(); clearInterval(iv); sb.removeChannel(ch) }
  }, [session?.user?.id])
  if (session === undefined) return <View style={{ flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}><Orbit size={72} /></View>
  const stack = <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: 'slide_from_right', animationDuration: 220 }} />
  return session ? <RiderProvider key={session.user.id}>{stack}</RiderProvider> : stack
}

export default function Root() {
  // Only the Latin fonts block the first frame; the large Urdu fonts load in the background.
  const [loaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold })
  useEffect(() => { Font.loadAsync({ NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold }).catch(() => {}) }, [])
  if (!loaded) return null
  if (!configured) return <I18nProvider><NotConfigured /></I18nProvider>
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><I18nProvider><StatusBar style="dark" /><Gate /></I18nProvider></SafeAreaProvider></GestureHandlerRootView>
}
