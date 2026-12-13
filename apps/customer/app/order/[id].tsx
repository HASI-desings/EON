import { Btn, Card, Chip, ErrorBox, FadeIn, Input, LiveMap, Loading, Orbit, PressableScale, SplitText, StatusPill, Txt, colors, useI18n } from '@eon/native'
import { formatRs, parseEwkbPoint, pkTime, type LatLng } from '@eon/shared'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, Check, MessageCircle, Phone, Send, Star } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { Alert, Linking, Modal, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, fn, rpc, sb } from '../../src/sb'

const FLOW = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered'] as const

export default function Track() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), { t } = useI18n()
  const [o, setO] = useState<any>(null), [items, setItems] = useState<any[]>([]), [rider, setRider] = useState<any>(null)
  const [riderPos, setRiderPos] = useState<LatLng | null>(null), [restPos, setRestPos] = useState<LatLng | null>(null)
  const [chat, setChat] = useState<'restaurant' | 'rider' | null>(null), [rate, setRate] = useState(false), [report, setReport] = useState(false), [reviewed, setReviewed] = useState(false)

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

  if (!o) return <SafeAreaView style={{ flex: 1 }}><Loading /></SafeAreaView>
  const step = FLOW.indexOf(o.status), ended = o.status === 'rejected' || o.status === 'cancelled'
  const moving = o.status === 'picked_up' || o.status === 'on_the_way'
  const eta = o.accepted_at && o.prep_time_min ? new Date(new Date(o.accepted_at).getTime() + (o.prep_time_min + Math.round(Number(o.distance_km) * 4) + 5) * 60000) : null

  async function cancel() {
    Alert.alert(t('cancelConfirm'), '', [{ text: t('no'), style: 'cancel' }, { text: t('yes'), style: 'destructive', onPress: async () => {
      try { await fn('update-status', { order_id: id, to: 'cancelled', note: 'customer_cancelled' }) } catch (e) { Alert.alert(t('somethingWrong'), errText(e)) }
    } }])
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 }}>
        <PressableScale onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/orders'))} accessibilityLabel={t('back')} style={{ padding: 10 }}><ArrowLeft color={colors.ink} /></PressableScale>
        <View style={{ flex: 1 }}><Txt size={13} color={colors.inkSoft}>{o.code} · {o._r?.name ?? ''}</Txt><StatusPill status={o.status} label={t(`status_${o.status}` as any)} /></View>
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

        {(moving || o.status === 'ready') && <LiveMap restaurant={restPos} customer={parseEwkbPoint(o.delivery_location)} rider={riderPos} />}

        {rider && !ended && o.status !== 'delivered' && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.saffronTint, alignItems: 'center', justifyContent: 'center' }}><Txt weight="black" color={colors.saffronDeep}>{rider.full_name?.[0]}</Txt></View>
            <View style={{ flex: 1 }}><Txt weight="bold">{rider.full_name}</Txt><Txt size={13} color={colors.inkSoft}>{rider.bike_number}</Txt></View>
            <PressableScale onPress={() => Linking.openURL(`tel:${rider.phone}`)} accessibilityLabel={t('callRider')} style={{ padding: 12, backgroundColor: colors.greenTint, borderRadius: 14 }}><Phone size={20} color={colors.greenDeep} /></PressableScale>
            <PressableScale onPress={() => setChat('rider')} accessibilityLabel={t('chatRider')} style={{ padding: 12, backgroundColor: colors.saffronTint, borderRadius: 14 }}><MessageCircle size={20} color={colors.saffronDeep} /></PressableScale>
          </Card>
        )}

        <Card style={{ gap: 8 }}>
          {items.map((i) => <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt style={{ flex: 1 }}>{i.qty}× {i.name}{i.variant_name ? ` (${i.variant_name})` : ''}</Txt><Txt>{formatRs(i.line_total)}</Txt></View>)}
          <View style={{ height: 1, backgroundColor: colors.line }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt weight="black">{t('total')} · {t('cod')}</Txt><Txt weight="black">{formatRs(o.total)}</Txt></View>
        </Card>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn style={{ flex: 1 }} kind="ghost" label={t('chatRestaurant')} onPress={() => setChat('restaurant')} />
          {o._r?.phone && <Btn kind="ghost" label="📞" onPress={() => Linking.openURL(`tel:${o._r.phone}`)} />}
        </View>
        {o.status === 'placed' && <Btn kind="danger" label={t('cancelOrder')} onPress={cancel} />}
        {o.status === 'delivered' && !reviewed && <Btn label={t('rateOrder')} onPress={() => setRate(true)} icon={<Star size={18} color={colors.onSaffron} />} />}
        {(o.status === 'delivered' || ended) && <Btn kind="ghost" label={t('reportIssue')} onPress={() => setReport(true)} />}
      </ScrollView>
      {chat && <Chat orderId={id} thread={chat} onClose={() => setChat(null)} />}
      {rate && <Rate orderId={id} hasRider={!!o.rider_id} onDone={() => { setRate(false); setReviewed(true) }} />}
      {report && <Report orderId={id} onClose={() => setReport(false)} />}
    </SafeAreaView>
  )
}

function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <PressableScale onPress={onClose} accessibilityLabel="close" style={{ flex: 1, backgroundColor: 'rgba(31,26,23,0.45)' }}><View /></PressableScale>
      <View style={{ maxHeight: '80%', backgroundColor: colors.canvas, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 }}>{children}</View>
    </Modal>
  )
}

function Chat({ orderId, thread, onClose }: { orderId: string; thread: 'restaurant' | 'rider'; onClose: () => void }) {
  const { t } = useI18n(), [msgs, setMsgs] = useState<any[]>([]), [body, setBody] = useState(''), [me, setMe] = useState(''), ref = useRef<any>(null)
  useEffect(() => {
    sb.auth.getUser().then(({ data }) => setMe(data.user?.id ?? ''))
    sb.from('order_messages').select('*').eq('order_id', orderId).eq('thread', thread).order('created_at').then(({ data }) => setMsgs(data ?? []))
    const ch = sb.channel(`chat-${orderId}-${thread}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_messages', filter: `order_id=eq.${orderId}` }, (p: any) => { if (p.new.thread === thread) setMsgs((m) => (m.some((x) => x.id === p.new.id) ? m : [...m, p.new])) }).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [orderId, thread])
  async function send() {
    const text = body.trim(); if (!text) return
    setBody('')
    const { data } = await sb.from('order_messages').insert({ order_id: orderId, thread, sender_id: me, sender_role: 'customer', body: text }).select().single()
    if (data) setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]))
  }
  return (
    <Sheet onClose={onClose}>
      <Txt size={18} weight="black">{thread === 'rider' ? t('chatRider') : t('chatRestaurant')}</Txt>
      <ScrollView ref={ref} style={{ maxHeight: 360 }} contentContainerStyle={{ gap: 8 }} onContentSizeChange={() => ref.current?.scrollToEnd()}>
        {msgs.map((m) => (
          <View key={m.id} style={{ alignSelf: m.sender_id === me ? 'flex-end' : 'flex-start', backgroundColor: m.sender_id === me ? colors.saffronTint : colors.surface, borderRadius: 16, padding: 10, maxWidth: '80%' }}>
            <Txt size={14}>{m.body}</Txt><Txt size={11} color={colors.inkSoft}>{pkTime(m.created_at)}</Txt>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1 }}><Input value={body} onChangeText={setBody} placeholder={t('typeMessage')} maxLength={1000} onSubmitEditing={send} /></View>
        <PressableScale onPress={send} accessibilityLabel={t('send')} style={{ padding: 14, backgroundColor: colors.saffron, borderRadius: 16 }}><Send size={20} color={colors.onSaffron} /></PressableScale>
      </View>
    </Sheet>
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
  const { t } = useI18n(), [food, setFood] = useState(0), [rid, setRid] = useState(0), [comment, setComment] = useState(''), [tags, setTags] = useState<string[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const TAGS = ['Tasty', 'Hot & fresh', 'Good portion', 'Well packed', 'Value for money']
  async function submit() {
    setBusy(true); setErr('')
    try { await rpc('submit_review', { p: { order_id: orderId, food_rating: food, rider_rating: hasRider && rid ? rid : '', tags, comment } }); Alert.alert(t('thanks')); onDone() }
    catch (e) { setErr(errText(e)) } finally { setBusy(false) }
  }
  return (
    <Sheet onClose={onDone}>
      <ScrollView contentContainerStyle={{ gap: 14 }}>
        <Txt size={20} weight="black">{t('rateOrder')}</Txt>
        <Stars v={food} set={setFood} label={t('rateFood')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TAGS.map((x) => <Chip key={x} label={x} on={tags.includes(x)} color={colors.green} onPress={() => setTags((s) => (s.includes(x) ? s.filter((y) => y !== x) : [...s, x]))} />)}</View>
        {hasRider && <Stars v={rid} set={setRid} label={t('rateRider')} />}
        <Input label={t('comment')} value={comment} onChangeText={setComment} multiline maxLength={500} />
        {!!err && <ErrorBox text={err} />}
        <Btn label={t('submit')} onPress={submit} loading={busy} disabled={!food} icon={<Check size={18} color={colors.onSaffron} />} />
      </ScrollView>
    </Sheet>
  )
}
function Report({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { t } = useI18n(), [cat, setCat] = useState('missing_item'), [desc, setDesc] = useState(''), [err, setErr] = useState('')
  const CATS = { missing_item: 'Missing item', wrong_item: 'Wrong item', late: 'Very late', quality: 'Food quality', rider: 'Rider behaviour', other: 'Other' }
  async function send() {
    const { data: u } = await sb.auth.getUser()
    const { error } = await sb.from('complaints').insert({ order_id: orderId, customer_id: u.user!.id, category: cat, description: desc.trim() })
    if (error) return setErr(error.message)
    Alert.alert(t('issueSent')); onClose()
  }
  return (
    <Sheet onClose={onClose}>
      <Txt size={20} weight="black">{t('reportIssue')}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{Object.entries(CATS).map(([k, v]) => <Chip key={k} label={v} on={cat === k} onPress={() => setCat(k)} />)}</View>
      <Input label={t('comment')} value={desc} onChangeText={setDesc} multiline maxLength={1000} />
      {!!err && <ErrorBox text={err} />}
      <Btn label={t('submit')} onPress={send} disabled={desc.trim().length < 5} />
    </Sheet>
  )
}
