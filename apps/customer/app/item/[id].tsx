import { BackButton, Btn, Chip, ErrorBox, FadeIn, Input, Loading, PressableScale, Txt, colors, useI18n } from '@eon/native'
import { formatRs } from '@eon/shared'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Minus, Plus } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { sb } from '../../src/sb'
import { lineTotal, useStore } from '../../src/store'

/** One menu item on its own page: pick size, add-ons, spice, note and quantity, then add to cart. */
export default function ItemScreen() {
  const { id, r: restaurantId } = useLocalSearchParams<{ id: string; r: string }>()
  const router = useRouter(), { t, locale } = useI18n(), { cart, add, clear } = useStore()
  const [item, setItem] = useState<any>(null), [rest, setRest] = useState<any>(null), [err, setErr] = useState('')
  const [variant, setVariant] = useState<any>(null), [addons, setAddons] = useState<Record<string, number>>({}), [qty, setQty] = useState(1)
  const [spice, setSpice] = useState(''), [note, setNote] = useState('')
  const nm = (x: any) => (locale === 'ur' && x?.name_ur ? x.name_ur : x?.name)

  useEffect(() => {
    (async () => {
      const [a, b] = await Promise.all([
        sb.from('menu_items').select('*, item_variants(*), item_addons(*)').eq('id', id).single(),
        sb.from('restaurants').select('id, name, min_order').eq('id', restaurantId).single(),
      ])
      if (a.error) { setErr(a.error.message); return }
      const vs = [...(a.data.item_variants ?? [])].sort((x: any, y: any) => x.sort - y.sort)
      setItem({ ...a.data, item_variants: vs }); setRest(b.data)
      setVariant(vs.find((v: any) => v.is_default) ?? vs[0] ?? null)
    })()
  }, [id, restaurantId])

  if (!item || !rest) return <SafeAreaView style={{ flex: 1, padding: 16 }}><BackButton />{err ? <View style={{ marginTop: 16 }}><ErrorBox text={err} /></View> : <Loading />}</SafeAreaView>

  const chosen = (item.item_addons ?? []).filter((a: any) => addons[a.id]).map((a: any) => ({ id: a.id, name: a.name, price: a.price, qty: addons[a.id] }))
  const line = { item_id: item.id, name: item.name, variant_id: variant?.id ?? null, variant_name: variant?.name ?? null, unit: variant?.price ?? item.base_price, addons: chosen, qty, spice_level: spice || undefined, instructions: note.trim() || undefined }

  function addToCart() {
    const doAdd = () => {
      add({ id: rest.id, name: rest.name, min_order: rest.min_order }, line)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
      router.back()
    }
    if (cart && cart.restaurant_id !== rest.id) Alert.alert(t('clearCartTitle'), t('clearCartBody', { name: cart.restaurant_name }), [{ text: t('cancel'), style: 'cancel' }, { text: t('clearCart'), style: 'destructive', onPress: () => { clear(); setTimeout(doAdd, 0) } }])
    else doAdd()
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.canvas }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <View>
          {item.image_url
            ? <Image source={{ uri: item.image_url }} style={{ height: 280, width: '100%' }} contentFit="cover" transition={200} />
            : <LinearGradient colors={[colors.saffron, '#FFB168']} style={{ height: 220, alignItems: 'center', justifyContent: 'center' }}><Txt size={80} weight="black" color={colors.onSaffron}>{item.name.slice(0, 1)}</Txt></LinearGradient>}
          <SafeAreaView edges={['top']} style={{ position: 'absolute', left: 16, right: 16 }}><View style={{ paddingTop: 6 }}><BackButton glass label={rest.name} /></View></SafeAreaView>
        </View>
        <View style={{ marginTop: -26, backgroundColor: colors.canvas, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, gap: 18 }}>
          <FadeIn style={{ gap: 6 }}>
            <Txt size={26} weight="black">{nm(item)}</Txt>
            {!!item.description && <Txt color={colors.inkSoft}>{item.description}</Txt>}
            <Txt size={18} weight="bold" color={colors.saffronDeep}>{formatRs(line.unit)}</Txt>
          </FadeIn>
          {item.item_variants.length > 0 && <Section title={t('size')}>
            {item.item_variants.map((v: any) => <Chip key={v.id} label={`${v.name} · ${formatRs(v.price)}`} on={variant?.id === v.id} onPress={() => setVariant(v)} />)}
          </Section>}
          {item.item_addons?.length > 0 && <Section title={t('addons')}>
            {item.item_addons.map((a: any) => <Chip key={a.id} color={colors.green} label={`${a.name} +${formatRs(a.price)}`} on={!!addons[a.id]} onPress={() => setAddons((s) => ({ ...s, [a.id]: s[a.id] ? 0 : 1 }))} />)}
          </Section>}
          {item.dish_group_id === 'desi' && <Section title={t('spice')}>
            {(['mild', 'medium', 'hot'] as const).map((s) => <Chip key={s} label={t(s)} on={spice === s} onPress={() => setSpice(spice === s ? '' : s)} />)}
          </Section>}
          <Input label={t('instructions')} value={note} onChangeText={setNote} placeholder={t('instructionsPlaceholder')} maxLength={140} />
        </View>
      </ScrollView>

      {/* sticky bottom bar: quantity + add */}
      <SafeAreaView edges={['bottom']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.canvas, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, padding: 4 }}>
            <PressableScale onPress={() => setQty(Math.max(1, qty - 1))} accessibilityLabel="−" style={{ padding: 10 }}><Minus size={18} color={colors.ink} /></PressableScale>
            <Txt weight="bold" size={17} style={{ minWidth: 22, textAlign: 'center' }}>{qty}</Txt>
            <PressableScale onPress={() => setQty(Math.min(50, qty + 1))} accessibilityLabel="+" style={{ padding: 10 }}><Plus size={18} color={colors.ink} /></PressableScale>
          </View>
          <Btn style={{ flex: 1 }} disabled={!item.in_stock} label={item.in_stock ? `${t('addToCart')} · ${formatRs(lineTotal({ ...line, key: '' }))}` : t('soldOut')} onPress={addToCart} />
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  )
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={{ gap: 10 }}><Txt weight="bold">{title}</Txt><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View></View>
)
