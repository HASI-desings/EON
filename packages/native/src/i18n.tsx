import AsyncStorage from '@react-native-async-storage/async-storage'
import { isRTL, translate, type I18nKey, type Locale } from '@eon/shared'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

type Ctx = { locale: Locale; rtl: boolean; setLocale: (l: Locale) => void; t: (k: I18nKey, v?: Record<string, string | number>) => string; ready: boolean; chosen: boolean }
const I18n = createContext<Ctx>(null!)
export const useI18n = () => useContext(I18n)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, set] = useState<Locale>('en'), [ready, setReady] = useState(false), [chosen, setChosen] = useState(false)
  useEffect(() => { AsyncStorage.getItem('eon.locale').then((l) => { if (l === 'en' || l === 'ur') { set(l); setChosen(true) } setReady(true) }) }, [])
  const setLocale = useCallback((l: Locale) => { set(l); setChosen(true); AsyncStorage.setItem('eon.locale', l) }, [])
  const t = useCallback((k: I18nKey, v?: Record<string, string | number>) => translate(locale, k, v), [locale])
  return <I18n.Provider value={{ locale, rtl: isRTL(locale), setLocale, t, ready, chosen }}>{children}</I18n.Provider>
}
