import { BackButton, ChatScreen, Loading, useI18n } from '@eon/native'
import { useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { sb } from '../../src/sb'
import { useRider } from '../../src/useRider'

/** Rider ↔ customer chat for one order, on its own page. Restaurants are not part of this chat. */
export default function RiderChat() {
  const { id } = useLocalSearchParams<{ id: string }>(), { t } = useI18n(), { orders, loading } = useRider()
  const o = orders.find((x) => x.id === id)
  if (!o) return <SafeAreaView style={{ flex: 1, padding: 16 }}><BackButton />{loading && <Loading />}</SafeAreaView>
  return <ChatScreen sb={sb} orderId={id} role="rider" withName={o.customer_name || t('yourCustomer')} withRole={`${t('yourCustomer')} · ${o.code}`}
    phone={o.customer_phone} closed={['delivered', 'rejected', 'cancelled'].includes(o.status)} />
}
