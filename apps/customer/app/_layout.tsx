import { NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu'
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { I18nProvider, NotConfigured, Orbit, colors, configured, useI18n } from '@eon/native'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as Font from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { registerPush } from '../src/push'
import { useSession } from '../src/sb'
import { StoreProvider } from '../src/store'

SplashScreen.preventAutoHideAsync().catch(() => {})

function Gate() {
  const session = useSession(), { ready, chosen } = useI18n(), seg = useSegments(), router = useRouter()
  useEffect(() => {
    if (session === undefined || !ready) return
    SplashScreen.hideAsync().catch(() => {})
    const top = seg[0] as string | undefined
    if (!chosen && top !== 'language') router.replace('/language')
    else if (chosen && !session && top !== 'login' && top !== 'language') router.replace('/login')
    else if (session && (top === 'login' || top === 'language' || !top)) router.replace('/(tabs)')
  }, [session, ready, chosen, seg, router])
  useEffect(() => { if (session?.user) registerPush(session.user.id) }, [session?.user?.id])
  if (session === undefined || !ready) return <View style={{ flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}><Orbit size={72} /></View>
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: 'slide_from_right', animationDuration: 220 }} />
}

export default function Root() {
  // Only the Latin fonts block the first frame; the large Urdu fonts load in the background.
  const [loaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold })
  useEffect(() => { Font.loadAsync({ NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold }).catch(() => {}) }, [])
  if (!loaded) return null
  if (!configured) return <I18nProvider><NotConfigured /></I18nProvider>
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nProvider><StoreProvider><StatusBar style="dark" /><Gate /></StoreProvider></I18nProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
