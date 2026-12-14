import { Btn, Card, Empty, FadeIn, Loading, PressableScale, ShinyText, SplitText, Txt, colors, useI18n, ErrorBox } from '@eon/native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { ChevronDown, MapPin, Search, ShoppingBag, Sparkles, Wrench } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, FlatList, RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { RestaurantCard, type Disc } from '../../src/RestaurantCard'
import { errText, rpc, sb, getMe } from '../../src/sb'
import { NAROWAL, useStore } from '../../src/store'



export default function Home() {
  const { t } = useI18n(), router = useRouter(), { place, count, cart } = useStore()
  const [list, setList] = useState<Disc[] | null>(null), [banners, setBanners] = useState<any[]>([]), [err, setErr] = useState(''), [refreshing, setR] = useState(false)
  const at = place ?? NAROWAL
  const { width } = useWindowDimensions(), bannerW = width - 40, [finderH, setFinderH] = useState(78)
  const load = useCallback(async () => {
    setErr('')
    try {
      const [d, b] = await Promise.all([rpc<Disc[]>('discover_restaurants', { p_lat: at.lat, p_lng: at.lng }), sb.from('banners').select('*').eq('active', true).order('sort')])
      setList(d); setBanners(b.data ?? [])
      AsyncStorage.setItem('eon.home', JSON.stringify({ at, d, b: b.data ?? [] })).catch(() => {})
    } catch (e) { setErr(errText(e)); setList((l) => l ?? []) }
  }, [at.lat, at.lng])
  // Show the last home screen instantly while fresh data loads.
  useEffect(() => {
    AsyncStorage.getItem('eon.home').then((c) => {
      if (!c) return
      try { const j = JSON.parse(c); if (j.at?.lat === at.lat && j.at?.lng === at.lng) { setList((l) => l ?? j.d); setBanners((x) => (x.length ? x : j.b)) } } catch { /* ignore */ }
    })
  }, [at.lat, at.lng])
  useEffect(() => { load() }, [load])
  // Live: new banners, restaurants opening/closing, menu changes.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const kick = () => { clearTimeout(t); t = setTimeout(load, 300) }
    const ch = sb.channel(`home-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'banners' }, kick)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restaurants' }, kick)
      .subscribe()
    return () => { clearTimeout(t); sb.removeChannel(ch) }
  }, [load])

  // Green "coming soon" toast that drops in from the top, then slides away.
  const toastY = useRef(new Animated.Value(-120)).current, [toast, setToast] = useState(''), toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  function notify(vertical: 'mart' | 'services') {
    setToast(`${t(vertical)} · ${t('comingSoon')}`)
    clearTimeout(toastTimer.current)
    Animated.spring(toastY, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 220 }).start()
    toastTimer.current = setTimeout(() => Animated.timing(toastY, { toValue: -120, duration: 260, useNativeDriver: true }).start(), 2200)
    getMe().then(({ data: u }) => u.user && sb.from('waitlist_interest').upsert({ user_id: u.user.id, vertical }, { onConflict: 'user_id,vertical', ignoreDuplicates: true }))
  }

  const near = (list ?? []).filter((r) => r.delivers !== false)
  const sorted = (f: (a: Disc, b: Disc) => number) => [...near].sort(f).slice(0, 8)
  const sections = list && list.length ? [
    { k: 'featured', title: t('featured'), data: near.filter((r) => r.is_featured) },
    { k: 'again', title: t('orderAgain'), data: near.filter((r) => r.ordered_before) },
    { k: 'top', title: t('topRated'), data: sorted((a, b) => b.rating_avg - a.rating_avg) },
    { k: 'deals', title: t('deals'), data: near.filter((r) => r.has_deal) },
    { k: 'fast', title: t('fastDelivery'), data: sorted((a, b) => a.eta_min - b.eta_min) },
  ].filter((s) => s.data.length) : []

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setR(true); await load(); setR(false) }} tintColor={colors.saffron} />}>
        {/* header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 14 }}>
          <PressableScale onPress={() => router.push('/address')} accessibilityLabel={t('deliverTo')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: colors.saffronTint, borderRadius: 999, padding: 8 }}><MapPin size={18} color={colors.saffronDeep} /></View>
            <View style={{ flex: 1 }}>
              <Txt size={12} color={colors.inkSoft}>{t('deliverTo')}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Txt weight="bold" numberOfLines={1}>{place?.line ?? t('setLocation')}</Txt><ChevronDown size={16} color={colors.ink} /></View>
            </View>
          </PressableScale>
          <PressableScale onPress={() => router.push('/search')} accessibilityLabel={t('search')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 14, minHeight: 50 }}>
            <Search size={20} color={colors.inkSoft} /><Txt color={colors.inkSoft}>{t('searchPlaceholder')}</Txt>
          </PressableScale>
        </View>

        {/* verticals */}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 16 }}>
          <LinearGradient colors={[colors.saffron, '#FF9E4F']} style={{ flex: 1.3, borderRadius: 20, padding: 14, minHeight: 120, justifyContent: 'space-between' }}>
            <Txt size={22} weight="black" color={colors.onSaffron}>{t('food')}</Txt>
            <Txt size={12} weight="semibold" color={colors.onSaffron}>Narowal · Shakargarh · Zafarwal</Txt>
          </LinearGradient>
          <View style={{ flex: 1, gap: 10 }}>
            <PressableScale onPress={() => notify('mart')} accessibilityLabel={t('mart')} style={{ flex: 1, backgroundColor: colors.greenTint, borderRadius: 18, padding: 10, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><ShoppingBag size={16} color={colors.greenDeep} /><Txt weight="bold" color={colors.greenDeep}>{t('mart')}</Txt></View>
              <Txt size={11} color={colors.greenDeep}>{t('comingSoon')}</Txt>
            </PressableScale>
            <PressableScale onPress={() => notify('services')} accessibilityLabel={t('services')} style={{ flex: 1, backgroundColor: colors.blueTint, borderRadius: 18, padding: 10, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Wrench size={16} color={colors.blue} /><Txt weight="bold" color={colors.blue}>{t('services')}</Txt></View>
              <Txt size={11} color={colors.blue}>{t('comingSoon')}</Txt>
            </PressableScale>
          </View>
        </View>

        {/* Food Finder CTA */}
        <View onLayout={(e) => setFinderH(Math.round(e.nativeEvent.layout.height))} style={{ marginHorizontal: 20, marginTop: 14 }}>
        <PressableScale onPress={() => router.push('/finder')} accessibilityLabel={t('finderButton')}>
          <LinearGradient colors={[colors.ink, '#3A2C22']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ backgroundColor: colors.saffron, borderRadius: 14, padding: 10 }}><Sparkles size={22} color={colors.onSaffron} /></View>
            <View style={{ flex: 1 }}><Txt size={16} weight="bold" color="#FFF">{t('finderButton')}</Txt><Txt size={13} color="#E8D9CC">{t('finderButtonSub')}</Txt></View>
            <ShinyText>NEW</ShinyText>
          </LinearGradient>
        </PressableScale>
        </View>

        {/* banners — same size and shape as the Food Finder card above, swipe for more */}
        {banners.length > 0 && (
          <FlatList horizontal data={banners} keyExtractor={(b) => b.id} showsHorizontalScrollIndicator={false} pagingEnabled={false}
            snapToInterval={bannerW + 12} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingHorizontal: 20, marginTop: 14 }}
            renderItem={({ item, index }) => (
              <FadeIn i={index}><Banner b={item} w={bannerW} h={finderH} /></FadeIn>
            )} />
        )}

        {err ? <View style={{ padding: 20, gap: 10 }}><ErrorBox text={err} /><Btn label={t('retry')} kind="ghost" onPress={load} /></View> : null}
        {list === null ? <Loading /> : list.length === 0 && !err ? (
          <Empty title={t('noResults')} body={place ? undefined : t('setLocation')}><Btn label={t('setLocation')} onPress={() => router.push('/address')} /></Empty>
        ) : null}

        {sections.map((s) => (
          <View key={s.k} style={{ marginTop: 22 }}>
            <View style={{ paddingHorizontal: 20, marginBottom: 10 }}><SplitText text={s.title} size={20} /></View>
            <FlatList horizontal data={s.data} keyExtractor={(r) => s.k + r.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}
              renderItem={({ item, index }) => <FadeIn i={index}><RestaurantCard r={item} /></FadeIn>} />
          </View>
        ))}
        {list && list.length > 0 && (
          <View style={{ marginTop: 22, paddingHorizontal: 20, gap: 12 }}>
            <SplitText text={t('nearYou')} size={20} />
            {[...list].sort((a, b) => Number(b.delivers !== false) - Number(a.delivers !== false) || Number(a.distance_km) - Number(b.distance_km)).map((r, i) => <FadeIn key={r.id} i={i}><RestaurantCard r={r} wide /></FadeIn>)}
          </View>
        )}
      </ScrollView>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 12, left: 20, right: 20, transform: [{ translateY: toastY }], alignItems: 'center' }}>
        <View style={{ marginTop: 40, backgroundColor: colors.greenDeep, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
          <Txt weight="bold" color="#FFF">{toast}</Txt>
        </View>
      </Animated.View>
      {count > 0 && cart && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 12 }}>
          <Card style={{ padding: 8 }}><Btn label={`${t('viewCart')} · ${count} · ${cart.restaurant_name}`} onPress={() => router.push('/cart')} /></Card>
        </View>
      )}
    </SafeAreaView>
  )
}

/** A home banner: uploaded picture fills the card (text sits on a soft shade), otherwise the chosen colour. */
function Banner({ b, w, h }: { b: any; w: number; h: number }) {
  const { locale } = useI18n(), router = useRouter()
  const title = locale === 'ur' && b.title_ur ? b.title_ur : b.title
  const bg = /^#[0-9a-f]{3,8}$/i.test(b.bg_color ?? '') ? b.bg_color : colors.saffronTint
  const dark = /^#(1f1a17|16a34a|ff7a1a)$/i.test(bg)
  const body = (
    <View style={{ width: w, height: h, borderRadius: 20, overflow: 'hidden', backgroundColor: bg, justifyContent: 'center' }}>
      {!!b.image_url && <Image source={{ uri: b.image_url }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />}
      {!!b.image_url && <LinearGradient colors={['rgba(31,26,23,0.62)', 'rgba(31,26,23,0.05)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
      {!!title?.trim() && <View style={{ paddingHorizontal: 16, maxWidth: '78%' }}>
        <Txt size={16} weight="black" numberOfLines={1} color={b.image_url || dark ? '#FFF' : colors.ink}>{title.trim()}</Txt>
        {!!b.subtitle && <Txt size={13} numberOfLines={1} color={b.image_url || dark ? '#F3E6DA' : colors.inkSoft}>{b.subtitle}</Txt>}
      </View>}
    </View>
  )
  return b.deeplink ? <PressableScale onPress={() => router.push(b.deeplink)} accessibilityLabel={title}>{body}</PressableScale> : body
}
