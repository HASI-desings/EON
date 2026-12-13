import { Btn, Card, Chip, Empty, FadeIn, Loading, Orbit, PressableScale, SplitText, Txt, colors, useI18n } from '@eon/native'
import { availableDishTypes, findRestaurants, formatRs, suggestClosest, type AvailableDishType, type DishGroupId, type DishType, type FinderItem, type FinderRestaurant } from '@eon/shared'
import { useRouter } from 'expo-router'
import { ArrowLeft, Cake, Flame, Sandwich } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { rpc, sb } from '../src/sb'
import { NAROWAL, useStore } from '../src/store'

/** Food Finder: a 3-step chat. Only dish types with something orderable right now are ever shown. */
export default function Finder() {
  const { t, locale } = useI18n(), router = useRouter(), { place } = useStore()
  const [types, setTypes] = useState<DishType[]>([]), [items, setItems] = useState<FinderItem[]>([]), [rests, setRests] = useState<FinderRestaurant[]>([]), [loading, setLoading] = useState(true)
  const [group, setGroup] = useState<DishGroupId | null>(null), [sel, setSel] = useState<string[]>([]), [go, setGo] = useState(false)
  useEffect(() => {
    const at = place ?? NAROWAL
    Promise.all([sb.from('dish_types').select('*').eq('active', true), rpc<any[]>('food_finder_candidates', { p_lat: at.lat, p_lng: at.lng })]).then(([d, c]) => {
      setTypes((d.data ?? []) as DishType[])
      const rs = new Map<string, FinderRestaurant>()
      setItems(c.map((x) => {
        if (!rs.has(x.restaurant_id)) rs.set(x.restaurant_id, { id: x.restaurant_id, name: x.restaurant_name, rating_avg: Number(x.rating_avg), rating_count: x.rating_count, eta_min: x.eta_min, distance_km: Number(x.distance_km), delivery_fee: x.delivery_fee, image_url: x.cover_url, accepting: x.accepting, delivers: x.delivers })
        return { id: x.item_id, name: x.item_name, name_ur: x.item_name_ur, price: x.price, image_url: x.image_url, restaurant_id: x.restaurant_id, in_stock: x.in_stock, available_now: x.available_now, dish_type_ids: x.dish_type_ids ?? [] }
      }))
      setRests([...rs.values()])
    }).finally(() => setLoading(false))
  }, [place])

  const avail = useMemo(() => ({ fast_food: availableDishTypes('fast_food', types, items, rests), desi: availableDishTypes('desi', types, items, rests), dessert: availableDishTypes('dessert', types, items, rests) }) as Record<DishGroupId, AvailableDishType[]>, [types, items, rests])
  const results = useMemo(() => (go ? findRestaurants(sel, items, rests) : []), [go, sel, items, rests])
  const nm = (x: { name_en: string; name_ur: string }) => (locale === 'ur' ? x.name_ur : x.name_en)
  const reset = () => { setGroup(null); setSel([]); setGo(false) }
  const GROUPS: { id: DishGroupId; label: string; icon: any; bg: string; fg: string }[] = [
    { id: 'fast_food', label: t('fastFood'), icon: Sandwich, bg: colors.saffronTint, fg: colors.saffronDeep },
    { id: 'desi', label: t('desi'), icon: Flame, bg: colors.greenTint, fg: colors.greenDeep },
    { id: 'dessert', label: t('dessert'), icon: Cake, bg: colors.sunshineTint, fg: '#8A5A00' },
  ]
  const Bubble = ({ children, me }: { children: React.ReactNode; me?: boolean }) => (
    <FadeIn style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '88%', backgroundColor: me ? colors.saffron : colors.surface, borderRadius: 20, borderBottomLeftRadius: me ? 20 : 6, borderBottomRightRadius: me ? 6 : 20, padding: 14, borderWidth: me ? 0 : 1, borderColor: colors.line }}>{children}</FadeIn>
  )

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 }}>
        <PressableScale onPress={() => router.back()} accessibilityLabel={t('back')} style={{ padding: 10 }}><ArrowLeft color={colors.ink} /></PressableScale>
        <Orbit size={34} /><SplitText text="Food Finder" size={22} />
      </View>
      {loading ? <Loading /> : (
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 80 }}>
          <Bubble><Txt size={16} weight="semibold">{t('finderHello')}</Txt></Bubble>
          {!group ? (
            <View style={{ gap: 10 }}>
              {GROUPS.map((g, i) => {
                const n = avail[g.id].length, Icon = g.icon
                return (
                  <FadeIn key={g.id} i={i}>
                    <PressableScale onPress={() => setGroup(g.id)} accessibilityLabel={g.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: g.bg, borderRadius: 20, padding: 16 }}>
                      <Icon size={28} color={g.fg} /><View style={{ flex: 1 }}><Txt size={18} weight="black" color={g.fg}>{g.label}</Txt><Txt size={13} color={g.fg}>{n ? `${n} ${t('matches')}` : t('closed')}</Txt></View>
                    </PressableScale>
                  </FadeIn>
                )
              })}
            </View>
          ) : (
            <>
              <Bubble me><Txt weight="bold" color={colors.onSaffron}>{GROUPS.find((g) => g.id === group)!.label}</Txt></Bubble>
              {avail[group].length === 0 ? (
                <Bubble><Txt>{t('finderNoGroup')}</Txt><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{suggestClosest(group, avail).map((s) => <Chip key={s.id} label={nm(s)} onPress={() => { setGroup(s.group_id); setSel([s.id]); setGo(true) }} />)}</View></Bubble>
              ) : (
                <Bubble>
                  <Txt weight="semibold">{t('finderPickTypes')}</Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {avail[group].map((d) => <Chip key={d.id} label={`${d.icon} ${nm(d)} · ${d.restaurantCount}`} on={sel.includes(d.id)} onPress={() => { setGo(false); setSel((s) => (s.includes(d.id) ? s.filter((x) => x !== d.id) : [...s, d.id])) }} />)}
                  </View>
                </Bubble>
              )}
              {!go && sel.length > 0 && <Btn label={`${t('findFood')} (${sel.length})`} onPress={() => setGo(true)} />}
              {go && (
                <>
                  <Bubble><Txt weight="semibold">{results.length ? t('finderResults') : t('finderNone')}</Txt></Bubble>
                  {results.length === 0 && <Empty title={t('noResults')} />}
                  {results.map((r, i) => (
                    <FadeIn key={r.restaurant.id} i={i}>
                      <PressableScale onPress={() => router.push(`/restaurant/${r.restaurant.id}`)} accessibilityLabel={r.restaurant.name}>
                        <Card style={{ gap: 6 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt size={17} weight="black">{r.restaurant.name}</Txt><Txt weight="bold">★ {r.restaurant.rating_avg.toFixed(1)}</Txt></View>
                          <Txt size={13} color={colors.greenDeep} weight="bold">✓ {r.matchCount}/{sel.length} {t('matches')} · {r.restaurant.eta_min} {t('min')} · {formatRs(r.restaurant.delivery_fee)}</Txt>
                          {r.items.slice(0, 3).map((it) => <View key={it.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt size={14} style={{ flex: 1 }}>{locale === 'ur' && it.name_ur ? it.name_ur : it.name}</Txt><Txt size={14} weight="semibold">{formatRs(it.price)}</Txt></View>)}
                        </Card>
                      </PressableScale>
                    </FadeIn>
                  ))}
                </>
              )}
              <Btn kind="ghost" label={t('startOver')} onPress={reset} />
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  )
}
