import { Btn, Card, Empty, FadeIn, Loading, PressableScale, ShinyText, SplitText, Txt, colors, useI18n, ErrorBox } from '@eon/native'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { ChevronDown, MapPin, Search, ShoppingBag, Sparkles, Wrench } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, FlatList, RefreshControl, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { RestaurantCard, type Disc } from '../../src/RestaurantCard'
import { errText, rpc, sb } from '../../src/sb'
import { NAROWAL, useStore } from '../../src/store'



export default function Home() {
  const { t } = useI18n(), router = useRouter(), { place, count, cart } = useStore()
  const [list, setList] = useState<Disc[] | null>(null), [banners, setBanners] = useState<any[]>([]), [err, setErr] = useState(''), [refreshing, setR] = useState(false)
  const at = place ?? NAROWAL
  const load = useCallback(async () => {
    setErr('')
    try {
      const [d, b] = await Promise.all([rpc<Disc[]>('discover_restaurants', { p_lat: at.lat, p_lng: at.lng }), sb.from('banners').select('*').eq('active', true).order('sort')])
      setList(d); setBanners(b.data ?? [])
    } catch (e) { setErr(errText(e)); setList((l) => l ?? []) }
  }, [at.lat, at.lng])
  useEffect(() => { load() }, [load])

  // Green "coming soon" toast that drops in from the top, then slides away.
  const toastY = useRef(new Animated.Value(-120)).current, [toast, setToast] = useState(''), toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  function notify(vertical: 'mart' | 'services') {
    setToast(`${t(vertical)} · ${t('comingSoon')}`)
    clearTimeout(toastTimer.current)
    Animated.spring(toastY, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 220 }).start()
    toastTimer.current = setTimeout(() => Animated.timing(toastY, { toValue: -120, duration: 260, useNativeDriver: true }).start(), 2200)
    sb.auth.getUser().then(({ data: u }) => u.user && sb.from('waitlist_interest').upsert({ user_id: u.user.id, vertical }, { onConflict: 'user_id,vertical', ignoreDuplicates: true }))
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
        <PressableScale onPress={() => router.push('/finder')} accessibilityLabel={t('finderButton')} style={{ marginHorizontal: 20, marginTop: 14 }}>
          <LinearGradient colors={[colors.ink, '#3A2C22']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ backgroundColor: colors.saffron, borderRadius: 14, padding: 10 }}><Sparkles size={22} color={colors.onSaffron} /></View>
            <View style={{ flex: 1 }}><Txt size={16} weight="bold" color="#FFF">{t('finderButton')}</Txt><Txt size={13} color="#E8D9CC">{t('finderButtonSub')}</Txt></View>
            <ShinyText>NEW</ShinyText>
          </LinearGradient>
        </PressableScale>

        {/* banners */}
        {banners.length > 0 && (
          <FlatList horizontal data={banners} keyExtractor={(b) => b.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20, marginTop: 16 }}
            renderItem={({ item, index }) => (
              <FadeIn i={index}><View style={{ width: 280, minHeight: 104, borderRadius: 20, padding: 16, backgroundColor: item.bg_color, justifyContent: 'center' }}>
                <Txt size={18} weight="black">{item.title}</Txt>{!!item.subtitle && <Txt size={13} color={colors.inkSoft}>{item.subtitle}</Txt>}
              </View></FadeIn>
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
