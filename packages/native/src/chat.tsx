import { pkTime } from '@eon/shared'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Phone, Send } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Linking, Platform, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useI18n } from './i18n'
import { FadeIn } from './motion'
import { BackButton } from './nav'
import { PressableScale, Txt, colors, font } from './ui'

type Msg = { id: string; sender_id: string; sender_role: string; body: string; created_at: string }

/**
 * Full-screen order chat between the customer and the rider carrying the order (thread 'rider').
 * Live via Realtime, with a 10 s catch-up poll; the database only lets those two people read or write.
 */
export function ChatScreen({ sb, orderId, role, withName, withRole, phone, closed }: {
  sb: SupabaseClient; orderId: string; role: 'customer' | 'rider'; withName: string; withRole: string; phone?: string | null; closed?: boolean
}) {
  const { t, rtl } = useI18n()
  const [msgs, setMsgs] = useState<Msg[]>([]), [body, setBody] = useState(''), [me, setMe] = useState(''), [err, setErr] = useState('')
  const list = useRef<FlatList<Msg>>(null)

  useEffect(() => {
    let alive = true
    sb.auth.getSession().then(({ data }) => alive && setMe(data.session?.user.id ?? ''))
    const load = () => sb.from('order_messages').select('id, sender_id, sender_role, body, created_at').eq('order_id', orderId).eq('thread', 'rider').order('created_at')
      .then(({ data }) => { if (alive && data) setMsgs(data as Msg[]) })
    load()
    const ch = sb.channel(`chat-${orderId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_messages', filter: `order_id=eq.${orderId}` }, (p: any) => {
        if (p.new.thread === 'rider') setMsgs((m) => (m.some((x) => x.id === p.new.id) ? m : [...m, p.new]))
      })
      .subscribe((s) => { if (s === 'SUBSCRIBED') load() })
    const poll = setInterval(load, 10000)
    return () => { alive = false; clearInterval(poll); sb.removeChannel(ch) }
  }, [sb, orderId])

  async function send() {
    const text = body.trim(); if (!text || !me) return
    setBody(''); setErr('')
    const temp: Msg = { id: `tmp-${Date.now()}`, sender_id: me, sender_role: role, body: text, created_at: new Date().toISOString() }
    setMsgs((m) => [...m, temp])
    const { data, error } = await sb.from('order_messages').insert({ order_id: orderId, thread: 'rider', sender_id: me, sender_role: role, body: text }).select('id, sender_id, sender_role, body, created_at').single()
    if (error) { setMsgs((m) => m.filter((x) => x.id !== temp.id)); setBody(text); setErr(closed ? t('chatClosed') : t('messageNotSent')); return }
    setMsgs((m) => (m.some((x) => x.id === data.id) ? m.filter((x) => x.id !== temp.id) : m.map((x) => (x.id === temp.id ? (data as Msg) : x))))
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.canvas }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12 }}>
          <BackButton />
          <View style={{ flex: 1, alignItems: rtl ? 'flex-start' : 'flex-end' }}>
            <Txt weight="black" size={16} numberOfLines={1}>{withName}</Txt>
            <Txt size={12} color={colors.inkSoft}>{withRole}</Txt>
          </View>
          {!!phone && <PressableScale onPress={() => Linking.openURL(`tel:${phone}`)} accessibilityLabel={t('call')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.greenTint, alignItems: 'center', justifyContent: 'center' }}><Phone size={20} color={colors.greenDeep} /></PressableScale>}
        </View>
      </SafeAreaView>

      <FlatList ref={list} data={msgs} keyExtractor={(m) => m.id} contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1, justifyContent: msgs.length ? 'flex-end' : 'center' }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={<View style={{ alignItems: 'center', gap: 6, padding: 24 }}><Txt weight="bold" center>{t('chatEmptyTitle', { name: withName })}</Txt><Txt size={13} color={colors.inkSoft} center>{t('chatEmptyBody')}</Txt></View>}
        renderItem={({ item: m, index }) => {
          const mine = m.sender_id === me
          return (
            <FadeIn i={Math.max(0, index - msgs.length + 4)} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
              <View style={{ backgroundColor: mine ? colors.saffron : colors.surface, borderRadius: 20, borderBottomRightRadius: mine ? 6 : 20, borderBottomLeftRadius: mine ? 20 : 6, paddingHorizontal: 14, paddingVertical: 9, borderWidth: mine ? 0 : 1, borderColor: colors.line, opacity: m.id.startsWith('tmp-') ? 0.7 : 1 }}>
                <Txt size={15} color={mine ? colors.onSaffron : colors.ink}>{m.body}</Txt>
                <Txt size={11} color={mine ? 'rgba(255,255,255,0.85)' : colors.inkSoft} style={{ alignSelf: 'flex-end', marginTop: 2 }}>{pkTime(m.created_at)}</Txt>
              </View>
            </FadeIn>
          )
        }} />

      <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line }}>
        {!!err && <Txt size={13} color="#8E1B1F" style={{ paddingHorizontal: 16, paddingTop: 8 }}>{err}</Txt>}
        {closed ? <Txt size={13} color={colors.inkSoft} center style={{ padding: 16 }}>{t('chatClosed')}</Txt> : (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12 }}>
            <TextInput value={body} onChangeText={setBody} placeholder={t('typeMessage')} placeholderTextColor="#A89B8F" multiline maxLength={1000}
              style={{ flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.canvas, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 16, color: colors.ink, fontFamily: font.regular, textAlign: rtl ? 'right' : 'left' }} />
            <PressableScale onPress={send} disabled={!body.trim()} accessibilityLabel={t('send')} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.saffron, alignItems: 'center', justifyContent: 'center' }}>
              <Send size={20} color={colors.onSaffron} />
            </PressableScale>
          </View>
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  )
}
