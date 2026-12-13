import { Card, Empty, FadeIn, Input, PressableScale, Txt, colors, useI18n } from '@eon/native'
import { formatRs } from '@eon/shared'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter } from 'expo-router'
import { ArrowLeft, History } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { rpc } from '../src/sb'
import { NAROWAL, useStore } from '../src/store'

export default function Search() {
  const { t } = useI18n(), router = useRouter(), { place } = useStore()
  const [q, setQ] = useState(''), [res, setRes] = useState<any[] | null>(null), [recent, setRecent] = useState<string[]>([])
  useEffect(() => { AsyncStorage.getItem('eon.recent').then((r) => r && setRecent(JSON.parse(r))) }, [])
  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return }
    const h = setTimeout(async () => {
      const at = place ?? NAROWAL
      setRes(await rpc<any[]>('search_menu', { p_q: q.trim(), p_lat: at.lat, p_lng: at.lng }).catch(() => []))
    }, 280)
    return () => clearTimeout(h)
  }, [q, place])
  const open = (rid: string) => {
    const next = [q.trim(), ...recent.filter((x) => x !== q.trim())].slice(0, 6)
    setRecent(next); AsyncStorage.setItem('eon.recent', JSON.stringify(next)); router.push(`/restaurant/${rid}`)
  }
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16 }}>
        <PressableScale onPress={() => router.back()} accessibilityLabel={t('back')} style={{ padding: 10 }}><ArrowLeft color={colors.ink} /></PressableScale>
        <View style={{ flex: 1 }}><Input value={q} onChangeText={setQ} placeholder={t('searchPlaceholder')} autoFocus returnKeyType="search" /></View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 0, gap: 10 }} keyboardShouldPersistTaps="handled">
        {res === null && recent.length > 0 && <>
          <Txt weight="bold" color={colors.inkSoft}>{t('recentSearches')}</Txt>
          {recent.map((r) => <PressableScale key={r} onPress={() => setQ(r)} accessibilityLabel={r} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 10 }}><History size={18} color={colors.inkSoft} /><Txt>{r}</Txt></PressableScale>)}
        </>}
        {res?.length === 0 && <Empty title={t('noResults')} />}
        {res?.map((r, i) => (
          <FadeIn key={r.item_id} i={i}>
            <PressableScale onPress={() => open(r.restaurant_id)} accessibilityLabel={r.item_name}>
              <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}><Txt weight="bold">{r.item_name}</Txt><Txt size={13} color={colors.inkSoft}>{r.restaurant_name}</Txt></View>
                <Txt weight="bold" color={colors.saffronDeep}>{formatRs(r.price)}</Txt>
              </Card>
            </PressableScale>
          </FadeIn>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}
