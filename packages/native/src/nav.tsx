import { useRootNavigationState, useRouter, type Href } from 'expo-router'
import { ChevronLeft } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useI18n } from './i18n'
import { PressableScale, Txt, colors } from './ui'

/**
 * Back navigation that names where it goes ("‹ Pizza Point", "‹ Orders").
 * Screens with a dynamic title (a restaurant, an order) register it with `usePageTitle`;
 * everything else is named from its route.
 */
const titles = new Map<string, string>()
const keyOf = (name: string, id?: unknown) => `${name}|${typeof id === 'string' ? id : ''}`

/** Remember this screen's title so the next screen's back button can say it. */
export function usePageTitle(route: string, id: string | undefined, title: string | undefined | null) {
  useEffect(() => { if (title) titles.set(keyOf(route, id), title) }, [route, id, title])
}

const ROUTE_KEYS: Record<string, string> = {
  index: 'home', orders: 'orders', profile: 'profile', completed: 'completed', earnings: 'earnings', cart: 'cart', search: 'search',
  finder: 'finderButton', address: 'addresses', favorites: 'favorites', inbox: 'inbox', 'restaurant/[id]': 'menu', 'order/[id]': 'orders',
  'item/[id]': 'menu', 'chat/[id]': 'chat', 'cash/[id]': 'activeOrders', 'thanks/[id]': 'orders',
}

/** Name of the screen underneath the current one in the root stack. */
export function useBackLabel(tabHome?: string) {
  const st = useRootNavigationState() as any
  const { t } = useI18n()
  const name = (r: any): string | null => {
    if (!r) return null
    if (r.name === '(tabs)') {
      const child = r.state?.routes?.[r.state.index ?? 0]
      if (!child || child.name === 'index') return tabHome ?? t('home')
      return name(child)
    }
    const saved = titles.get(keyOf(r.name, r.params?.id))
    if (saved) return saved
    const k = ROUTE_KEYS[r.name]
    return k ? t(k as any) : null
  }
  const routes = st?.routes ?? []
  const i = st?.index ?? routes.length - 1
  return name(routes[i - 1]) ?? t('back')
}

/** A clear, pill-shaped back button: orange chevron disc + the previous page's name. */
export function BackButton({ fallback = '/(tabs)', label, tabHome, style, glass }: { fallback?: Href; label?: string; tabHome?: string; style?: StyleProp<ViewStyle>; glass?: boolean }) {
  const router = useRouter(), auto = useBackLabel(tabHome), { t } = useI18n()
  const text = label ?? auto
  return (
    <PressableScale onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))} accessibilityLabel={`${t('back')}: ${text}`}
      style={[{
        flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', maxWidth: 260, minHeight: 44,
        paddingLeft: 5, paddingRight: 14, paddingVertical: 5, borderRadius: 999,
        backgroundColor: glass ? 'rgba(255,255,255,0.92)' : colors.surface, borderWidth: 1.5, borderColor: colors.line,
        shadowColor: '#1F1A17', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3,
      }, style]}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.saffron, alignItems: 'center', justifyContent: 'center' }}>
        <ChevronLeft size={20} color={colors.onSaffron} strokeWidth={2.6} />
      </View>
      <Txt weight="bold" size={14} numberOfLines={1} style={{ flexShrink: 1 }}>{text}</Txt>
    </PressableScale>
  )
}

/** Standard page header: back button on the left, optional title and actions. Sits under the status bar. */
export function PageHeader({ title, sub, right, tabHome, fallback }: { title?: string; sub?: string; right?: ReactNode; tabHome?: string; fallback?: Href }) {
  return (
    <SafeAreaView edges={['top']} style={{ backgroundColor: colors.canvas }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <BackButton tabHome={tabHome} fallback={fallback} />
          <View style={{ flex: 1 }} />
          {right}
        </View>
        {!!title && <View><Txt size={24} weight="black" numberOfLines={2}>{title}</Txt>{!!sub && <Txt size={13} color={colors.inkSoft}>{sub}</Txt>}</View>}
      </View>
    </SafeAreaView>
  )
}
