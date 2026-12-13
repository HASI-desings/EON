import { Btn, Card, Empty, FadeIn, Loading, PressableScale, SplitText, StatusPill, Txt, colors, useI18n } from '@eon/native'
import { formatRs, pkDate, pkTime } from '@eon/shared'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { FlatList, RefreshControl, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { sb } from '../../src/sb'
import { useStore } from '../../src/store'

const LIVE = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way']

export default function Orders() {
  const { t } = useI18n(), router = useRouter(), { add, clear } = useStore()
  const [list, setList] = useState<any[] | null>(null), [refreshing, setR] = useState(false)
  const load = useCallback(async () => {
    const { data } = await sb.from('orders').select('id, code, status, total, placed_at, restaurant_id, restaurants(name, min_order), order_items(item_id, name, variant_name, qty, unit_price, addons)').order('placed_at', { ascending: false }).limit(50)
    setList(data ?? [])
  }, [])
  useFocusEffect(useCallback(() => { load() }, [load]))

  async function reorder(o: any) {
    clear()
    const ids = o.order_items.map((i: any) => i.item_id).filter(Boolean)
    const { data: items } = await sb.from('menu_items').select('id, in_stock, item_variants(id, name)').in('id', ids)
    const by = new Map((items ?? []).map((i: any) => [i.id, i]))
    for (const l of o.order_items) {
      const it: any = by.get(l.item_id); if (!it?.in_stock) continue
      const v = it.item_variants?.find((x: any) => x.name === l.variant_name)
      const addons = (l.addons ?? []).map((a: any) => ({ id: a.id, name: a.name, price: a.price, qty: a.qty }))
      const unit = l.unit_price - addons.reduce((s: number, a: any) => s + a.price * a.qty, 0)
      add({ id: o.restaurant_id, name: o.restaurants?.name ?? '', min_order: o.restaurants?.min_order ?? 0 }, { item_id: l.item_id, name: l.name, variant_id: v?.id ?? null, variant_name: l.variant_name, unit, addons, qty: l.qty })
    }
    router.push('/cart')
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <View style={{ padding: 20, paddingBottom: 8 }}><SplitText text={t('orders')} size={28} /></View>
      {list === null ? <Loading /> : (
        <FlatList data={list} keyExtractor={(o) => o.id} contentContainerStyle={{ padding: 20, gap: 12 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setR(true); await load(); setR(false) }} tintColor={colors.saffron} />}
          ListEmptyComponent={<Empty title={t('emptyOrders')}><Btn label={t('food')} onPress={() => router.push('/(tabs)')} /></Empty>}
          renderItem={({ item: o, index }) => (
            <FadeIn i={index}>
              <PressableScale onPress={() => router.push(`/order/${o.id}`)} accessibilityLabel={o.code}>
                <Card style={{ gap: 8, borderColor: LIVE.includes(o.status) ? colors.saffron : '#F3E9DE' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Txt size={16} weight="bold" style={{ flex: 1 }}>{o.restaurants?.name}</Txt>
                    <StatusPill status={o.status} label={t(`status_${o.status}` as any)} />
                  </View>
                  <Txt size={13} color={colors.inkSoft} numberOfLines={1}>{o.order_items.map((i: any) => `${i.qty}× ${i.name}`).join(', ')}</Txt>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Txt size={13} color={colors.inkSoft}>{o.code} · {pkDate(o.placed_at)} {pkTime(o.placed_at)}</Txt>
                    <Txt weight="bold">{formatRs(o.total)}</Txt>
                  </View>
                  {o.status === 'delivered' && <Btn kind="ghost" label={t('reorder')} onPress={() => reorder(o)} />}
                </Card>
              </PressableScale>
            </FadeIn>
          )} />
      )}
    </SafeAreaView>
  )
}
