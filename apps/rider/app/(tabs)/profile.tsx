import { Btn, Card, Chip, SplitText, Txt, colors, useI18n } from '@eon/native'
import { localPhone } from '@eon/shared'
import { LogOut } from 'lucide-react-native'
import { Alert, Linking, ScrollView, View } from 'react-native'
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
        <Card style={{ gap: 6 }}>
          <Txt size={20} weight="black">{rider?.full_name}</Txt>
          <Txt color={colors.inkSoft}>{rider?.phone ? localPhone(rider.phone) : ''} · {rider?.bike_number}</Txt>
          <Txt color={colors.inkSoft}>{rider?.restaurants?.name}</Txt>
          {rider?.restaurants?.phone && <Btn kind="ghost" label={`📞 ${rider.restaurants.name}`} onPress={() => Linking.openURL(`tel:${rider.restaurants.phone}`)} />}
        </Card>
        <Card style={{ gap: 10 }}>
          <Txt weight="bold">{t('language')}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="English" on={locale === 'en'} onPress={() => setLocale('en')} /><Chip label="اردو" on={locale === 'ur'} onPress={() => setLocale('ur')} /></View>
        </Card>
        <Card><Txt size={13} color={colors.inkSoft}>{t('locationWhy')}</Txt></Card>
        <Btn kind="danger" label={t('logout')} icon={<LogOut size={18} color="#8E1B1F" />} onPress={() => Alert.alert(t('logout'), 'You will need a new code from your restaurant to sign in again.', [{ text: t('cancel'), style: 'cancel' }, { text: t('logout'), style: 'destructive', onPress: () => { stopTracking(); sb.auth.signOut() } }])} />
        <Txt size={12} color={colors.inkSoft} center>EON Rider v0.1.0</Txt>
      </ScrollView>
    </SafeAreaView>
  )
}
