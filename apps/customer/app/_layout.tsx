import { NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu'
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { I18nProvider, NotConfigured, Orbit, colors, configured, useI18n } from '@eon/native'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as Font from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Pressable, Text, View } from 'react-native'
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
        <I18nProvider><StoreProvider><StatusBar style="dark" /><Gate /></StoreProvider></I18nProvider>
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
