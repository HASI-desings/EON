import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin'
import { Platform } from 'react-native'
import { sb } from './sb'

// OAuth client IDs are public identifiers (they ship inside every app); the secret lives only in Supabase.
export const GOOGLE_WEB_CLIENT_ID = '1018509798176-jitt845rc4i9i203u4206h0djv89g78t.apps.googleusercontent.com'
export const GOOGLE_IOS_CLIENT_ID = '1018509798176-kj2mf9pume9nsqj5j3g1rc5km1733rb1.apps.googleusercontent.com'

let configured = false
function setup() {
  if (configured) return
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID, scopes: ['profile', 'email'] })
  configured = true
}

/** Why sign-in stopped, as an i18n key ('' = the person closed the Google sheet themselves). */
export type GoogleFail = '' | 'googleNoPlay' | 'googleSetup' | 'googleFailed' | 'network'

/** Native Google account picker → Google ID token → Supabase session. Throws a GoogleFail. */
export async function signInWithGoogle(): Promise<void> {
  setup()
  try {
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
    const res = await GoogleSignin.signIn()
    if (res.type !== 'success') throw '' as GoogleFail // cancelled
    let token = res.data.idToken
    if (!token) token = (await GoogleSignin.getTokens()).idToken
    if (!token) throw 'googleFailed' as GoogleFail
    const { error } = await sb.auth.signInWithIdToken({ provider: 'google', token })
    if (error) throw /fetch|network/i.test(error.message) ? 'network' : (console.warn('supabase google', error.message), 'googleFailed')
  } catch (e) {
    if (typeof e === 'string') throw e
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) throw '' as GoogleFail
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw 'googleNoPlay' as GoogleFail
      // Android "DEVELOPER_ERROR" (10): this build's signing key / package isn't registered with Google.
      if (String(e.code) === '10' || /DEVELOPER_ERROR/i.test(String(e.message))) throw 'googleSetup' as GoogleFail
      if (/network|7\b/i.test(String(e.code) + String(e.message))) throw 'network' as GoogleFail
    }
    console.warn('google sign-in', e)
    throw 'googleFailed' as GoogleFail
  }
}

/** Signs out of EON and forgets the Google account, so the picker shows again next time. */
export async function signOutEverywhere() {
  try { setup(); await GoogleSignin.signOut() } catch { /* not signed in with Google */ }
  await sb.auth.signOut().catch(() => {})
}
