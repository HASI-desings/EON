import { Input, PressableScale, Txt, colors, useI18n } from '@eon/native'
import { pkTime } from '@eon/shared'
import { Send } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { sb } from './sb'

/** Rider ↔ customer chat (thread 'rider'). */
export function Chat({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { t } = useI18n(), [msgs, setMsgs] = useState<any[]>([]), [body, setBody] = useState(''), [me, setMe] = useState(''), ref = useRef<any>(null)
  useEffect(() => {
    sb.auth.getUser().then(({ data }) => setMe(data.user?.id ?? ''))
    sb.from('order_messages').select('*').eq('order_id', orderId).eq('thread', 'rider').order('created_at').then(({ data }) => setMsgs(data ?? []))
    const ch = sb.channel(`rchat-${orderId}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_messages', filter: `order_id=eq.${orderId}` }, (p: any) => { if (p.new.thread === 'rider') setMsgs((m) => (m.some((x) => x.id === p.new.id) ? m : [...m, p.new])) }).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [orderId])
  async function send() {
    const text = body.trim(); if (!text) return
    setBody('')
    const { data } = await sb.from('order_messages').insert({ order_id: orderId, thread: 'rider', sender_id: me, sender_role: 'rider', body: text }).select().single()
    if (data) setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]))
  }
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,26,23,0.45)' }}>
      <PressableScale onPress={onClose} accessibilityLabel={t('close')} style={{ flex: 1 }}><View /></PressableScale>
      <View style={{ backgroundColor: colors.canvas, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12, maxHeight: '75%' }}>
        <Txt size={18} weight="black">{t('chat')}</Txt>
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
      </View>
    </View>
  )
}
