const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('eon', {
  isElectron: true,
  notify: (title, body) => ipcRenderer.invoke('eon:notify', { title, body }),
  badge: (count) => ipcRenderer.invoke('eon:badge', count),
  print: (html, copies) => ipcRenderer.invoke('eon:print', { html, copies }),
  version: () => ipcRenderer.invoke('eon:version'),
  onUpdateReady: (cb) => ipcRenderer.on('eon:update-ready', cb),
  installUpdate: () => ipcRenderer.invoke('eon:install-update'),
})
