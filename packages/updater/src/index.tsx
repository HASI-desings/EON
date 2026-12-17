// In-app updates for the Android APKs (customer + rider).
//
// How it works:
//   1. Each full GitHub release carries version.json ({ build, tag, android: { customer, rider } }).
//      The APK's versionCode is that same build number (set in the release workflow).
//   2. On every app open (and on return after 10+ min away) the app compares the two. If the
//      release is newer: a reminder pops up, and an "Update app" card shows in Profile.
//   3. "Update now" hands the download to Android's DownloadManager: it keeps going in the
//      background with a progress bar in the notification shade. The app is covered by a
//      progress screen meanwhile. When it finishes, Android's installer opens (or a
//      "tap to install" notification appears if the app is in the background).
//   4. After the new version installs, a notification says the app is updated.
//
// Safety: everything here is Android-only and wrapped so that any failure (no network,
// GitHub down, old app without the native part, iOS, web) simply shows nothing.
import { Btn, Card, Txt, colors } from '@eon/native'
import { requireOptionalNativeModule } from 'expo-modules-core'
import { Component, type ReactNode, useEffect, useRef, useSyncExternalStore } from 'react'
import { Animated, AppState, Modal, Platform, View } from 'react-native'

type Cur = { id: number; build: number; status: 'pending' | 'running' | 'paused' | 'done' | 'failed' | 'missing'; done: number; total: number }
type Native = {
  installedBuild(): number
  start(url: string, build: number, texts: Record<string, string>): number
  current(): Cur
  cancel(): void
  canInstall(): boolean
  openInstallSettings(): boolean
  install(): boolean
}

let N: Native | null = null
try { N = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('EonUpdater') : null } catch { N = null }

const MANIFEST = 'https://github.com/HASI-desings/EON/releases/latest/download/version.json'
const REMIND_AFTER_MS = 10 * 60_000

export type AppKind = 'customer' | 'rider'
type Phase = 'none' | 'available' | 'downloading' | 'ready' | 'failed'
type State = { phase: Phase; build: number; tag: string; url: string; done: number; total: number; prompt: boolean; overlay: boolean; needsPermission: boolean }

let state: State = { phase: 'none', build: 0, tag: '', url: '', done: 0, total: 0, prompt: false, overlay: false, needsPermission: false }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => { try { f() } catch {} }) }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

let app: AppKind = 'customer'
const texts = () => app === 'rider'
  ? { downloadTitle: 'Updating EON Rider', downloadBody: 'Downloading the new version…', readyTitle: 'EON Rider update ready', readyBody: 'Tap to install the new version.', doneTitle: 'EON Rider is updated', doneBody: 'You’re all set. Open the app to keep delivering.' }
  : { downloadTitle: 'Updating EON', downloadBody: 'Downloading the new version…', readyTitle: 'EON update ready', readyBody: 'Tap to install the new version.', doneTitle: 'EON is updated', doneBody: 'You can order your food now.' }

const safe = <T,>(f: () => T, fallback: T): T => { try { return f() } catch { return fallback } }

let poll: ReturnType<typeof setInterval> | null = null
function stopPoll() { if (poll) clearInterval(poll); poll = null }
function startPoll() {
  stopPoll()
  poll = setInterval(() => {
    const c = N && safe(() => N!.current(), null)
    if (!c) return stopPoll()
    if (c.status === 'done') { stopPoll(); set({ phase: 'ready', done: c.total, total: c.total, overlay: true }); installNow(); return }
    if (c.status === 'failed' || c.status === 'missing') { stopPoll(); set({ phase: 'failed', overlay: true }); return }
    set({ phase: 'downloading', done: c.done, total: c.total })
  }, 500)
}

async function fetchLatest(): Promise<{ build: number; tag: string; url: string } | null> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12_000)
  try {
    const r = await fetch(`${MANIFEST}?t=${Date.now()}`, { signal: ctl.signal, headers: { 'Cache-Control': 'no-cache' } })
    if (!r.ok) return null
    const j = await r.json()
    const build = Number(j?.build), url = String(j?.android?.[app] ?? '')
    if (!Number.isFinite(build) || build <= 0 || !/^https:\/\//.test(url)) return null
    return { build, tag: String(j?.tag ?? `v1.0.${build}`), url }
  } catch { return null } finally { clearTimeout(t) }
}

/** Looks for a newer release. `remind` opens the reminder if one is found. */
async function check(remind: boolean) {
  if (!N) return
  const installed = safe(() => N!.installedBuild(), 0)
  // A download this app already started (maybe before it was closed)?
  const c = safe(() => N!.current(), null)
  if (c && c.id >= 0) {
    if (c.build <= installed) safe(() => N!.cancel(), undefined) // already installed: clean up
    else if (c.status === 'done') { set({ phase: 'ready', build: c.build, tag: `v1.0.${c.build}`, overlay: true }); return }
    else if (c.status === 'running' || c.status === 'pending' || c.status === 'paused') { set({ phase: 'downloading', build: c.build, tag: `v1.0.${c.build}`, overlay: true }); startPoll(); return }
  }
  if (state.phase === 'downloading') return
  const latest = await fetchLatest()
  if (!latest || latest.build <= installed) { if (state.phase !== 'failed') set({ phase: 'none', prompt: false }); return }
  set({ ...latest, phase: state.phase === 'failed' ? 'failed' : 'available', prompt: remind || state.prompt })
}

export function startUpdate() {
  if (!N || !state.url) return
  try {
    N.start(state.url, state.build, texts())
    set({ phase: 'downloading', done: 0, total: 0, prompt: false, overlay: true, needsPermission: false })
    startPoll()
  } catch { set({ phase: 'failed', prompt: false, overlay: true }) }
}

export function installNow() {
  if (!N) return
  try {
    if (!N.canInstall()) { set({ needsPermission: true, overlay: true }); N.openInstallSettings(); return }
    set({ needsPermission: false })
    if (!N.install()) set({ phase: 'failed', overlay: true })
  } catch { set({ phase: 'failed', overlay: true }) }
}

function cancelUpdate() {
  stopPoll()
  safe(() => N?.cancel(), undefined)
  set({ phase: state.url ? 'available' : 'none', overlay: false, prompt: false, done: 0, total: 0 })
}

/** Current update state, for the Profile card. */
export function useAppUpdate() {
  const s = useSyncExternalStore(subscribe, () => state, () => state)
  return {
    ...s,
    supported: !!N,
    percent: s.total > 0 ? Math.min(100, Math.round((s.done / s.total) * 100)) : 0,
    update: () => (s.phase === 'ready' ? (set({ overlay: true }), installNow()) : s.phase === 'downloading' ? set({ overlay: true }) : startUpdate()),
  }
}

const mb = (n: number) => (n / 1048576).toFixed(1)

function Bar({ percent }: { percent: number }) {
  const w = useRef(new Animated.Value(0)).current
  useEffect(() => { Animated.timing(w, { toValue: percent, duration: 400, useNativeDriver: false }).start() }, [percent, w])
  return (
    <View style={{ height: 10, borderRadius: 99, backgroundColor: colors.saffronTint, overflow: 'hidden' }}>
      <Animated.View style={{ height: '100%', borderRadius: 99, backgroundColor: colors.saffron, width: w.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }} />
    </View>
  )
}

function Sheet({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(20,14,10,0.55)', justifyContent: 'center', padding: 24 }}>
      <View style={{ backgroundColor: colors.canvas, borderRadius: 28, padding: 24, gap: 14 }}>{children}</View>
    </View>
  )
}

function Updater({ name }: { name: string }) {
  const u = useAppUpdate()
  const later = () => set({ prompt: false, overlay: false })
  if (u.prompt && u.phase === 'available') {
    return (
      <Modal transparent statusBarTranslucent animationType="fade" visible onRequestClose={later}>
        <Sheet>
          <Txt size={22} weight="black">New version of {name}</Txt>
          <Txt size={15} color={colors.inkSoft}>{u.tag} is ready. Update now to get the latest fixes. It downloads in the background and installs in a tap.</Txt>
          <Btn label="Update now" onPress={startUpdate} />
          <Btn kind="ghost" label="Later" onPress={later} />
        </Sheet>
      </Modal>
    )
  }
  if (!u.overlay || (u.phase !== 'downloading' && u.phase !== 'ready' && u.phase !== 'failed')) return null
  return (
    // While updating, this covers the whole app (the back button does nothing).
    <Modal transparent statusBarTranslucent animationType="fade" visible onRequestClose={() => {}}>
      <Sheet>
        {u.phase === 'downloading' && <>
          <Txt size={22} weight="black">Updating {name}</Txt>
          <Bar percent={u.percent} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={14} weight="bold">{u.percent}%</Txt>
            <Txt size={14} color={colors.inkSoft}>{u.total > 0 ? `${mb(u.done)} of ${mb(u.total)} MB` : 'Starting…'}</Txt>
          </View>
          <Txt size={14} color={colors.inkSoft}>You can leave the app. The download keeps going, with its progress in your notifications.</Txt>
          <Btn kind="ghost" label="Cancel update" onPress={cancelUpdate} />
        </>}
        {u.phase === 'ready' && <>
          <Txt size={22} weight="black">Update downloaded</Txt>
          <Bar percent={100} />
          <Txt size={15} color={colors.inkSoft}>{u.needsPermission
            ? `Allow “Install unknown apps” for ${name} in the screen that opened, then come back here.`
            : 'Tap Install, then Update on the next screen.'}</Txt>
          <Btn label="Install" onPress={installNow} />
          <Btn kind="ghost" label="Later" onPress={later} />
        </>}
        {u.phase === 'failed' && <>
          <Txt size={22} weight="black">Update didn’t finish</Txt>
          <Txt size={15} color={colors.inkSoft}>Check your internet connection and try again.</Txt>
          <Btn label="Try again" onPress={startUpdate} />
          <Btn kind="ghost" label="Later" onPress={() => set({ phase: 'available', overlay: false })} />
        </>}
      </Sheet>
    </Modal>
  )
}

function Watcher({ kind }: { kind: AppKind }) {
  useEffect(() => {
    if (!N) return
    app = kind
    check(true).catch(() => {})
    let away = 0
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') { away = Date.now(); return }
      // Back from "Install unknown apps" settings → continue the install.
      if (state.needsPermission && safe(() => N!.canInstall(), false)) { installNow(); return }
      if (state.phase === 'downloading') return startPoll()
      check(away > 0 && Date.now() - away > REMIND_AFTER_MS).catch(() => {})
    })
    return () => { sub.remove(); stopPoll() }
  }, [kind])
  return null
}

/** Never lets an updater problem reach the rest of the app. */
class Quiet extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch() {}
  render() { return this.state.bad ? null : this.props.children }
}

/** Mount once at the root of the app. Renders nothing unless an update is in play. */
export function AppUpdater({ app: kind, name }: { app: AppKind; name: string }) {
  if (!N) return null
  return <Quiet><Watcher kind={kind} /><Updater name={name} /></Quiet>
}

/** "Update app" card for the Profile screen. Hidden when the app is up to date. */
export function UpdateCard({ name }: { name: string }) {
  return <Quiet><UpdateCardInner name={name} /></Quiet>
}
function UpdateCardInner({ name }: { name: string }) {
  const u = useAppUpdate()
  if (!u.supported || u.phase === 'none') return null
  const label = u.phase === 'downloading' ? `Downloading… ${u.percent}%` : u.phase === 'ready' ? 'Install update' : u.phase === 'failed' ? 'Try again' : 'Update app'
  return (
    <Card style={{ gap: 10, borderWidth: 1.5, borderColor: colors.saffron }}>
      <Txt weight="bold">New version available</Txt>
      <Txt size={14} color={colors.inkSoft}>{name} {u.tag} is ready to install.</Txt>
      {u.phase === 'downloading' && <Bar percent={u.percent} />}
      <Btn label={label} onPress={u.update} />
    </Card>
  )
}
