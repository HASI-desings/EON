import { Card, Empty, FadeIn, SplitText, StatusPill, Txt, colors, useI18n } from '@eon/native'
import { formatRs, pkDate, pkTime } from '@eon/shared'
import { FlatList, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRider } from '../../src/useRider'

export default function Completed() {
  const { t } = useI18n(), { orders, reload } = useRider()
  const done = orders.filter((o) => ['delivered', 'cancelled', 'rejected'].includes(o.status))
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <View style={{ padding: 20, paddingBottom: 6 }}><SplitText text={t('completed')} size={26} /></View>
      <FlatList data={done} keyExtractor={(o) => o.id} onRefresh={reload} refreshing={false} contentContainerStyle={{ padding: 20, gap: 10 }} ListEmptyComponent={<Empty title={t('emptyOrders')} />}
        renderItem={({ item: o, index }) => (
          <FadeIn i={index}><Card style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt weight="bold">{o.code}</Txt><StatusPill status={o.status} label={t(`status_${o.status}` as any)} /></View>
            <Txt size={13} color={colors.inkSoft}>{o.customer_name} · {o.delivery_area || o.delivery_line}</Txt>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt size={13} color={colors.inkSoft}>{pkDate(o.delivered_at ?? o.placed_at)} {pkTime(o.delivered_at ?? o.placed_at)}</Txt><Txt weight="bold">{formatRs(o.total)}</Txt></View>
          </Card></FadeIn>
        )} />
    </SafeAreaView>
  )
}
