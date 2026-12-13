import { Btn, ErrorBox, FadeIn, Input, Orbit, ShinyText, SplitText, Txt, colors, useI18n } from '@eon/native'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, fn, sb } from '../src/sb'

export default function Login() {
  const { t } = useI18n()
  const [phone, setPhone] = useState(''), [code, setCode] = useState(''), [name, setName] = useState('')
  const [step, setStep] = useState<'phone' | 'code'>('phone'), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  async function go() {
    setErr(''); setBusy(true)
    try {
      if (step === 'phone') { await fn('otp-login', { phone }); setStep('code') }
      else {
        const r = await fn<{ session: any }>('otp-login', { phone, code, full_name: name })
        await sb.auth.setSession({ access_token: r.session.access_token, refresh_token: r.session.refresh_token })
      }
    } catch (e) { setErr(errText(e)) } finally { setBusy(false) }
  }
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 18 }}>
        <Orbit size={56} />
        <SplitText key={step} text={step === 'phone' ? t('loginTitle') : t('otpTitle')} size={30} />
        <Txt color={colors.inkSoft}>{step === 'phone' ? t('loginBody') : t('otpBody', { phone })}</Txt>
        {step === 'phone' ? (
          <FadeIn style={{ gap: 12 }}>
            <Input label={t('loginTitle')} value={phone} onChangeText={setPhone} placeholder={t('phonePlaceholder')} keyboardType="phone-pad" autoFocus maxLength={14} />
            <Input label="Name (optional)" value={name} onChangeText={setName} placeholder="Ali Raza" maxLength={60} />
          </FadeIn>
        ) : (
          <FadeIn style={{ gap: 10 }}>
            <Input label={t('otpTitle')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} placeholder="••••••" keyboardType="number-pad" maxLength={6} autoFocus style={{ fontSize: 26, letterSpacing: 10, textAlign: 'center' }} />
            <ShinyText>{t('devOtpHint')}</ShinyText>
          </FadeIn>
        )}
        {!!err && <ErrorBox text={err} />}
        <Btn label={step === 'phone' ? t('sendCode') : t('verify')} onPress={go} loading={busy} disabled={step === 'phone' ? phone.replace(/\D/g, '').length < 10 : code.length !== 6} />
        {step === 'code' && <Btn kind="ghost" label={t('back')} onPress={() => { setStep('phone'); setCode('') }} />}
        <View style={{ height: 40 }} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
