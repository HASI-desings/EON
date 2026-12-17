import { Btn, Card, Chip, CountUp, FadeIn, Input, PressableScale, ShinyText, SplitText, Txt, colors, useI18n, ask, tell } from '@eon/native'
import { UpdateCard } from '@eon/updater'
import { DOWNLOAD_SITE, formatRs, localPhone } from '@eon/shared'
import * as Clipboard from 'expo-clipboard'
import { useFocusEffect, useRouter } from 'expo-router'
import Constants from 'expo-constants'
import { Bell, ChevronRight, CircleHelp, Gift, Heart, LogOut, MapPin, ShieldCheck, Trash2 } from 'lucide-react-native'
import { useCallback, useState } from 'react'
import { Linking, ScrollView, Share, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, rpc, sb, getMe } from '../../src/sb'
import { AvatarButton, pickAndUploadAvatar } from '../../src/avatar'
import { signOutEverywhere } from '../../src/google'
import { profileChanged } from '../../src/profile'

export default function Profile() {
  const { t, locale, setLocale } = useI18n(), router = useRouter()
  const [p, setP] = useState<any>(null), [name, setName] = useState(''), [phone, setPhone] = useState(''), [ref, setRef] = useState(''), [faq, setFaq] = useState(false)
  const [uploading, setUploading] = useState(false), [preview, setPreview] = useState<string | null>(null), [saving, setSaving] = useState(false), [msg, setMsg] = useState('')
  const load = useCallback(() => {
    getMe().then(({ data }) => data.user && sb.from('profiles').select('*').eq('id', data.user.id).single().then(({ data: x }) => { setP(x); setName(x?.full_name ?? ''); setPhone(x?.phone ? localPhone(x.phone) : '') }))
  }, [])
  useFocusEffect(load)
  const changed = !!p && (name.trim() !== (p.full_name ?? '') || phone.replace(/\D/g, '') !== (p.phone ? localPhone(p.phone) : '').replace(/\D/g, ''))
  async function saveProfile(avatar?: string) {
    setMsg(''); setSaving(true)
    try {
      await rpc('complete_profile', { p_name: name.trim(), p_phone: phone.replace(/\D/g, ''), p_avatar: avatar ?? null })
      setMsg(t('saved')); profileChanged(); load()
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      setMsg(/phone_taken/.test(m) ? t('phoneTaken') : /invalid_phone/.test(m) ? 'Enter a valid mobile number like 0300 1234567.' : /invalid_name/.test(m) ? t('nameShort') : errText(e))
    } finally { setSaving(false) }
  }
  async function changePhoto() {
    if (!p) return
    setMsg(''); setUploading(true)
    try { const url = await pickAndUploadAvatar(p.id, setPreview); if (url) await saveProfile(url) }
    catch (e) { setMsg(typeof e === 'string' ? t(e as any) : t('photoFailed')) }
    finally { setUploading(false); setPreview(null) }
  }
  const [deleting, setDeleting] = useState(false)
  // App Store 5.1.1(v): people who can create an account must be able to delete it from inside the app.
  const deleteAccount = async () => {
    if (!(await ask({ title: t('deleteTitle'), body: t('deleteBody'), confirm: t('deleteConfirm'), cancel: t('cancel'), danger: true }))) return
    setDeleting(true)
    try {
      await rpc('delete_my_account', {})
      await signOutEverywhere()
      tell(t('deleted'))
    } catch (e) {
      tell(t('somethingWrong'), /active_order/.test(String((e as Error)?.message ?? e)) ? t('deleteActive') : errText(e))
    } finally { setDeleting(false) }
  }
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
        <UpdateCard name="EON" />
        <Card style={{ gap: 12 }}>
          <AvatarButton url={preview ?? p?.avatar_url} busy={uploading} size={88} onPress={changePhoto} />
          <Input label={t('fullName')} value={name} onChangeText={setName} maxLength={60} />
          <Input label={t('mobile')} value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 11))} placeholder="03001234567" keyboardType="number-pad" maxLength={11} />
          {!!msg && <Txt size={14} color={msg === t('saved') ? colors.greenDeep : '#B42318'}>{msg}</Txt>}
          {changed && <Btn label={saving ? t('saving') : t('save')} loading={saving} onPress={() => saveProfile()} />}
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
            <View style={{ flex: 1 }}><Input value={ref} onChangeText={setRef} placeholder="Friend’s code" autoCapitalize="characters" maxLength={12} /></View>
            <Btn kind="ghost" label={t('apply')} disabled={ref.length < 4} onPress={async () => { try { const ok = await rpc<boolean>('apply_referral', { p_code: ref.trim().toUpperCase() }); tell(ok ? t('thanks') : t('promoInvalid')) } catch (e) { tell(t('somethingWrong'), errText(e)) } }} />
          </View>}
        </Card></FadeIn>
        <Card style={{ paddingVertical: 4 }}>
          <Row icon={MapPin} label={t('addresses')} onPress={() => router.push('/address')} />
          <Row icon={Bell} label={t('inbox')} onPress={() => router.push('/inbox')} />
          <Row icon={Heart} label={t('favorites')} onPress={() => router.push('/favorites')} />
          <Row icon={CircleHelp} label={t('faq')} onPress={() => setFaq(!faq)} />
          <Row icon={ShieldCheck} label={t('privacy')} onPress={() => Linking.openURL(`${DOWNLOAD_SITE}/privacy`)} />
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
        <Btn kind="danger" label={t('logout')} icon={<LogOut size={18} color="#8E1B1F" />} onPress={() => signOutEverywhere()} />
        <Btn kind="ghost" label={t('deleteAccount')} loading={deleting} icon={<Trash2 size={18} color={colors.inkSoft} />} onPress={deleteAccount} />
        <Txt size={12} color={colors.inkSoft} center>EON v{Constants.expoConfig?.version ?? '1.0.0'}</Txt>
      </ScrollView>
    </SafeAreaView>
  )
}
