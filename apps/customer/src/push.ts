import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { sb } from './sb'

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) })

/** Registers the Expo push token on the profile (best effort — never blocks the app). */
export async function registerPush(userId: string) {
  try {
    if (Platform.OS === 'web' || !Device.isDevice) return
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('orders', { name: 'Orders', importance: Notifications.AndroidImportance.HIGH, sound: 'default' })
    const { status } = await Notifications.requestPermissionsAsync()
    if (status !== 'granted') return
    const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId
    const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data
    await sb.from('profiles').update({ expo_push_token: token }).eq('id', userId)
  } catch { /* push needs an EAS project id on Android; ignore when missing */ }
}
