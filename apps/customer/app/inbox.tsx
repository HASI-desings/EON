import { Card, Empty, FadeIn, PressableScale, SplitText, Txt, colors, useI18n } from '@eon/native'
import { timeAgo } from '@eon/shared'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { FlatList, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { sb } from '../src/sb'

export default function Inbox() {
  const { t } = useI18n(), router = useRouter(), [list, setList] = useState<any[]>([])
  useEffect(() => {
    sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(60).then(({ data }) => {
      setList(data ?? [])
      const unread = (data ?? []).filter((n) => !n.read_at).map((n) => n.id)
      if (unread.length) sb.from('notifications').update({ read_at: new Date().toISOString() }).in('id', unread).then(() => {})
    })
  }, [])
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 }}>
        <PressableScale onPress={() => router.back()} accessibilityLabel={t('back')} style={{ padding: 10 }}><ArrowLeft color={colors.ink} /></PressableScale>
        <SplitText text={t('inbox')} size={22} />
      </View>
      <FlatList data={list} keyExtractor={(n) => n.id} contentContainerStyle={{ padding: 20, paddingTop: 0, gap: 10 }} ListEmptyComponent={<Empty title={t('emptyInbox')} />}
        renderItem={({ item: n, index }) => (
          <FadeIn i={index}><PressableScale onPress={() => n.data?.order_id && router.push(`/order/${n.data.order_id}`)} accessibilityLabel={n.title}>
            <Card style={{ gap: 4, borderColor: n.read_at ? '#F3E9DE' : colors.saffron }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt weight="bold" style={{ flex: 1 }}>{n.read_at ? '' : '● '}{n.title}</Txt><Txt size={12} color={colors.inkSoft}>{timeAgo(n.created_at)}</Txt></View>
              {!!n.body && <Txt size={14} color={colors.inkSoft}>{n.body}</Txt>}
            </Card>
          </PressableScale></FadeIn>
        )} />
    </SafeAreaView>
  )
}
