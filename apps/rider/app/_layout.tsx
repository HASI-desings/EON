import { NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu'
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { I18nProvider, NotConfigured, Orbit, colors, configured } from '@eon/native'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Alert, AppState, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { deviceId, rpc, sb, useSession } from '../src/sb'
import { stopTracking } from '../src/tracker'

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
    const check = async () => {
      const r = await rpc<any>('rider_session_check', { p_device: await deviceId() }).catch(() => null)
      if (r && !r.ok) { stopTracking(); await sb.auth.signOut(); Alert.alert('EON Rider', 'You were signed out by your restaurant.') }
    }
    check()
    const s = AppState.addEventListener('change', (st) => { if (st === 'active') check() })
    return () => s.remove()
  }, [session?.user?.id])
  if (session === undefined) return <View style={{ flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}><Orbit size={72} /></View>
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }} />
}

export default function Root() {
  const [loaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold })
  if (!loaded) return null
  if (!configured) return <I18nProvider><NotConfigured /></I18nProvider>
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><I18nProvider><StatusBar style="dark" /><Gate /></I18nProvider></SafeAreaProvider></GestureHandlerRootView>
}
