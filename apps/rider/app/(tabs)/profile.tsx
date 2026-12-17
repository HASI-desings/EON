import { Btn, Card, Chip, SplitText, Txt, colors, useI18n, ask } from '@eon/native'
import { localPhone } from '@eon/shared'
import { UpdateCard } from '@eon/updater'
import { LogOut, Phone } from 'lucide-react-native'
import { Linking, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { sb } from '../../src/sb'
import { stopTracking } from '../../src/tracker'
import { useRider } from '../../src/useRider'

export default function Profile() {
  const { t, locale, setLocale } = useI18n(), { rider } = useRider()
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <SplitText text={t('profile')} size={26} />
        <UpdateCard name="EON Rider" />
        <Card style={{ gap: 6 }}>
          <Txt size={20} weight="black">{rider?.full_name}</Txt>
          <Txt color={colors.inkSoft}>{rider?.phone ? localPhone(rider.phone) : ''} · {rider?.bike_number}</Txt>
          <Txt color={colors.inkSoft}>{rider?.restaurants?.name}</Txt>
          {(() => {
            // Dial the restaurant's real number (as saved in its Settings); never guess one.
            const ph = String(rider?.restaurants?.phone ?? ''), digits = ph.replace(/\D/g, '')
            const ok = /^(92|0)?(3\d{9}|[1-9]\d{8,9})$/.test(digits)
            const dial = digits.startsWith('92') ? `+${digits}` : digits
            return ok
              ? <Btn kind="ghost" icon={<Phone size={18} color={colors.ink} />} label={`${t('callRestaurant', { name: rider.restaurants.name })} · ${ph.trim()}`} onPress={() => Linking.openURL(`tel:${dial}`)} />
              : rider ? <Txt size={13} color={colors.inkSoft}>{t('noRestaurantPhone')}</Txt> : null
          })()}
        </Card>
        <Card style={{ gap: 10 }}>
          <Txt weight="bold">{t('language')}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="English" on={locale === 'en'} onPress={() => setLocale('en')} /><Chip label="اردو" on={locale === 'ur'} onPress={() => setLocale('ur')} /></View>
        </Card>
        <Card><Txt size={13} color={colors.inkSoft}>{t('locationWhy')}</Txt></Card>
        <Btn kind="danger" label={t('logout')} icon={<LogOut size={18} color="#8E1B1F" />} onPress={async () => { if (await ask({ title: t('logout'), body: 'You will need a new code from your restaurant to sign in again.', confirm: t('logout'), cancel: t('cancel'), danger: true })) { stopTracking(); sb.auth.signOut() } }} />
        <Txt size={12} color={colors.inkSoft} center>EON Rider v0.1.0</Txt>
      </ScrollView>
    </SafeAreaView>
  )
}
