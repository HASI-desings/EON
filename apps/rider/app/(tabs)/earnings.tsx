import { Card, Chip, CountUp, FadeIn, SplitText, Txt, colors, useI18n } from '@eon/native'
import { formatRs } from '@eon/shared'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRider } from '../../src/useRider'

/** Earnings: per-delivery riders see their pay; salaried riders see delivery counts only. */
export default function Earnings() {
  const { t } = useI18n(), { rider, orders } = useRider(), [range, setRange] = useState<'today' | 'week' | 'month'>('today')
  const since = new Date(); since.setHours(0, 0, 0, 0)
  if (range === 'week') since.setDate(since.getDate() - 6)
  if (range === 'month') since.setDate(since.getDate() - 29)
  const done = orders.filter((o) => o.status === 'delivered' && new Date(o.delivered_at ?? o.placed_at) >= since)
  const perDelivery = rider?.pay_type === 'per_delivery'
  const pending = orders.filter((o) => o.status === 'delivered' && o.payment_method === 'cod' && o.cash_collected_at && !o.cash_handover_id)
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <SplitText text={t('earnings')} size={26} />
        <View style={{ flexDirection: 'row', gap: 8 }}>{(['today', 'week', 'month'] as const).map((r) => <Chip key={r} label={t(r)} on={range === r} onPress={() => setRange(r)} />)}</View>
        <FadeIn><Card style={{ backgroundColor: colors.ink, gap: 6 }}>
          <Txt color="#E8D9CC">{perDelivery ? t('earnings') : t('deliveries')}</Txt>
          {perDelivery ? <CountUp key={range} to={done.length * (rider?.per_delivery_rate ?? 0)} format={formatRs} color="#FFF" size={34} /> : <CountUp key={range} to={done.length} color="#FFF" size={34} />}
          {perDelivery && <Txt color="#E8D9CC">{done.length} {t('deliveries')} × {formatRs(rider?.per_delivery_rate ?? 0)}</Txt>}
        </Card></FadeIn>
        <FadeIn i={1}><Card style={{ gap: 6, backgroundColor: colors.sunshineTint }}>
          <Txt weight="bold">💵 {t('cashHandover')}</Txt>
          <CountUp to={pending.reduce((a, o) => a + o.total, 0)} format={formatRs} />
          <Txt size={13} color={colors.inkSoft}>{pending.length} COD {t('deliveries')}</Txt>
        </Card></FadeIn>
      </ScrollView>
    </SafeAreaView>
  )
}
