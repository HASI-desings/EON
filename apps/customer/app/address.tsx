import { Btn, Card, Chip, ErrorBox, FadeIn, Input, PressableScale, SplitText, Txt, colors, useI18n } from '@eon/native'
import { parseEwkbPoint } from '@eon/shared'
import * as Location from 'expo-location'
import { useRouter } from 'expo-router'
import { ArrowLeft, Check, LocateFixed, MapPin, Trash2 } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errText, sb } from '../src/sb'
import { useStore } from '../src/store'

type Area = { id: string; name: string; name_ur: string | null; center: string; zone: string }

export default function Address() {
  const { t, locale } = useI18n(), router = useRouter(), { place, setPlace } = useStore()
  const [saved, setSaved] = useState<any[]>([]), [areas, setAreas] = useState<Area[]>([])
  const [adding, setAdding] = useState(false), [label, setLabel] = useState<'home' | 'work' | 'other'>('home')
  const [line, setLine] = useState(''), [landmark, setLandmark] = useState(''), [area, setArea] = useState<Area | null>(null)
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')

  const load = async () => {
    const [a, z] = await Promise.all([sb.from('addresses').select('*').order('created_at', { ascending: false }), sb.from('areas').select('id, name, name_ur, center, zones(name)').order('sort')])
    setSaved(a.data ?? []); setAreas((z.data ?? []).map((x: any) => ({ ...x, zone: x.zones?.name ?? '' })))
    if (!a.data?.length) setAdding(true)
  }
  useEffect(() => { load() }, [])

  const choose = (a: any) => {
    const p = parseEwkbPoint(a.location)
    if (!p) return
    setPlace({ address_id: a.id, lat: p.lat, lng: p.lng, line: [a.line, a.landmark].filter(Boolean).join(', '), label: a.label })
    router.back()
  }
  async function useGps() {
    setErr('')
    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== 'granted') return setErr('Location permission denied — pick your area instead.')
    try { const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }); setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setArea(null) }
    catch { setErr('Could not get your location. Pick your area instead.') }
  }
  async function save() {
    setErr('')
    const pt = gps ?? (area ? parseEwkbPoint(area.center) : null)
    if (!pt) return setErr(t('pickArea'))
    if (line.trim().length < 3) return setErr(t('houseStreet'))
    setBusy(true)
    try {
      const { data: u } = await sb.auth.getUser()
      const { data, error } = await sb.from('addresses').insert({ user_id: u.user!.id, label, area_id: area?.id ?? null, line: line.trim(), landmark: landmark.trim(), location: `SRID=4326;POINT(${pt.lng} ${pt.lat})`, is_default: saved.length === 0 }).select().single()
      if (error) throw new Error(error.message)
      choose(data)
    } catch (e) { setErr(errText(e)) } finally { setBusy(false) }
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 }}>
        <PressableScale onPress={() => router.back()} accessibilityLabel={t('back')} style={{ padding: 10 }}><ArrowLeft color={colors.ink} /></PressableScale>
        <SplitText text={t('setLocation')} size={22} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        {saved.map((a, i) => (
          <FadeIn key={a.id} i={i}>
            <PressableScale onPress={() => choose(a)} accessibilityLabel={a.line}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: place?.address_id === a.id ? colors.saffron : '#F3E9DE' }}>
                <MapPin color={colors.saffronDeep} />
                <View style={{ flex: 1 }}><Txt weight="bold">{t(a.label)}</Txt><Txt size={13} color={colors.inkSoft} numberOfLines={2}>{a.line}{a.landmark ? ` · ${a.landmark}` : ''}</Txt></View>
                {place?.address_id === a.id ? <Check color={colors.greenDeep} /> : (
                  <PressableScale accessibilityLabel={t('remove')} onPress={async () => { await sb.from('addresses').delete().eq('id', a.id); load() }} style={{ padding: 8 }}><Trash2 size={18} color={colors.inkSoft} /></PressableScale>
                )}
              </Card>
            </PressableScale>
          </FadeIn>
        ))}
        {!adding ? <Btn kind="ghost" label={`+ ${t('addAddress')}`} onPress={() => setAdding(true)} /> : (
          <Card style={{ gap: 14 }}>
            <Txt size={17} weight="bold">{t('addAddress')}</Txt>
            <Btn kind={gps ? 'green' : 'ghost'} icon={<LocateFixed size={18} color={gps ? '#06210F' : colors.ink} />} label={gps ? `✓ ${t('useGps')}` : t('useGps')} onPress={useGps} />
            <Txt size={13} weight="bold" color={colors.inkSoft}>{t('pickArea')}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {areas.map((a) => <Chip key={a.id} label={locale === 'ur' && a.name_ur ? a.name_ur : a.name} on={area?.id === a.id} onPress={() => { setArea(a); setGps(null) }} />)}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>{(['home', 'work', 'other'] as const).map((l) => <Chip key={l} label={t(l)} on={label === l} onPress={() => setLabel(l)} color={colors.green} />)}</View>
            <Input label={t('houseStreet')} value={line} onChangeText={setLine} placeholder="House 12, Street 4, Model Town" />
            <Input label={t('landmark')} value={landmark} onChangeText={setLandmark} placeholder={t('landmarkPlaceholder')} />
            {!!err && <ErrorBox text={err} />}
            <Btn label={t('saveAddress')} onPress={save} loading={busy} />
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
