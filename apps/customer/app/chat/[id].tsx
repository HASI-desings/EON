import { BackButton, ChatScreen, Loading, Txt, colors, useI18n } from '@eon/native'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { rpc, sb } from '../../src/sb'

/** Customer ↔ rider chat for one order, on its own page. */
export default function CustomerChat() {
  const { id } = useLocalSearchParams<{ id: string }>(), { t } = useI18n()
  const [o, setO] = useState<any>(undefined), [rider, setRider] = useState<any>(null)
  useEffect(() => {
    const load = async () => {
      const { data } = await sb.from('orders').select('id, status, rider_id').eq('id', id).single()
      setO(data ?? null)
      if (data?.rider_id) rpc('get_order_rider', { p_order: id }).then(setRider).catch(() => {})
    }
    load()
    const ch = sb.channel(`chat-order-${id}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` }, load).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [id])

  if (o === undefined) return <SafeAreaView style={{ flex: 1, padding: 16 }}><BackButton /><Loading /></SafeAreaView>
  if (!o?.rider_id) return (
    <SafeAreaView style={{ flex: 1, padding: 16, gap: 16 }}><BackButton />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Txt weight="bold" center color={colors.inkSoft}>{t('chatNoRider')}</Txt></View>
    </SafeAreaView>
  )
  return <ChatScreen sb={sb} orderId={id} role="customer" withName={rider?.full_name ?? t('yourRider')} withRole={t('yourRider')} phone={rider?.phone}
    closed={['delivered', 'rejected', 'cancelled'].includes(o.status)} />
}
