import { Btn, FadeIn, Orbit, SplitText, Txt, colors, useI18n } from '@eon/native'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function Language() {
  const { setLocale } = useI18n(), router = useRouter()
  const pick = (l: 'en' | 'ur') => { setLocale(l); router.replace('/login') }
  return (
    <LinearGradient colors={[colors.saffronTint, colors.canvas, colors.canvas]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ marginTop: 48, gap: 16 }}>
          <Orbit size={84} />
          <SplitText text="EON" size={56} />
          <Txt size={18} color={colors.inkSoft}>Narowal ki apni app · نارووال کی اپنی ایپ</Txt>
        </View>
        <FadeIn i={3} style={{ gap: 12 }}>
          <Txt size={15} weight="bold" color={colors.inkSoft}>Choose your language · زبان منتخب کریں</Txt>
          <Btn label="English" onPress={() => pick('en')} />
          <Btn label="اردو" kind="ghost" onPress={() => pick('ur')} />
        </FadeIn>
      </SafeAreaView>
    </LinearGradient>
  )
}
