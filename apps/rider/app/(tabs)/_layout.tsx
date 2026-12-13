import { colors, font, useI18n } from '@eon/native'
import { Tabs } from 'expo-router'
import { Bike, CircleCheck, UserRound, Wallet } from 'lucide-react-native'

export default function TabsLayout() {
  const { t, locale } = useI18n()
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: colors.saffronDeep, tabBarInactiveTintColor: colors.inkSoft,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, height: 64, paddingTop: 6 },
      tabBarLabelStyle: { fontFamily: locale === 'ur' ? font.urdu : font.semibold, fontSize: 12 },
    }}>
      <Tabs.Screen name="index" options={{ title: t('activeOrders'), tabBarIcon: ({ color }) => <Bike color={color} size={24} /> }} />
      <Tabs.Screen name="completed" options={{ title: t('completed'), tabBarIcon: ({ color }) => <CircleCheck color={color} size={24} /> }} />
      <Tabs.Screen name="earnings" options={{ title: t('earnings'), tabBarIcon: ({ color }) => <Wallet color={color} size={24} /> }} />
      <Tabs.Screen name="profile" options={{ title: t('profile'), tabBarIcon: ({ color }) => <UserRound color={color} size={24} /> }} />
    </Tabs>
  )
}
