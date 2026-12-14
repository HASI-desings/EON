import { makeClient } from '@eon/native'
import * as Application from 'expo-application'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'
export const { sb, fn, rpc, useSession, getMe } = makeClient('eon-rider')

/** Stable per-install device id: Android ID on Android, a random persisted id elsewhere. */
export async function deviceId(): Promise<string> {
  if (Platform.OS === 'android') { const a = Application.getAndroidId(); if (a) return `android-${a}` }
  let d = await AsyncStorage.getItem('eon.device')
  if (!d) { d = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`; await AsyncStorage.setItem('eon.device', d) }
  return d
}
export function errText(e: unknown) {
  const m = e instanceof Error ? e.message : String(e)
  const map: Record<string, string> = { network_error: 'No internet connection.', invalid_code: 'This code is invalid, used or expired.', not_found: 'This code is invalid, used or expired.', too_many_attempts: 'Too many attempts. Try again later.', expired: 'This code has expired.', used: 'This code was already used.', revoked: 'This code was revoked.' }
  return map[m] ?? (m.length < 90 ? m : 'Something went wrong.')
}
