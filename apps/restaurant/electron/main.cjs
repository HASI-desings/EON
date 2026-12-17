// EON Restaurant — Electron main process.
// Window + tray badge, native notifications, silent 80 mm receipt printing and auto-update.
const { app, BrowserWindow, ipcMain, Notification, Tray, Menu, nativeImage, shell, protocol, net } = require('electron')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const fs = require('node:fs')

let win, tray

// Never let one bad event take the whole app down: log it and keep running.
// (An uncaught error in this process shows Electron's crash dialog and kills the restaurant's order screen.)
const LOG = () => path.join(app.getPath('userData'), 'eon-errors.log')
function logError(where, err) {
  const line = `[${new Date().toISOString()}] ${where}: ${err && err.stack ? err.stack : String(err)}\n`
  try { fs.appendFileSync(LOG(), line) } catch { /* disk not writable — nothing else to do */ }
  console.error(line)
}
process.on('uncaughtException', (e) => logError('main', e))
process.on('unhandledRejection', (e) => logError('main promise', e))

/** Show the window, re-creating it if macOS closed it (calling show() on a closed window used to crash the app). */
function showWin() {
  if (!win || win.isDestroyed()) createWindow()
  if (win.isMinimized()) win.restore()
  win.show(); win.focus()
}

// Serve the built UI from app://eon/ instead of file://. Chromium refuses ES-module scripts from
// file:// (CORS) which left the window blank; a standard+secure custom scheme behaves like https.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }])
const DIST = path.join(__dirname, '../dist')
function registerAppProtocol() {
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html'
    const file = path.normalize(path.join(DIST, rel))
    if (!file.startsWith(DIST)) return new Response('Forbidden', { status: 403 }) // no path traversal
    return net.fetch(pathToFileURL(fs.existsSync(file) ? file : path.join(DIST, 'index.html')).toString())
  })
}
const isDev = !app.isPackaged && process.env.EON_DEV_URL

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1024, minHeight: 680, backgroundColor: '#FFF8F1', show: false,
    title: 'EON Restaurant', icon: path.join(__dirname, '../build/icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  })
  win.once('ready-to-show', () => win.show())
  if (isDev) win.loadURL(process.env.EON_DEV_URL)
  else win.loadURL('app://eon/index.html')
  // External links open in the browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' } })
  // If the page itself crashes or freezes, reload it instead of leaving a dead white window.
  let crashes = 0
  win.webContents.on('render-process-gone', (_e, d) => {
    logError('renderer', `${d.reason} (exit ${d.exitCode})`)
    if (d.reason === 'clean-exit' || win.isDestroyed()) return
    if (++crashes <= 3) setTimeout(() => !win.isDestroyed() && win.reload(), 800)
  })
  win.on('unresponsive', () => logError('renderer', 'page stopped responding'))
  win.webContents.on('console-message', (_e, level, message) => { if (level >= 3) logError('page', message) })
  win.on('closed', () => { win = null })
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://eon/') && !(isDev && url.startsWith(process.env.EON_DEV_URL))) e.preventDefault() })
}

function createTray() {
  try {
    const img = nativeImage.createFromPath(path.join(__dirname, '../build/icon.png')).resize({ width: 18, height: 18 })
    tray = new Tray(img)
    tray.setToolTip('EON Restaurant')
    tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open EON Restaurant', click: showWin }, { type: 'separator' }, { label: 'Quit', role: 'quit' }]))
    tray.on('click', showWin)
  } catch { /* tray is optional (e.g. some Linux desktops) */ }
}

ipcMain.handle('eon:notify', (_e, { title, body }) => {
  if (Notification.isSupported()) {
    const n = new Notification({ title, body, silent: true }) // the app plays its own loud alert
    n.on('click', showWin)
    n.show()
  }
  if (win && !win.isDestroyed()) win.flashFrame(true)
})
ipcMain.handle('eon:badge', (_e, count) => {
  if (process.platform === 'darwin') app.dock?.setBadge(count ? String(count) : '')
  else app.setBadgeCount?.(count)
  tray?.setTitle?.(count ? ` ${count}` : '')
  if (win && !win.isDestroyed()) win.setOverlayIcon?.(null, '')
})

// Silent receipt printing to the default (thermal) printer, 80 mm wide.
// EON_MOCK_PRINTER=/path/dir writes the receipt there instead (used by smoke tests).
ipcMain.handle('eon:print', async (_e, { html, copies = 1 }) => {
  if (process.env.EON_MOCK_PRINTER) {
    fs.mkdirSync(process.env.EON_MOCK_PRINTER, { recursive: true })
    const f = path.join(process.env.EON_MOCK_PRINTER, `receipt-${Date.now()}.html`)
    fs.writeFileSync(f, html)
    return { ok: true, mock: f }
  }
  const pw = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } })
  await pw.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
  return new Promise((resolve) => {
    pw.webContents.print({ silent: true, printBackground: true, copies, margins: { marginType: 'none' }, pageSize: { width: 80000, height: 297000 } },
      (ok, reason) => { pw.close(); resolve({ ok, reason }) })
  })
})
ipcMain.handle('eon:version', () => app.getVersion())

function setupUpdater() {
  if (!app.isPackaged || process.env.EON_NO_UPDATE) return
  try {
    const { autoUpdater } = require('electron-updater')
    autoUpdater.autoDownload = true
    // Without an 'error' listener a failed update check (offline, no update file, unsigned Mac app)
    // is thrown as an uncaught exception — that was the crash. Now it is only logged.
    autoUpdater.on('error', (e) => logError('updater', e))
    autoUpdater.on('update-downloaded', () => { if (win && !win.isDestroyed()) win.webContents.send('eon:update-ready') })
    autoUpdater.checkForUpdatesAndNotify().catch(() => {})
    setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 3600_000)
    ipcMain.handle('eon:install-update', () => autoUpdater.quitAndInstall())
  } catch { /* updater unavailable — app still works */ }
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (app.isReady()) showWin() })
  app.whenReady().then(() => { if (!isDev) registerAppProtocol(); createWindow(); createTray(); setupUpdater() })
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
  app.on('activate', () => { if (app.isReady()) showWin() })
}
