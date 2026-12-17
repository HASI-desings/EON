import { BackButton, Btn, Card, Chip, ErrorBox, FadeIn, Input, LiveMap, Loading, Orbit, PressableScale, SplitText, StatusPill, Txt, colors, useI18n, usePageTitle, ask, tell } from '@eon/native'
import { formatRs, parseEwkbPoint, pkTime, type LatLng } from '@eon/shared'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Check, MessageCircle, Phone, Star } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import Animated, { FadeIn as Appear, FadeInUp } from 'react-native-reanimated'
import { Linking, Modal, ScrollView, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { errText, fn, rpc, sb, getMe } from '../../src/sb'

const FLOW = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered'] as const

export default function Track() {
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>(), router = useRouter(), { t } = useI18n()
  const [o, setO] = useState<any>(null), [items, setItems] = useState<any[]>([]), [rider, setRider] = useState<any>(null)
  const [riderPos, setRiderPos] = useState<LatLng | null>(null), [restPos, setRestPos] = useState<LatLng | null>(null)
  const [thanks, setThanks] = useState(placed === '1'), [rate, setRate] = useState(false), [report, setReport] = useState(false), [reviewed, setReviewed] = useState(false)

  useEffect(() => {
    let alive = true
    const load = async () => {
      const { data } = await sb.from('orders').select('*').eq('id', id).single()
      if (!alive || !data) return
      setO(data)
      if (data.rider_id) rpc('get_order_rider', { p_order: id }).then(setRider).catch(() => {})
    }
    load()
    sb.from('order_items').select('*').eq('order_id', id).then(({ data }) => setItems(data ?? []))
    sb.from('reviews').select('id').eq('order_id', id).maybeSingle().then(({ data }) => setReviewed(!!data))
    sb.from('rider_locations').select('location').eq('order_id', id).order('recorded_at', { ascending: false }).limit(1).then(({ data }) => data?.[0] && setRiderPos(parseEwkbPoint(data[0].location)))
    const ch = sb.channel(`order-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` }, () => load())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'rider_locations', filter: `order_id=eq.${id}` }, (p: any) => setRiderPos(parseEwkbPoint(p.new.location)))
      .subscribe()
    const poll = setInterval(load, 20000) // realtime fallback on flaky 3G
    return () => { alive = false; clearInterval(poll); sb.removeChannel(ch) }
  }, [id])
  useEffect(() => {
    if (o?.restaurant_id) sb.from('restaurants').select('location, phone, name').eq('id', o.restaurant_id).single().then(({ data }) => { if (data) { setRestPos(parseEwkbPoint(data.location)); setO((x: any) => ({ ...x, _r: data })) } })
  }, [o?.restaurant_id])

  usePageTitle('order/[id]', id, o?.code ? `${t('orders')} · ${o.code}` : null)
  if (!o) return <SafeAreaView style={{ flex: 1 }}><Loading /></SafeAreaView>
  const step = FLOW.indexOf(o.status), ended = o.status === 'rejected' || o.status === 'cancelled'
  const moving = o.status === 'picked_up' || o.status === 'on_the_way'
  const eta = o.accepted_at && o.prep_time_min ? new Date(new Date(o.accepted_at).getTime() + (o.prep_time_min + Math.round(Number(o.distance_km) * 4) + 5) * 60000) : null

  async function cancel() {
    if (!(await ask({ title: t('cancelConfirm'), confirm: t('yes'), cancel: t('no'), danger: true }))) return
    try { await fn('update-status', { order_id: id, to: 'cancelled', note: 'customer_cancelled' }) } catch (e) { tell(t('somethingWrong'), errText(e)) }
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 }}>
        <BackButton fallback="/(tabs)/orders" />
        <View style={{ flex: 1, alignItems: 'flex-end', gap: 4 }}><Txt size={13} color={colors.inkSoft} numberOfLines={1}>{o.code} · {o._r?.name ?? ''}</Txt><View style={{ alignSelf: 'flex-end' }}><StatusPill status={o.status} label={t(`status_${o.status}` as any)} /></View></View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 0, gap: 14, paddingBottom: 60 }}>
        <FadeIn style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {!ended && o.status !== 'delivered' && <Orbit size={52} />}
          <View style={{ flex: 1 }}>
            <SplitText key={o.status} text={t(`trackTitle_${o.status}` as any)} size={22} />
            {eta && !ended && o.status !== 'delivered' && <Txt color={colors.inkSoft}>{t('eta')} {pkTime(eta.toISOString())}</Txt>}
            {o.scheduled_for && o.status === 'placed' && <Txt color={colors.inkSoft}>⏰ {pkTime(o.scheduled_for)}</Txt>}
            {ended && !!(o.reject_reason || o.cancel_reason) && <Txt color={colors.inkSoft}>{o.reject_reason || o.cancel_reason}</Txt>}
          </View>
        </FadeIn>

        {!ended && (
          <View style={{ flexDirection: 'row', gap: 4 }} accessibilityLabel={`${step + 1} / ${FLOW.length}`}>
            {FLOW.map((s, i) => <View key={s} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? (o.status === 'delivered' ? colors.green : colors.saffron) : colors.line }} />)}
          </View>
        )}

        {!ended && o.status !== 'delivered' && o.status !== 'placed' && <LiveMap restaurant={restPos} customer={parseEwkbPoint(o.delivery_location)} rider={riderPos} />}

        {rider && !ended && o.status !== 'delivered' && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.saffronTint, alignItems: 'center', justifyContent: 'center' }}><Txt weight="black" color={colors.saffronDeep}>{rider.full_name?.[0]}</Txt></View>
            <View style={{ flex: 1 }}><Txt weight="bold">{rider.full_name}</Txt><Txt size={13} color={colors.inkSoft}>{rider.bike_number}</Txt></View>
            <PressableScale onPress={() => Linking.openURL(`tel:${rider.phone}`)} accessibilityLabel={t('callRider')} style={{ padding: 12, backgroundColor: colors.greenTint, borderRadius: 14 }}><Phone size={20} color={colors.greenDeep} /></PressableScale>
            <PressableScale onPress={() => router.push(`/chat/${id}`)} accessibilityLabel={t('chatRider')} style={{ padding: 12, backgroundColor: colors.saffronTint, borderRadius: 14 }}><MessageCircle size={20} color={colors.saffronDeep} /></PressableScale>
          </Card>
        )}

        <Card style={{ gap: 8 }}>
          {items.map((i) => <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ flex: 1 }}>{i.qty}× {i.name}{i.variant_name ? ` (${i.variant_name})` : ''}</Txt><Txt>{formatRs(i.line_total)}</Txt></View>)}
          <View style={{ height: 1, backgroundColor: colors.line }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt weight="black">{t('total')} · {t('cod')}</Txt><Txt weight="black">{formatRs(o.total)}</Txt></View>
        </Card>

        {!!o._r?.phone && /\d{9,}/.test(String(o._r.phone).replace(/\D/g, '')) && <Btn kind="ghost" label={t('callRestaurant', { name: o._r.name })} icon={<Phone size={18} color={colors.ink} />} onPress={() => Linking.openURL(`tel:${o._r.phone}`)} />}
        {o.status === 'placed' && <Btn kind="danger" label={t('cancelOrder')} onPress={cancel} />}
        {o.status === 'delivered' && !reviewed && <Btn label={t('rateOrder')} onPress={() => setRate(true)} icon={<Star size={18} color={colors.onSaffron} />} />}
        {(o.status === 'delivered' || ended) && <Btn kind="ghost" label={t('reportIssue')} onPress={() => setReport(true)} />}
      </ScrollView>
      <Thanks open={thanks} code={o.code} restaurant={o._r?.name ?? ''} onClose={() => { setThanks(false); router.setParams({ placed: undefined }) }} />
      {rate && <Rate orderId={id} hasRider={!!o.rider_id} onDone={() => { setRate(false); setReviewed(true) }} />}
      {report && <Report orderId={id} onClose={() => setReport(false)} />}
    </SafeAreaView>
  )
}

/** Bottom sheet. The title sits in a fixed header (never scrolls or slides off the top), the sheet keeps clear
 *  of the status bar / notch, and long content scrolls inside. */
function Sheet({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(31,26,23,0.45)', paddingTop: insets.top + 48 }}>
        <PressableScale onPress={onClose} accessibilityLabel="close" style={{ flex: 1 }}><View /></PressableScale>
        <View style={{ maxHeight: '100%', backgroundColor: colors.canvas, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: insets.bottom + 12 }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line }} /></View>
          <Txt size={20} weight="black" style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 }}>{title}</Txt>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 8, gap: 14 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </View>
    </Modal>
  )
}

function Stars({ v, set, label }: { v: number; set: (n: number) => void; label: string }) {
  return (
    <View style={{ gap: 6 }}><Txt weight="bold">{label}</Txt>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[1, 2, 3, 4, 5].map((n) => <PressableScale key={n} onPress={() => set(n)} accessibilityLabel={`${n}`} style={{ padding: 4 }}><Star size={34} color="#B7791F" fill={n <= v ? colors.sunshine : 'transparent'} /></PressableScale>)}</View>
    </View>
  )
}
function Rate({ orderId, hasRider, onDone }: { orderId: string; hasRider: boolean; onDone: () => void }) {
  const { t } = useI18n(), router = useRouter(), [food, setFood] = useState(0), [rid, setRid] = useState(0), [comment, setComment] = useState(''), [tags, setTags] = useState<string[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const TAGS = ['Tasty', 'Hot & fresh', 'Good portion', 'Well packed', 'Value for money']
  async function submit() {
    setBusy(true); setErr('')
    try { await rpc('submit_review', { p: { order_id: orderId, food_rating: food, rider_rating: hasRider && rid ? rid : '', tags, comment } }); onDone(); router.replace('/(tabs)'); tell(t('thanks')) }
    catch (e) { setErr(errText(e)) } finally { setBusy(false) }
  }
  return (
    <Sheet title={t('rateOrder')} onClose={onDone}>
        <Stars v={food} set={setFood} label={t('rateFood')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TAGS.map((x) => <Chip key={x} label={x} on={tags.includes(x)} color={colors.green} onPress={() => setTags((s) => (s.includes(x) ? s.filter((y) => y !== x) : [...s, x]))} />)}</View>
        {hasRider && <Stars v={rid} set={setRid} label={t('rateRider')} />}
        <Input label={t('comment')} value={comment} onChangeText={setComment} multiline maxLength={500} />
        {!!err && <ErrorBox text={err} />}
        <Btn label={t('submit')} onPress={submit} loading={busy} disabled={!food} icon={<Check size={18} color={colors.onSaffron} />} />
    </Sheet>
  )
}
function Report({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { t } = useI18n(), [cat, setCat] = useState('missing_item'), [desc, setDesc] = useState(''), [err, setErr] = useState('')
  const CATS = { missing_item: 'Missing item', wrong_item: 'Wrong item', late: 'Very late', quality: 'Food quality', rider: 'Rider behaviour', other: 'Other' }
  async function send() {
    const { data: u } = await getMe()
    const { error } = await sb.from('complaints').insert({ order_id: orderId, customer_id: u.user!.id, category: cat, description: desc.trim() })
    if (error) return setErr(error.message)
    tell(t('issueSent')); onClose()
  }
  return (
    <Sheet title={t('reportIssue')} onClose={onClose}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{Object.entries(CATS).map(([k, v]) => <Chip key={k} label={v} on={cat === k} onPress={() => setCat(k)} />)}</View>
      <Input label={t('comment')} value={desc} onChangeText={setDesc} multiline maxLength={1000} />
      {!!err && <ErrorBox text={err} />}
      <Btn label={t('submit')} onPress={send} disabled={desc.trim().length < 5} />
    </Sheet>
  )
}

/** Thank-you message box shown right after checkout: fades in calmly (no zoom, no bounce). */
function Thanks({ open, code, restaurant, onClose }: { open: boolean; code: string; restaurant: string; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(31,26,23,0.5)', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <Animated.View entering={FadeInUp.duration(260).withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })} style={{ width: '100%', maxWidth: 380, backgroundColor: colors.surface, borderRadius: 28, padding: 26, alignItems: 'center', gap: 12,
          shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 12 }}>
          <Animated.View entering={Appear.delay(120).duration(260)} style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: colors.greenTint, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}><Check size={34} color="#FFF" strokeWidth={3} /></View>
          </Animated.View>
          <Txt size={22} weight="black" center>{t('thanksTitle')}</Txt>
          <Txt color={colors.inkSoft} center>{t('thanksBody', { restaurant, code })}</Txt>
          <View style={{ backgroundColor: colors.saffronTint, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}><Txt weight="black" color={colors.saffronDeep}>{code} · {t('cod')}</Txt></View>
          <Btn style={{ alignSelf: 'stretch', marginTop: 6 }} label={t('gotIt')} onPress={onClose} />
        </Animated.View>
      </View>
    </Modal>
  )
}
