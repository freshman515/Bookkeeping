const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('bookkeepingDesktop', {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  close: () => ipcRenderer.invoke('window:close'),
  onUpdateEvent: (callback) => {
    const handler = (_event, updateEvent) => callback(updateEvent)
    ipcRenderer.on('updater:event', handler)
    return () => ipcRenderer.removeListener('updater:event', handler)
  },
  onWindowStateChange: (callback) => {
    const handler = (_event, state) => callback(state)
    ipcRenderer.on('app:windowStateChanged', handler)
    return () => ipcRenderer.removeListener('app:windowStateChanged', handler)
  },
  platform: process.platform,
})
