import { BackButton, Btn, Card, Chip, ErrorBox, FadeIn, Loading, PressableScale, SplitText, Txt, colors, useI18n, usePageTitle } from '@eon/native'
import { formatRs } from '@eon/shared'
import { Image } from 'expo-image'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Heart, Star } from 'lucide-react-native'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, type ScrollViewInstance, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Cover } from '../../src/RestaurantCard'
import { sb, getMe } from '../../src/sb'
import { useStore } from '../../src/store'

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), { t, locale } = useI18n()
  const { cart, count } = useStore()
  const [r, setR] = useState<any>(null), [cats, setCats] = useState<any[]>([]), [items, setItems] = useState<any[]>([]), [reviews, setReviews] = useState<any[]>([])
  const [fav, setFav] = useState(false), [err, setErr] = useState('')
  const nm = (x: any) => (locale === 'ur' && x?.name_ur ? x.name_ur : x?.name)
  usePageTitle('restaurant/[id]', id, r ? nm(r) : null)

  useEffect(() => {
    const load = async () => {
      const [a, b, c, d, f] = await Promise.all([
        sb.from('restaurants').select('id, name, name_ur, description, cover_url, logo_url, cuisines, min_order, prep_time_min, rating_avg, rating_count, is_busy, is_paused, phone, address_line').eq('id', id).single(),
        sb.from('menu_categories').select('*').eq('restaurant_id', id).order('sort'),
        sb.from('menu_items').select('*, item_variants(*), item_addons(*)').eq('restaurant_id', id).order('sort'),
        sb.from('reviews').select('id, food_rating, comment, customer_name, reply, created_at').eq('restaurant_id', id).order('created_at', { ascending: false }).limit(10),
        sb.from('favorites').select('restaurant_id').eq('restaurant_id', id).maybeSingle(),
      ])
      if (a.error) setErr(a.error.message)
      setR(a.data); setCats(b.data ?? []); setItems(c.data ?? []); setReviews(d.data ?? []); setFav(!!f.data)
    }
    load()
    // Live menu: price changes, sold-out items and new dishes show up without leaving the page.
    let t: ReturnType<typeof setTimeout> | undefined
    const kick = () => { clearTimeout(t); t = setTimeout(load, 250) }
    const ch = sb.channel(`menu-${id}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items', filter: `restaurant_id=eq.${id}` }, kick)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_categories', filter: `restaurant_id=eq.${id}` }, kick)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'restaurants', filter: `id=eq.${id}` }, kick)
      .subscribe()
    return () => { clearTimeout(t); sb.removeChannel(ch) }
  }, [id])

  const grouped = useMemo(() => {
    const pop = items.filter((i) => i.is_popular)
    const g = cats.map((c) => ({ c, items: items.filter((i) => i.category_id === c.id) })).filter((x) => x.items.length)
    return pop.length ? [{ c: { id: 'pop', name: t('popular') }, items: pop }, ...g] : g
  }, [cats, items, t])
  // Category tabs: none picked = the whole menu, grouped; a tab = only that category.
  const [tab, setTab] = useState<string | null>(null)
  const shown = tab && grouped.some((g) => g.c.id === tab) ? grouped.filter((g) => g.c.id === tab) : grouped
  const scroller = useRef<ScrollViewInstance>(null), tabsY = useRef(0), scrollY = useRef(0)
  const pick = (k: string | null) => {
    setTab(k)
    // Start the picked category right under the tabs, if the page is already scrolled past them.
    if (scrollY.current > tabsY.current) scroller.current?.scrollTo({ y: tabsY.current, animated: true })
  }

  async function toggleFav() {
    const { data: u } = await getMe(); if (!u.user) return
    if (fav) await sb.from('favorites').delete().eq('restaurant_id', id).eq('user_id', u.user.id)
    else await sb.from('favorites').insert({ user_id: u.user.id, restaurant_id: id })
    setFav(!fav)
  }

  if (!r) return <SafeAreaView style={{ flex: 1 }}>{err ? <View style={{ padding: 20 }}><ErrorBox text={err} /></View> : <Loading />}</SafeAreaView>
  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scroller} contentContainerStyle={{ paddingBottom: 120 }} stickyHeaderIndices={grouped.length > 1 ? [2] : undefined}
        onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y }} scrollEventThrottle={64}>
        <View><Cover uri={r.cover_url} name={r.name} h={240} />
          {!!r.logo_url && <Image source={{ uri: r.logo_url }} style={{ position: 'absolute', left: 20, bottom: 34, width: 64, height: 64, borderRadius: 18, borderWidth: 3, borderColor: colors.surface, zIndex: 2 }} />}
          <SafeAreaView edges={['top']} style={{ position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6 }}>
            <BackButton glass />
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

        {grouped.length > 1 ? (
          <View onLayout={(e) => { tabsY.current = e.nativeEvent.layout.y }} style={{ backgroundColor: colors.canvas, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
              <Chip label={t('fullMenu')} on={!tab} onPress={() => pick(null)} />
              {grouped.map((g) => <Chip key={g.c.id} label={nm(g.c)} on={tab === g.c.id} onPress={() => pick(tab === g.c.id ? null : g.c.id)} />)}
            </ScrollView>
          </View>
        ) : <View />}

        {shown.map((g) => (
          <View key={g.c.id} style={{ paddingHorizontal: 20, marginTop: 10, gap: 10 }}>
            <Txt size={19} weight="black">{nm(g.c)}</Txt>
            {g.items.map((it: any, i: number) => {
              const price = it.item_variants?.length ? Math.min(...it.item_variants.map((v: any) => v.price)) : it.base_price
              return (
                <FadeIn key={g.c.id + it.id} i={i}>
                  <PressableScale disabled={!it.in_stock} onPress={() => router.push({ pathname: '/item/[id]', params: { id: it.id, r: r.id } })} accessibilityLabel={nm(it)}>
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
    </View>
  )
}
