import { BackButton, Btn, Card, CountUp, ErrorBox, FadeIn, Loading, Txt, colors, useI18n } from '@eon/native'
import { formatRs } from '@eon/shared'
import * as Haptics from 'expo-haptics'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Banknote, Check, CircleAlert } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, fn } from '../../src/sb'
import { useRider } from '../../src/useRider'

/** Hand-over moment: the rider confirms the cash is in hand, which marks the order delivered. */
export default function CollectCash() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), { t } = useI18n(), { orders, loading, reload } = useRider()
  const o = orders.find((x) => x.id === id)
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState(false)

  useEffect(() => { if (done) { const tm = setTimeout(() => router.back(), 1600); return () => clearTimeout(tm) } }, [done, router])

  if (!o) return <SafeAreaView style={{ flex: 1, padding: 16 }}><BackButton />{loading && <Loading />}</SafeAreaView>
  const amount = o.payment_method === 'cod' ? o.total : 0

  async function confirm() {
    setBusy(true); setErr('')
    try {
      await fn('update-status', { order_id: o.id, to: 'delivered' })
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
      setDone(true); reload()
    } catch (e) { setErr(errText(e)) } finally { setBusy(false) }
  }

  if (done) return (
    <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 16 }}>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: colors.greenTint, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}><Check size={46} color="#FFF" strokeWidth={3} /></View>
      </Animated.View>
      <Txt size={24} weight="black" center>{t('cashDone')}</Txt>
      <Txt color={colors.inkSoft} center>{o.code} · {formatRs(amount)}</Txt>
    </SafeAreaView>
  )

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 6 }}><BackButton /></View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>
        <FadeIn style={{ gap: 4 }}>
          <Txt size={13} weight="bold" color={colors.saffronDeep}>{t('cashTitle').toUpperCase()} · {o.code}</Txt>
          <Txt size={24} weight="black">{t('cashAsk', { name: o.customer_name || t('yourCustomer') })}</Txt>
        </FadeIn>

        <FadeIn i={1}><View style={{ backgroundColor: colors.ink, borderRadius: 28, padding: 24, gap: 8, alignItems: 'center' }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}><Banknote size={28} color="#FFD9BF" /></View>
          <CountUp to={amount} format={formatRs} color="#FFF" size={44} />
          <Txt color="#E8D9CC">{t('cod')}</Txt>
        </View></FadeIn>

        <FadeIn i={2}><Card style={{ gap: 8 }}>
          <Txt weight="bold">{o.customer_name}</Txt>
          <Txt size={14} color={colors.inkSoft}>{o.delivery_line}{o.delivery_landmark ? ` · ${o.delivery_landmark}` : ''}</Txt>
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 4 }} />
          {o.order_items.map((x: any, i: number) => <Txt key={i} size={14}>{x.qty}× {x.name}{x.variant_name ? ` (${x.variant_name})` : ''}</Txt>)}
        </Card></FadeIn>

        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.sunshineTint, borderRadius: 16, padding: 14 }}>
          <CircleAlert size={18} color="#6B4A00" /><Txt size={13} color="#6B4A00" style={{ flex: 1 }}>{t('cashNote')}</Txt>
        </View>
        {!!err && <ErrorBox text={err} />}
        <Btn kind="green" label={t('cashConfirm', { amount: formatRs(amount) })} loading={busy} onPress={confirm} icon={<Check size={20} color="#06210F" />} style={{ minHeight: 60 }} />
      </ScrollView>
    </SafeAreaView>
  )
}
