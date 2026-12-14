import { PressableScale, Txt, colors, useI18n } from '@eon/native'
import { formatRs } from '@eon/shared'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { Bike, Clock, Star } from 'lucide-react-native'
import { View } from 'react-native'

export type Disc = { id: string; name: string; name_ur: string | null; cover_url: string | null; cuisines: string[]; rating_avg: number; rating_count: number; distance_km: number; eta_min: number; delivery_fee: number; min_order: number; is_open: boolean; is_busy: boolean; accepting: boolean; is_featured: boolean; has_deal: boolean; ordered_before: boolean; delivers?: boolean }

/** Placeholder art when a restaurant has no cover yet: a warm gradient with its initial. */
export function Cover({ uri, name, h = 140 }: { uri: string | null; name: string; h?: number }) {
  if (uri) return <Image source={{ uri }} style={{ height: h, width: '100%' }} contentFit="cover" transition={180} />
  return (
    <LinearGradient colors={[colors.saffron, '#FFB168']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: h, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={h / 2.6} weight="black" color={colors.onSaffron}>{name.slice(0, 1)}</Txt>
    </LinearGradient>
  )
}

export function RestaurantCard({ r, wide }: { r: Disc; wide?: boolean }) {
  const router = useRouter(), { t, locale } = useI18n()
  const closed = !r.accepting, far = r.delivers === false
  return (
    <PressableScale onPress={() => router.push(`/restaurant/${r.id}`)} accessibilityLabel={r.name}
      style={{ width: wide ? '100%' : 260, backgroundColor: colors.surface, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#F3E9DE' }}>
      <View style={{ opacity: closed || far ? 0.55 : 1 }}><Cover uri={r.cover_url} name={r.name} /></View>
      <View style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 }}>
        {r.has_deal && <View style={{ backgroundColor: colors.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}><Txt size={11} weight="bold" color="#FFD9BF">% {t('deals')}</Txt></View>}
        {closed && <View style={{ backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}><Txt size={11} weight="bold">⊘ {r.is_open ? t('busy') : t('closed')}</Txt></View>}
        {far && <View style={{ backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}><Txt size={11} weight="bold">📍 {t('tooFar')}</Txt></View>}
      </View>
      <View style={{ padding: 12, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt size={16} weight="bold" numberOfLines={1} style={{ flex: 1 }}>{locale === 'ur' && r.name_ur ? r.name_ur : r.name}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.sunshineTint, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
            <Star size={13} color="#B7791F" fill={colors.sunshine} /><Txt size={12} weight="bold">{Number(r.rating_avg).toFixed(1)}</Txt>
          </View>
        </View>
        <Txt size={13} color={colors.inkSoft} numberOfLines={1}>{r.cuisines.join(' · ')}</Txt>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 2 }}>
          <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Clock size={14} color={colors.inkSoft} /><Txt size={13} color={colors.inkSoft}>{r.eta_min} {t('min')}</Txt></View>
          <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Bike size={14} color={colors.inkSoft} /><Txt size={13} color={r.delivery_fee === 0 ? colors.greenDeep : colors.inkSoft}>{r.delivery_fee === 0 ? t('freeDelivery') : formatRs(r.delivery_fee)}</Txt></View>
        </View>
      </View>
    </PressableScale>
  )
}
