import { Btn, ErrorBox, FadeIn, Input, SplitText, Txt, colors, useI18n } from '@eon/native'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AvatarButton, pickAndUploadAvatar } from '../src/avatar'
import { signOutEverywhere } from '../src/google'
import { profileChanged, useMe } from '../src/profile'
import { errText, rpc, useSession } from '../src/sb'

/** 03XX XXXXXXX as the person types. */
const pretty = (v: string) => { const d = v.replace(/\D/g, '').replace(/^92/, '0').slice(0, 11); return d.length > 4 ? `${d.slice(0, 4)} ${d.slice(4)}` : d }
const local = (p?: string | null) => (p ? pretty(p.startsWith('92') ? '0' + p.slice(2) : p) : '')

export default function CompleteProfile() {
  const { t } = useI18n(), session = useSession(), uid = session?.user.id
  const { me } = useMe(uid)
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [avatar, setAvatar] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null), [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  useEffect(() => { if (me) { setName((n) => n || me.full_name || ''); setPhone((p) => p || local(me.phone)); setAvatar((a) => a ?? me.avatar_url) } }, [me])

  const digits = phone.replace(/\D/g, '')
  const phoneValid = /^(0?3\d{9})$/.test(digits)
  async function photo() {
    if (!uid) return
    setErr(''); setUploading(true)
    try { const url = await pickAndUploadAvatar(uid, setPreview); if (url) setAvatar(url) }
    catch (e) { setErr(typeof e === 'string' ? t(e as any) : t('photoFailed')) }
    finally { setUploading(false); setPreview(null) }
  }
  async function save() {
    setErr('')
    if (name.trim().length < 2) return setErr(t('nameShort'))
    if (!phoneValid) return setErr('Enter a valid mobile number like 0300 1234567.')
    if (uploading) return setErr(t('uploading'))
    setBusy(true)
    try { await rpc('complete_profile', { p_name: name.trim(), p_phone: digits, p_avatar: avatar ?? null }); profileChanged() }
    catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      setErr(/phone_taken/.test(m) ? t('phoneTaken') : /invalid_phone/.test(m) ? 'Enter a valid mobile number like 0300 1234567.' : /invalid_name/.test(m) ? t('nameShort') : errText(e))
    } finally { setBusy(false) }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 18, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <SplitText text={t('profileTitle')} size={30} />
          <Txt color={colors.inkSoft}>{t('profileBody')}</Txt>
          <FadeIn i={1}><AvatarButton url={preview ?? avatar} busy={uploading} onPress={photo} /></FadeIn>
          <FadeIn i={2} style={{ gap: 12 }}>
            <Input label={t('fullName')} value={name} onChangeText={setName} placeholder="Ali Raza" maxLength={60} autoComplete="name" textContentType="name" />
            <Input label={t('mobile')} value={phone} onChangeText={(v) => setPhone(pretty(v))} placeholder="0300 1234567" keyboardType="phone-pad" maxLength={12} autoComplete="tel" textContentType="telephoneNumber" />
            {!!session?.user.email && <Txt size={13} color={colors.inkSoft}>Google: {session.user.email}</Txt>}
          </FadeIn>
          {!!err && <ErrorBox text={err} />}
          <Btn label={busy ? t('saving') : t('continue')} onPress={save} loading={busy} disabled={busy || uploading || name.trim().length < 2 || !phoneValid} />
          <Pressable onPress={() => signOutEverywhere()} accessibilityRole="button" style={{ alignSelf: 'center', padding: 8 }}>
            <Txt size={14} weight="bold" color={colors.inkSoft}>{t('otherAccount')}</Txt>
          </Pressable>
          <View style={{ height: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
