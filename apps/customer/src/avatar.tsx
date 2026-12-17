import { Txt, colors, useI18n } from '@eon/native'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { Camera, UserRound } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Easing, Linking, Pressable, View } from 'react-native'
import { sb } from './sb'

/** Picks a square photo, uploads it to media/avatars/<uid>/ and returns its public URL. Throws an i18n key. */
export async function pickAndUploadAvatar(uid: string, onPicked?: (localUri: string) => void): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!perm.granted) {
    if (!perm.canAskAgain) Linking.openSettings().catch(() => {})
    throw 'photoPermission'
  }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, exif: false })
  if (r.canceled || !r.assets?.[0]) return null
  const a = r.assets[0]
  onPicked?.(a.uri)
  const type = a.mimeType && /png|webp/.test(a.mimeType) ? a.mimeType : 'image/jpeg'
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'
  const path = `avatars/${uid}/${Date.now()}.${ext}`
  for (let i = 0; i < 3; i++) {
    try {
      const body = await (await fetch(a.uri)).arrayBuffer()
      if (body.byteLength > 5 * 1024 * 1024) throw 'photoFailed'
      const { error } = await sb.storage.from('media').upload(path, body, { contentType: type, upsert: false })
      if (!error || (i > 0 && /exists|duplicate/i.test(error.message))) return sb.storage.from('media').getPublicUrl(path).data.publicUrl
      if (/row-level|unauthori|not allowed/i.test(error.message)) break
    } catch (e) { if (e === 'photoFailed') throw e }
    await new Promise((res) => setTimeout(res, 700 * (i + 1)))
  }
  throw 'photoFailed'
}

/** Round avatar with a camera badge; shows a spinning ring over the photo while it uploads. */
export function AvatarButton({ url, busy, size = 104, onPress }: { url?: string | null; busy?: boolean; size?: number; onPress: () => void }) {
  const { t } = useI18n()
  const spin = useRef(new Animated.Value(0)).current
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [url])
  useEffect(() => {
    if (!busy) return
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }))
    loop.start(); return () => { loop.stop(); spin.setValue(0) }
  }, [busy, spin])
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
  return (
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={url ? t('changePhoto') : t('addPhoto')} style={{ alignSelf: 'center', alignItems: 'center', gap: 8 }}>
      <View style={{ width: size, height: size }}>
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.saffronTint, alignItems: 'center', justifyContent: 'center' }}>
          {url && !failed ? <Image source={{ uri: url }} style={{ width: size, height: size, opacity: busy ? 0.55 : 1 }} contentFit="cover" transition={200} onError={() => setFailed(true)} />
            : <UserRound size={size * 0.46} color={colors.saffronDeep} />}
        </View>
        {busy && <Animated.View style={{ position: 'absolute', inset: -4, borderRadius: size, borderWidth: 3, borderColor: colors.saffron, borderTopColor: 'transparent', borderLeftColor: 'transparent', transform: [{ rotate }] }} />}
        {busy && <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#fff" /></View>}
        <View style={{ position: 'absolute', right: 0, bottom: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.saffron, borderWidth: 3, borderColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}>
          <Camera size={15} color="#fff" />
        </View>
      </View>
      <Txt size={13} weight="bold" color={colors.saffronDeep}>{busy ? t('uploading') : url ? t('changePhoto') : t('addPhoto')}</Txt>
    </Pressable>
  )
}
