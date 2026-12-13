import { Btn, Card, Chip, ErrorBox, FadeIn, Input, Loading, PressableScale, SplitText, Txt, colors, useI18n } from '@eon/native'
import { formatRs } from '@eon/shared'
import { Image } from 'expo-image'
import * as Haptics from 'expo-haptics'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, Heart, Minus, Plus, Star } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import { Alert, Modal, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Cover } from '../../src/RestaurantCard'
import { sb } from '../../src/sb'
import { lineTotal, useStore, type CartAddon } from '../../src/store'

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), { t, locale } = useI18n()
  const { cart, add, clear, count } = useStore()
  const [r, setR] = useState<any>(null), [cats, setCats] = useState<any[]>([]), [items, setItems] = useState<any[]>([]), [reviews, setReviews] = useState<any[]>([])
  const [fav, setFav] = useState(false), [open, setOpen] = useState<any>(null), [err, setErr] = useState('')
  const nm = (x: any) => (locale === 'ur' && x?.name_ur ? x.name_ur : x?.name)

  useEffect(() => {
    (async () => {
      const [a, b, c, d, f] = await Promise.all([
        sb.from('restaurants').select('id, name, name_ur, description, cover_url, logo_url, cuisines, min_order, prep_time_min, rating_avg, rating_count, is_busy, is_paused, phone, address_line').eq('id', id).single(),
        sb.from('menu_categories').select('*').eq('restaurant_id', id).order('sort'),
        sb.from('menu_items').select('*, item_variants(*), item_addons(*)').eq('restaurant_id', id).order('sort'),
        sb.from('reviews').select('id, food_rating, comment, customer_name, reply, created_at').eq('restaurant_id', id).order('created_at', { ascending: false }).limit(10),
        sb.from('favorites').select('restaurant_id').eq('restaurant_id', id).maybeSingle(),
      ])
      if (a.error) setErr(a.error.message)
      setR(a.data); setCats(b.data ?? []); setItems(c.data ?? []); setReviews(d.data ?? []); setFav(!!f.data)
    })()
  }, [id])

  const grouped = useMemo(() => {
    const pop = items.filter((i) => i.is_popular)
    const g = cats.map((c) => ({ c, items: items.filter((i) => i.category_id === c.id) })).filter((x) => x.items.length)
    return pop.length ? [{ c: { id: 'pop', name: t('popular') }, items: pop }, ...g] : g
  }, [cats, items, t])

  async function toggleFav() {
    const { data: u } = await sb.auth.getUser(); if (!u.user) return
    if (fav) await sb.from('favorites').delete().eq('restaurant_id', id).eq('user_id', u.user.id)
    else await sb.from('favorites').insert({ user_id: u.user.id, restaurant_id: id })
    setFav(!fav)
  }

  if (!r) return <SafeAreaView style={{ flex: 1 }}>{err ? <View style={{ padding: 20 }}><ErrorBox text={err} /></View> : <Loading />}</SafeAreaView>
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View><Cover uri={r.cover_url} name={r.name} h={220} />
          <SafeAreaView edges={['top']} style={{ position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', padding: 12 }}>
            <PressableScale onPress={() => router.back()} accessibilityLabel={t('back')} style={{ backgroundColor: colors.surface, borderRadius: 999, padding: 10 }}><ArrowLeft color={colors.ink} /></PressableScale>
            <PressableScale onPress={toggleFav} accessibilityLabel={t('favorite')} style={{ backgroundColor: colors.surface, borderRadius: 999, padding: 10 }}><Heart color={colors.coral} fill={fav ? colors.coral : 'transparent'} /></PressableScale>
          </SafeAreaView>
        </View>
        <View style={{ padding: 20, gap: 6, marginTop: -24, backgroundColor: colors.canvas, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
          <SplitText text={nm(r)} size={26} />
          <Txt color={colors.inkSoft}>{r.cuisines?.join(' · ')}</Txt>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Star size={15} color="#B7791F" fill={colors.sunshine} /><Txt weight="bold">{Number(r.rating_avg).toFixed(1)}</Txt><Txt color={colors.inkSoft}>({r.rating_count} {t('reviews')})</Txt></View>
            <Txt color={colors.inkSoft}>{t('minOrder')} {formatRs(r.min_order)}</Txt>
            {(r.is_busy || r.is_paused) && <Txt weight="bold" color={colors.saffronDeep}>⚠ {t('busy')}</Txt>}
          </View>
          {!!r.description && <Txt size={14} color={colors.inkSoft}>{r.description}</Txt>}
        </View>

        {grouped.map((g) => (
          <View key={g.c.id} style={{ paddingHorizontal: 20, marginTop: 10, gap: 10 }}>
            <Txt size={19} weight="black">{nm(g.c)}</Txt>
            {g.items.map((it: any, i: number) => {
              const price = it.item_variants?.length ? Math.min(...it.item_variants.map((v: any) => v.price)) : it.base_price
              return (
                <FadeIn key={g.c.id + it.id} i={i}>
                  <PressableScale disabled={!it.in_stock} onPress={() => setOpen(it)} accessibilityLabel={nm(it)}>
                    <Card style={{ flexDirection: 'row', gap: 12, padding: 12, opacity: it.in_stock ? 1 : 0.5 }}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Txt weight="bold">{nm(it)}</Txt>
                        {!!it.description && <Txt size={13} color={colors.inkSoft} numberOfLines={2}>{it.description}</Txt>}
                        <Txt weight="bold" color={colors.saffronDeep}>{it.item_variants?.length ? 'from ' : ''}{formatRs(price)}</Txt>
                        {!it.in_stock && <Txt size={12} weight="bold" color={colors.inkSoft}>⊘ {t('soldOut')}</Txt>}
                      </View>
                      {it.image_url ? <Image source={{ uri: it.image_url }} style={{ width: 84, height: 84, borderRadius: 14 }} /> : <View style={{ width: 84, height: 84, borderRadius: 14, backgroundColor: colors.saffronTint, alignItems: 'center', justifyContent: 'center' }}><Txt size={28} weight="black" color={colors.saffron}>{it.name.slice(0, 1)}</Txt></View>}
                    </Card>
                  </PressableScale>
                </FadeIn>
              )
            })}
          </View>
        ))}

        {reviews.length > 0 && (
          <View style={{ padding: 20, gap: 10 }}>
            <Txt size={19} weight="black">{t('reviews')}</Txt>
            {reviews.map((v) => (
              <Card key={v.id} style={{ gap: 4 }}>
                <Txt weight="bold">{'★'.repeat(v.food_rating)}{'☆'.repeat(5 - v.food_rating)} · {v.customer_name}</Txt>
                {!!v.comment && <Txt size={14}>{v.comment}</Txt>}
                {!!v.reply && <Txt size={13} color={colors.inkSoft}>↳ {v.reply}</Txt>}
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
      {count > 0 && cart?.restaurant_id === id && (
        <SafeAreaView edges={['bottom']} style={{ position: 'absolute', left: 16, right: 16, bottom: 8 }}><Btn label={`${t('viewCart')} · ${count}`} onPress={() => router.push('/cart')} /></SafeAreaView>
      )}
      <ItemSheet item={open} onClose={() => setOpen(null)} nm={nm} onAdd={(line) => {
        const doAdd = () => { add({ id: r.id, name: r.name, min_order: r.min_order }, line); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setOpen(null) }
        if (cart && cart.restaurant_id !== r.id) Alert.alert(t('clearCartTitle'), t('clearCartBody', { name: cart.restaurant_name }), [{ text: t('cancel'), style: 'cancel' }, { text: t('clearCart'), style: 'destructive', onPress: () => { clear(); setTimeout(doAdd, 0) } }])
        else doAdd()
      }} />
    </View>
  )
}

function ItemSheet({ item, onClose, onAdd, nm }: { item: any; onClose: () => void; onAdd: (l: any) => void; nm: (x: any) => string }) {
  const { t } = useI18n()
  const [variant, setVariant] = useState<any>(null), [addons, setAddons] = useState<Record<string, number>>({}), [qty, setQty] = useState(1)
  const [spice, setSpice] = useState<string>(''), [note, setNote] = useState('')
  useEffect(() => {
    if (!item) return
    const vs = item.item_variants ?? []
    setVariant(vs.find((v: any) => v.is_default) ?? vs[0] ?? null); setAddons({}); setQty(1); setSpice(''); setNote('')
  }, [item])
  if (!item) return null
  const chosen: CartAddon[] = (item.item_addons ?? []).filter((a: any) => addons[a.id]).map((a: any) => ({ id: a.id, name: a.name, price: a.price, qty: addons[a.id] }))
  const line = { item_id: item.id, name: item.name, variant_id: variant?.id ?? null, variant_name: variant?.name ?? null, unit: variant?.price ?? item.base_price, addons: chosen, qty, spice_level: spice || undefined, instructions: note.trim() || undefined }
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <PressableScale onPress={onClose} accessibilityLabel={t('close')} style={{ flex: 1, backgroundColor: 'rgba(31,26,23,0.45)' }}><View /></PressableScale>
      <View style={{ maxHeight: '86%', backgroundColor: colors.canvas, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
          {item.image_url && <Image source={{ uri: item.image_url }} style={{ height: 180, borderRadius: 18 }} />}
          <Txt size={22} weight="black">{nm(item)}</Txt>
          {!!item.description && <Txt color={colors.inkSoft}>{item.description}</Txt>}
          {item.item_variants?.length > 0 && <View style={{ gap: 8 }}><Txt weight="bold">{t('size')}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[...item.item_variants].sort((a: any, b: any) => a.sort - b.sort).map((v: any) => <Chip key={v.id} label={`${v.name} · ${formatRs(v.price)}`} on={variant?.id === v.id} onPress={() => setVariant(v)} />)}</View></View>}
          {item.item_addons?.length > 0 && <View style={{ gap: 8 }}><Txt weight="bold">{t('addons')}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{item.item_addons.map((a: any) => <Chip key={a.id} color={colors.green} label={`${a.name} +${formatRs(a.price)}`} on={!!addons[a.id]} onPress={() => setAddons((s) => ({ ...s, [a.id]: s[a.id] ? 0 : 1 }))} />)}</View></View>}
          {item.dish_group_id === 'desi' && <View style={{ gap: 8 }}><Txt weight="bold">{t('spice')}</Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>{(['mild', 'medium', 'hot'] as const).map((s) => <Chip key={s} label={t(s)} on={spice === s} onPress={() => setSpice(spice === s ? '' : s)} />)}</View></View>}
          <Input label={t('instructions')} value={note} onChangeText={setNote} placeholder={t('instructionsPlaceholder')} maxLength={140} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, padding: 4 }}>
              <PressableScale onPress={() => setQty(Math.max(1, qty - 1))} accessibilityLabel="−" style={{ padding: 12 }}><Minus size={18} color={colors.ink} /></PressableScale>
              <Txt weight="bold" size={17}>{qty}</Txt>
              <PressableScale onPress={() => setQty(Math.min(50, qty + 1))} accessibilityLabel="+" style={{ padding: 12 }}><Plus size={18} color={colors.ink} /></PressableScale>
            </View>
            <Btn style={{ flex: 1 }} label={`${t('addToCart')} · ${formatRs(lineTotal({ ...line, key: '' }))}`} onPress={() => onAdd(line)} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  )
}
