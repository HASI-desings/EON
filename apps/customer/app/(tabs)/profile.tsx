import { Btn, Card, Chip, CountUp, FadeIn, Input, PressableScale, ShinyText, SplitText, Txt, colors, useI18n } from '@eon/native'
import { formatRs, localPhone } from '@eon/shared'
import * as Clipboard from 'expo-clipboard'
import { useFocusEffect, useRouter } from 'expo-router'
import { Bell, ChevronRight, CircleHelp, Gift, Heart, LogOut, MapPin, MessageCircle } from 'lucide-react-native'
import { useCallback, useState } from 'react'
import { Alert, Linking, ScrollView, Share, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, rpc, sb } from '../../src/sb'

const SUPPORT = '923000000000'

export default function Profile() {
  const { t, locale, setLocale } = useI18n(), router = useRouter()
  const [p, setP] = useState<any>(null), [name, setName] = useState(''), [ref, setRef] = useState(''), [faq, setFaq] = useState(false)
  useFocusEffect(useCallback(() => {
    sb.auth.getUser().then(({ data }) => data.user && sb.from('profiles').select('*').eq('id', data.user.id).single().then(({ data: x }) => { setP(x); setName(x?.full_name ?? '') }))
  }, []))
  const Row = ({ icon: Icon, label, onPress }: any) => (
    <PressableScale onPress={onPress} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
      <View style={{ backgroundColor: colors.saffronTint, borderRadius: 12, padding: 8 }}><Icon size={20} color={colors.saffronDeep} /></View>
      <Txt weight="semibold" style={{ flex: 1 }}>{label}</Txt><ChevronRight size={18} color={colors.inkSoft} />
    </PressableScale>
  )
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 60 }}>
        <SplitText text={t('profile')} size={28} />
        <Card style={{ gap: 10 }}>
          <Input label="Name" value={name} onChangeText={setName} onEndEditing={() => p && sb.from('profiles').update({ full_name: name.trim() }).eq('id', p.id)} />
          <Txt color={colors.inkSoft}>{p?.phone ? localPhone(p.phone) : ''}</Txt>
        </Card>
        <FadeIn i={1}><Card style={{ backgroundColor: colors.ink, gap: 4 }}>
          <Txt size={13} color="#E8D9CC">{t('creditBalance')}</Txt>
          <CountUp to={p?.credit_balance ?? 0} format={formatRs} color="#FFFFFF" />
        </Card></FadeIn>
        <FadeIn i={2}><Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Gift color={colors.greenDeep} /><Txt weight="bold">{t('referFriend')}</Txt></View>
          <Txt size={14} color={colors.inkSoft}>{t('referBody')}</Txt>
          {p?.referral_code && <PressableScale accessibilityLabel="copy" onPress={() => { Clipboard.setStringAsync(p.referral_code); Share.share({ message: `Order food on EON with my code ${p.referral_code} — Rs 100 off your first order!` }) }}>
            <ShinyText style={{ paddingHorizontal: 18, paddingVertical: 10 }} textStyle={{ fontSize: 18, letterSpacing: 3 }}>{p.referral_code}</ShinyText>
          </PressableScale>}
          {!p?.referred_by && <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}><Input value={ref} onChangeText={setRef} placeholder="Friend’s code" autoCapitalize="characters" /></View>
            <Btn kind="ghost" label={t('apply')} disabled={ref.length < 4} onPress={async () => { try { const ok = await rpc<boolean>('apply_referral', { p_code: ref.trim().toUpperCase() }); Alert.alert(ok ? t('thanks') : t('promoInvalid')) } catch (e) { Alert.alert(errText(e)) } }} />
          </View>}
        </Card></FadeIn>
        <Card style={{ paddingVertical: 4 }}>
          <Row icon={MapPin} label={t('addresses')} onPress={() => router.push('/address')} />
          <Row icon={Bell} label={t('inbox')} onPress={() => router.push('/inbox')} />
          <Row icon={Heart} label={t('favorites')} onPress={() => router.push('/favorites')} />
          <Row icon={MessageCircle} label={t('support')} onPress={() => Linking.openURL(`https://wa.me/${SUPPORT}`)} />
          <Row icon={CircleHelp} label={t('faq')} onPress={() => setFaq(!faq)} />
          {faq && <View style={{ gap: 8, paddingBottom: 10 }}>
            <Txt size={14}><Txt weight="bold" size={14}>How do I pay? </Txt>Cash on delivery to the rider.</Txt>
            <Txt size={14}><Txt weight="bold" size={14}>Where does EON deliver? </Txt>Narowal, Shakargarh and Zafarwal.</Txt>
            <Txt size={14}><Txt weight="bold" size={14}>Can I cancel? </Txt>Yes, until the restaurant accepts your order.</Txt>
          </View>}
        </Card>
        <Card style={{ gap: 10 }}>
          <Txt weight="bold">{t('language')}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="English" on={locale === 'en'} onPress={() => setLocale('en')} /><Chip label="اردو" on={locale === 'ur'} onPress={() => setLocale('ur')} /></View>
        </Card>
        <Btn kind="danger" label={t('logout')} icon={<LogOut size={18} color="#8E1B1F" />} onPress={() => sb.auth.signOut()} />
        <Txt size={12} color={colors.inkSoft} center>EON v0.1.0</Txt>
      </ScrollView>
    </SafeAreaView>
  )
}
