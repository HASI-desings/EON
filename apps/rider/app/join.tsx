import { Btn, ErrorBox, FadeIn, Input, Orbit, SplitText, Txt, colors, useI18n } from '@eon/native'
import { normalizeRiderCode } from '@eon/shared'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Linking from 'expo-linking'
import { useEffect, useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { deviceId, errText, fn, sb } from '../src/sb'

export default function Join() {
  const { t, locale, setLocale } = useI18n()
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [scan, setScan] = useState(false)
  const [perm, ask] = useCameraPermissions(), lock = useRef(false)
  const url = Linking.useURL()

  async function join(raw: string) {
    if (lock.current) return
    lock.current = true; setErr(''); setBusy(true)
    try {
      const r = await fn<any>('redeem-rider-code', { code: normalizeRiderCode(raw), device_id: await deviceId() })
      await sb.auth.setSession({ access_token: r.session.access_token, refresh_token: r.session.refresh_token })
    } catch (e) { setErr(errText(e)) } finally { setBusy(false); lock.current = false }
  }
  // Deep link from the restaurant's QR: eonrider://join?code=EON-XXXX-XXXX
  useEffect(() => { const c = url ? Linking.parse(url).queryParams?.code : null; if (typeof c === 'string') { setCode(c); join(c) } }, [url])

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
        <Orbit size={64} />
        <SplitText text="EON Rider" size={34} />
        <Txt size={18} weight="bold">{t('riderEnterCode')}</Txt>
        <Txt color={colors.inkSoft}>{t('riderCodeBody')}</Txt>
        {scan && perm?.granted ? (
          <View style={{ height: 280, borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: colors.saffron }}>
            <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data }) => {
              const m = /code=([A-Z0-9-]+)/i.exec(data) ?? /(EON-[A-Z0-9]{4}-[A-Z0-9]{4})/i.exec(data)
              if (m) { setScan(false); setCode(m[1].toUpperCase()); join(m[1]) }
            }} />
          </View>
        ) : <Btn kind="ghost" label="📷  Scan QR code" onPress={async () => { if (!perm?.granted) await ask(); setScan(true) }} />}
        <FadeIn style={{ gap: 12 }}>
          <Input value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="EON-7KQ2-91XD" autoCapitalize="characters" maxLength={16} style={{ fontSize: 22, letterSpacing: 2, textAlign: 'center' }} />
          {!!err && <ErrorBox text={err} />}
          <Btn label={t('joinAsRider')} onPress={() => join(code)} loading={busy} disabled={normalizeRiderCode(code).length < 14} />
        </FadeIn>
        <Btn kind="ghost" label={locale === 'en' ? 'اردو' : 'English'} onPress={() => setLocale(locale === 'en' ? 'ur' : 'en')} />
      </ScrollView>
    </SafeAreaView>
  )
}
