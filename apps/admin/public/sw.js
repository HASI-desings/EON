// Kill switch for the service worker left by the old offline EON demo that
// used to live at this address. Browsers that still run it fetch this file,
// install it, and it wipes the old caches, unregisters itself and reloads
// open tabs so they get the current admin site. New visitors never register it.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.map((k) => caches.delete(k)))
    await self.registration.unregister()
    const tabs = await self.clients.matchAll({ type: 'window' })
    tabs.forEach((tab) => tab.navigate(tab.url))
  })())
})
