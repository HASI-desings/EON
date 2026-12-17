import { NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu'
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans'
import { AppUpdater } from '@eon/updater'
import { DialogHost, I18nProvider, NotConfigured, Orbit, colors, configured, tell } from '@eon/native'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as Font from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { AppState, Pressable, Text, View } from 'react-native'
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
      tell('Signed out', 'You were removed by your restaurant, so this phone was signed out.')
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
  const [loaded, fontError] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold })
  useEffect(() => { Font.loadAsync({ NotoNastaliqUrdu_400Regular, NotoNastaliqUrdu_700Bold }).catch(() => {}) }, [])
  // The logo must never stay up forever: hide it after 5 s whatever happens (slow fonts, no network…).
  useEffect(() => { const t = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 5000); return () => clearTimeout(t) }, [])
  useEffect(() => { if (!configured) SplashScreen.hideAsync().catch(() => {}) }, [])
  if (!loaded && !fontError) return null // a font that fails to load falls back to the system font
  if (!configured) return <I18nProvider><NotConfigured /></I18nProvider>
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><I18nProvider><StatusBar style="dark" /><Gate /><DialogHost /><AppUpdater app="rider" name="EON Rider" /></I18nProvider></SafeAreaProvider></GestureHandlerRootView>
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
