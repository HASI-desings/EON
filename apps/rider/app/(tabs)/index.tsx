import { Btn, Card, Empty, ErrorBox, FadeIn, LiveMap, Loading, Orbit, PressableScale, SplitText, StatusPill, Txt, colors, useI18n } from '@eon/native'
import { formatRs, parseEwkbPoint, pkTime } from '@eon/shared'
import * as Haptics from 'expo-haptics'
import { MapPin, MessageCircle, Navigation, Phone } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { Alert, Linking, Modal, RefreshControl, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, fn } from '../../src/sb'
import { startTracking, stopTracking } from '../../src/tracker'
import { useRider } from '../../src/useRider'
import { Chat } from '../../src/Chat'

const ACTIVE = ['accepted', 'preparing', 'ready', 'picked_up', 'on_the_way']

export default function Active() {
  const { t } = useI18n(), { rider, orders, loading, reload } = useRider()
  const [busy, setBusy] = useState(''), [err, setErr] = useState(''), [chat, setChat] = useState<string | null>(null), [locOk, setLocOk] = useState(true)
  const active = orders.filter((o) => ACTIVE.includes(o.status))
  const moving = active.filter((o) => o.status === 'picked_up' || o.status === 'on_the_way')
  const seen = useRef<Set<string>>(new Set())

  // new assignment → haptic buzz
  useEffect(() => {
    const fresh = active.filter((o) => !seen.current.has(o.id))
    if (seen.current.size && fresh.length) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {})
    active.forEach((o) => seen.current.add(o.id))
  }, [active.map((o) => o.id).join()])
  // location sharing only while carrying an order
  useEffect(() => {
    if (rider && moving.length) startTracking(rider.id, moving.map((o) => o.id)).then(setLocOk)
    else stopTracking()
  }, [rider?.id, moving.map((o) => o.id).join()])

  async function move(o: any, to: string) {
    const go = async () => {
      setBusy(o.id); setErr('')
      try { await fn('update-status', { order_id: o.id, to }); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); await reload() }
      catch (e) { setErr(errText(e)) } finally { setBusy('') }
    }
    if (to === 'delivered' && o.payment_method === 'cod') Alert.alert(t('confirmCash'), t('cashCollected', { amount: formatRs(o.total) }), [{ text: t('cancel'), style: 'cancel' }, { text: t('confirm'), onPress: go }])
    else go()
  }

  if (loading) return <SafeAreaView style={{ flex: 1 }}><Loading /></SafeAreaView>
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 60 }} refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.saffron} />}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Orbit size={40} spin={moving.length > 0} />
          <View style={{ flex: 1 }}><SplitText text={`${t('activeOrders')} · ${active.length}`} size={24} /><Txt size={13} color={colors.inkSoft}>{rider?.restaurants?.name}</Txt></View>
        </View>
        {moving.length > 0 && <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: locOk ? colors.greenTint : colors.coralTint, borderRadius: 14, padding: 10 }}>
          <MapPin size={16} color={locOk ? colors.greenDeep : '#8E1B1F'} /><Txt size={13} color={locOk ? colors.greenDeep : '#8E1B1F'} style={{ flex: 1 }}>{locOk ? '● Live location on — ' + t('locationWhy') : t('allowLocation')}</Txt>
        </View>}
        {!!err && <ErrorBox text={err} />}
        {active.length === 0 && <Empty title={t('noActive')} />}
        {active.map((o, i) => {
          const dest = parseEwkbPoint(o.delivery_location), rest = parseEwkbPoint(rider?.restaurants?.location)
          const next = o.status === 'ready' ? ['picked_up', t('pickedUp')] : o.status === 'picked_up' ? ['on_the_way', t('onTheWay')] : o.status === 'on_the_way' ? ['delivered', t('markDelivered')] : null
          return (
            <FadeIn key={o.id} i={i}>
              <Card style={{ gap: 10, borderColor: colors.saffron }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Txt size={17} weight="black">{o.code}</Txt><StatusPill status={o.status} label={t(`status_${o.status}` as any)} />
                </View>
                <Txt weight="bold">{o.customer_name}</Txt>
                <Txt color={colors.inkSoft}>{o.delivery_line}{o.delivery_landmark ? ` · ${o.delivery_landmark}` : ''}{o.delivery_area ? ` · ${o.delivery_area}` : ''}</Txt>
                <Txt size={13} color={colors.inkSoft}>{o.order_items.map((x: any) => `${x.qty}× ${x.name}`).join(', ')}</Txt>
                {!!o.note_rider && <Txt size={13} weight="bold" color={colors.saffronDeep}>📝 {o.note_rider}</Txt>}
                {(o.status === 'picked_up' || o.status === 'on_the_way') && <LiveMap restaurant={rest} customer={dest} height={180} />}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.sunshineTint, borderRadius: 14, padding: 12 }}>
                  <Txt weight="bold">{t('amountToCollect')} ({o.payment_method.toUpperCase()})</Txt><Txt weight="black" size={18}>{formatRs(o.payment_method === 'cod' ? o.total : 0)}</Txt>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {dest && <PressableScale onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}&travelmode=driving`)} accessibilityLabel={t('navigate')} style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: colors.blueTint, borderRadius: 14 }}><Navigation size={18} color={colors.blue} /><Txt weight="bold" color={colors.blue}>{t('navigate')}</Txt></PressableScale>}
                  <PressableScale onPress={() => Linking.openURL(`tel:${o.customer_phone}`)} accessibilityLabel={t('callCustomer')} style={{ padding: 12, backgroundColor: colors.greenTint, borderRadius: 14 }}><Phone size={20} color={colors.greenDeep} /></PressableScale>
                  <PressableScale onPress={() => setChat(o.id)} accessibilityLabel={t('chat')} style={{ padding: 12, backgroundColor: colors.saffronTint, borderRadius: 14 }}><MessageCircle size={20} color={colors.saffronDeep} /></PressableScale>
                </View>
                {next ? <Btn kind={next[0] === 'delivered' ? 'green' : 'primary'} label={next[1]} loading={busy === o.id} onPress={() => move(o, next[0])} />
                  : <Txt size={13} color={colors.inkSoft} center>⏳ {t(`trackTitle_${o.status}` as any)} {o.accepted_at ? `· ${pkTime(o.accepted_at)}` : ''}</Txt>}
              </Card>
            </FadeIn>
          )
        })}
      </ScrollView>
      <Modal visible={!!chat} transparent animationType="slide" onRequestClose={() => setChat(null)}>{chat && <Chat orderId={chat} onClose={() => setChat(null)} />}</Modal>
    </SafeAreaView>
  )
}
