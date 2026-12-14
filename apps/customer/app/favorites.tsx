import { BackButton, Empty, FadeIn, Loading, PressableScale, SplitText, colors, useI18n } from '@eon/native'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { RestaurantCard, type Disc } from '../src/RestaurantCard'
import { rpc, sb } from '../src/sb'
import { NAROWAL, useStore } from '../src/store'

export default function Favorites() {
  const { t } = useI18n(), router = useRouter(), { place } = useStore(), [list, setList] = useState<Disc[] | null>(null)
  useEffect(() => {
    const at = place ?? NAROWAL
    Promise.all([sb.from('favorites').select('restaurant_id'), rpc<Disc[]>('discover_restaurants', { p_lat: at.lat, p_lng: at.lng })]).then(([f, d]) => {
      const ids = new Set((f.data ?? []).map((x: any) => x.restaurant_id)); setList(d.filter((r) => ids.has(r.id)))
    }).catch(() => setList([]))
  }, [place])
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ gap: 12, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10 }}>
        <BackButton />
        <SplitText text={t('favorites')} size={22} />
      </View>
      {list === null ? <Loading /> : <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
        {list.length === 0 && <Empty title={t('emptyFavorites')} />}
        {list.map((r, i) => <FadeIn key={r.id} i={i}><RestaurantCard r={r} wide /></FadeIn>)}
      </ScrollView>}
    </SafeAreaView>
  )
}
