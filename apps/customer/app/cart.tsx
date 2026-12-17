import { BackButton, Btn, Card, Chip, ErrorBox, FadeIn, Input, PressableScale, SplitText, Txt, ask, colors, useI18n, Empty } from '@eon/native'
import { formatRs, priceOrder, type FeeSettings, type Promo } from '@eon/shared'
import { useRouter } from 'expo-router'
import { Banknote, MapPin, Minus, Plus, Trash2 } from 'lucide-react-native'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, Switch, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, fn, rpc, sb, getMe } from '../src/sb'
import { lineTotal, useStore } from '../src/store'

const SLOTS = [0, 60, 120, 180] // minutes from now; 0 = deliver now

export default function CartScreen() {
  const { t } = useI18n(), router = useRouter(), { cart, place, setQty, clear } = useStore()
  const [fees, setFees] = useState<FeeSettings | null>(null), [km, setKm] = useState(0), [free, setFree] = useState(false), [credit, setCredit] = useState(0)
  const [code, setCode] = useState(''), [promo, setPromo] = useState<(Promo & { code: string }) | null>(null), [promoErr, setPromoErr] = useState('')
  const [useCredit, setUseCredit] = useState(false), [noteR, setNoteR] = useState(''), [noteD, setNoteD] = useState(''), [slot, setSlot] = useState(0)
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const idem = useRef(`${Date.now()}-${Math.random().toString(36).slice(2, 10)}`) // one key per checkout = no double orders

  useEffect(() => {
    sb.from('fee_settings').select('*').eq('id', 1).single().then(({ data }) => data && setFees({ ...(data as any), delivery_included_km: Number((data as any).delivery_included_km) }))
    getMe().then(({ data }) => data.user && sb.from('profiles').select('credit_balance').eq('id', data.user.id).single().then(({ data: p }) => setCredit(p?.credit_balance ?? 0)))
  }, [])
  useEffect(() => {
    if (!cart || !place) return
    rpc<any[]>('discover_restaurants', { p_lat: place.lat, p_lng: place.lng }).then((rows) => { const r = rows.find((x) => x.id === cart.restaurant_id); setKm(r && r.delivers !== false ? Number(r.distance_km) : -1); setFree(!!r?.free_delivery) }).catch(() => {})
  }, [cart?.restaurant_id, place?.lat, place?.lng])

  const price = useMemo(() => cart && fees ? priceOrder({
    lines: cart.lines.map((l) => ({ unitPrice: l.unit, qty: l.qty, addons: l.addons.map((a) => ({ price: a.price, qty: a.qty })) })),
    fees, distanceKm: Math.max(0, km), restaurantMinOrder: cart.min_order, freeDelivery: free, promo, creditAvailable: credit, useCredit,
  }) : null, [cart, fees, km, free, promo, credit, useCredit])

  async function deleteCart() {
    if (!cart || busy) return
    if (await ask({ title: t('deleteCartTitle'), body: t('deleteCartBody', { name: cart.restaurant_name }), confirm: t('deleteCart'), cancel: t('cancel'), danger: true })) {
      clear(); router.canGoBack() ? router.back() : router.replace('/(tabs)')
    }
  }
  async function applyPromo() {
    setPromoErr('')
    try {
      const r = await rpc<any>('validate_promo', { p_code: code.trim(), p_restaurant: cart!.restaurant_id })
      if (!r.ok) { setPromo(null); setPromoErr(t('promoInvalid')) } else setPromo({ kind: r.kind, value: r.value, max_discount: r.max_discount, min_order: r.min_order, code: code.trim().toUpperCase() })
    } catch (e) { setPromoErr(errText(e)) }
  }
  async function place_() {
    setErr('')
    if (!place?.address_id) return router.push('/address')
    setBusy(true)
    try {
      const r = await fn<{ order: any }>('place-order', {
        restaurant_id: cart!.restaurant_id, address_id: place.address_id, idempotency_key: idem.current, payment_method: 'cod',
        lines: cart!.lines.map((l) => ({ item_id: l.item_id, variant_id: l.variant_id ?? undefined, qty: l.qty, addons: l.addons.map((a) => ({ id: a.id, qty: a.qty })), spice_level: l.spice_level, instructions: l.instructions })),
        promo_code: promo?.code, use_credit: useCredit, note_restaurant: noteR, note_rider: noteD,
        scheduled_for: slot ? new Date(Date.now() + slot * 60_000).toISOString() : undefined,
      })
      clear(); router.replace({ pathname: '/order/[id]', params: { id: r.order.id, placed: '1' } })
    } catch (e) {
      const m = e instanceof Error ? e.message : ''
      setErr(m.startsWith('below_minimum_order') ? t('belowMinimum', { amount: formatRs(Number(m.split(':')[1]) - (price?.subtotal ?? 0)) }) : errText(e))
    } finally { setBusy(false) }
  }

  if (!cart) return <SafeAreaView style={{ flex: 1 }}><Empty title={t('cart')} body="—"><Btn label={t('back')} onPress={() => router.back()} /></Empty></SafeAreaView>
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ gap: 12, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <BackButton />
          <PressableScale onPress={deleteCart} accessibilityLabel={t('deleteCart')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14, backgroundColor: '#FDE4E4' }}>
            <Trash2 size={16} color="#B42318" /><Txt size={14} weight="bold" color="#B42318">{t('deleteCart')}</Txt>
          </PressableScale>
        </View>
        <View><SplitText text={t('checkout')} size={22} /><Txt size={13} color={colors.inkSoft}>{cart.restaurant_name}</Txt></View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 0, gap: 14, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <PressableScale onPress={() => router.push('/address')} accessibilityLabel={t('deliverTo')}>
          <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <MapPin color={colors.saffronDeep} /><View style={{ flex: 1 }}><Txt size={12} color={colors.inkSoft}>{t('deliverTo')}</Txt><Txt weight="bold" numberOfLines={2}>{place?.line ?? t('setLocation')}</Txt></View>
            <Txt weight="bold" color={colors.saffronDeep}>{t('edit')}</Txt>
          </Card>
        </PressableScale>
        {km < 0 && <ErrorBox text={errText(new Error('outside_delivery_area'))} />}
        <Card style={{ gap: 12 }}>
          {cart.lines.map((l, i) => (
            <FadeIn key={l.key} i={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Txt weight="bold">{l.name}{l.variant_name ? ` · ${l.variant_name}` : ''}</Txt>
                {(l.addons.length > 0 || l.spice_level) && <Txt size={12} color={colors.inkSoft}>{[...l.addons.map((a) => '+ ' + a.name), l.spice_level ? t(l.spice_level as any) : ''].filter(Boolean).join(', ')}</Txt>}
                <Txt size={14} color={colors.saffronDeep} weight="semibold">{formatRs(lineTotal(l))}</Txt>
              </View>
              <PressableScale onPress={() => (l.qty <= 1 && cart.lines.length === 1 ? deleteCart() : setQty(l.key, l.qty - 1))} accessibilityLabel="−" style={{ padding: 10, backgroundColor: colors.saffronTint, borderRadius: 12 }}><Minus size={16} color={colors.saffronDeep} /></PressableScale>
              <Txt weight="bold">{l.qty}</Txt>
              <PressableScale onPress={() => setQty(l.key, Math.min(50, l.qty + 1))} accessibilityLabel="+" style={{ padding: 10, backgroundColor: colors.saffronTint, borderRadius: 12 }}><Plus size={16} color={colors.saffronDeep} /></PressableScale>
            </FadeIn>
          ))}
        </Card>

        <Card style={{ gap: 10 }}>
          <Txt weight="bold">{t('deliveryTime')}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SLOTS.map((m) => <Chip key={m} label={m === 0 ? t('deliveryTimeNow') : new Date(Date.now() + m * 60_000).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' })} on={slot === m} onPress={() => setSlot(m)} />)}
          </View>
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}><Input label={t('promoCode')} value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="EON10" maxLength={30} /></View>
            <Btn kind="ghost" label={t('applyPromo')} onPress={applyPromo} disabled={!code.trim()} />
          </View>
          {promo && <Txt color={colors.greenDeep} weight="bold">✓ {promo.code}</Txt>}
          {!!promoErr && <ErrorBox text={promoErr} />}
          {credit > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Txt>{t('useCredit')} ({formatRs(credit)})</Txt><Switch value={useCredit} onValueChange={setUseCredit} trackColor={{ true: colors.green }} /></View>}
        </Card>

        <Card style={{ gap: 10 }}>
          <Input label={t('noteRestaurant')} value={noteR} onChangeText={setNoteR} maxLength={300} />
          <Input label={t('noteRider')} value={noteD} onChangeText={setNoteD} maxLength={300} />
        </Card>

        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Banknote color={colors.greenDeep} /><Txt weight="bold">{t('payment')}: {t('cod')}</Txt></View>
          {price && <>
            <Row k={t('subtotal')} v={formatRs(price.subtotal)} />
            <Row k={t('deliveryFee')} v={price.deliveryFee === 0 ? t('free') : formatRs(price.deliveryFee)} green={price.deliveryFee === 0} />
            <Row k={t('platformFee')} v={formatRs(price.platformFee)} />
            {price.discount > 0 && <Row k={t('discount')} v={`− ${formatRs(price.discount)}`} green />}
            {price.creditUsed > 0 && <Row k={t('credit')} v={`− ${formatRs(price.creditUsed)}`} green />}
            <View style={{ height: 1, backgroundColor: colors.line }} />
            <Row k={t('total')} v={formatRs(price.total)} bold />
            {!price.meetsMinimum && <ErrorBox text={t('belowMinimum', { amount: formatRs(price.minOrder - price.subtotal) })} />}
          </>}
        </Card>
        {!!err && <ErrorBox text={err} />}
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={{ position: 'absolute', left: 16, right: 16, bottom: 8 }}>
        <Btn label={`${t('placeOrder')}${price ? ' · ' + formatRs(price.total) : ''}`} onPress={place_} loading={busy} disabled={!price?.meetsMinimum || km < 0} />
      </SafeAreaView>
    </SafeAreaView>
  )
}
const Row = ({ k, v, bold, green }: { k: string; v: string; bold?: boolean; green?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt weight={bold ? 'black' : 'regular'} size={bold ? 17 : 15}>{k}</Txt><Txt weight={bold ? 'black' : 'semibold'} size={bold ? 17 : 15} color={green ? colors.greenDeep : colors.ink}>{v}</Txt></View>
)
