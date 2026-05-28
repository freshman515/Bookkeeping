const { app, BrowserWindow, Menu, ipcMain, screen, shell } = require('electron')
const path = require('node:path')

let autoUpdater = null
try {
  autoUpdater = require('electron-updater').autoUpdater
} catch {
  autoUpdater = null
}

const rendererUrl = process.env.ELECTRON_RENDERER_URL || process.env.VITE_DEV_SERVER_URL
const isDev = Boolean(rendererUrl)
const appId = 'local.bookkeeping'
let normalBounds = null
let maximizedToWorkArea = false
let updaterInitialized = false

function createMainWindow() {
  const isMac = process.platform === 'darwin'
  const appPath = app.getAppPath()
  const iconPath = isDev
    ? path.join(appPath, 'public', 'app-icon.png')
    : path.join(appPath, 'out', 'renderer', 'app-icon.png')

  const window = new BrowserWindow({
    width: 1800,
    height: 1040,
    minWidth: 1500,
    minHeight: 900,
    backgroundColor: '#ffffff',
    title: '简记账',
    icon: iconPath,
    frame: isMac,
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    ...(isMac ? { trafficLightPosition: { x: 12, y: 12 } } : {}),
    ...(isMac ? {} : { thickFrame: false, roundedCorners: false, hasShadow: false }),
    autoHideMenuBar: true,
    show: false,
    center: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  window.once('ready-to-show', () => {
    maximizeWindowToWorkArea(window)
    window.show()
    emitWindowState(window)
  })

  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (rendererUrl) {
    window.loadURL(rendererUrl)
  } else {
    window.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))
  }
}

app.setAppUserModelId(appId)
Menu.setApplicationMenu(null)

function getWindowFromEvent(event) {
  return BrowserWindow.fromWebContents(event.sender)
}

function emitWindowState(window) {
  if (!window || window.isDestroyed()) return
  window.webContents.send('app:windowStateChanged', {
    isMaximized: isWindowMaximized(window),
  })
}

function isWindowMaximized(window) {
  return maximizedToWorkArea || window.isMaximized()
}

function maximizeWindowToWorkArea(window) {
  if (!window || window.isDestroyed()) return
  if (!maximizedToWorkArea) {
    normalBounds = window.getBounds()
  }
  const { workArea } = screen.getDisplayMatching(window.getBounds())
  window.setBounds(workArea, false)
  maximizedToWorkArea = true
}

function restoreWindowFromWorkArea(window) {
  if (!window || window.isDestroyed()) return
  if (window.isMaximized()) window.unmaximize()
  if (normalBounds) {
    window.setBounds(normalBounds, false)
  } else {
    window.setBounds({ width: 1800, height: 1040 }, false)
    window.center()
  }
  maximizedToWorkArea = false
}

function readPackageInfo() {
  try {
    return require(path.join(app.getAppPath(), 'package.json'))
  } catch {
    return {}
  }
}

function getRepositoryUrl(packageInfo) {
  const repository = packageInfo.repository
  if (typeof repository === 'string') return normalizeRepositoryUrl(repository)
  if (repository && typeof repository.url === 'string') return normalizeRepositoryUrl(repository.url)
  return ''
}

function normalizeRepositoryUrl(url) {
  return url
    .replace(/^git\+/, '')
    .replace(/^git@github\.com:/, 'https://github.com/')
    .replace(/\.git$/, '')
}

function getUpdateFeedLabel(packageInfo) {
  const publish = packageInfo.build?.publish
  const firstFeed = Array.isArray(publish) ? publish[0] : publish
  if (!firstFeed) return '未配置发布源'
  if (firstFeed.provider === 'github' && firstFeed.owner && firstFeed.repo) {
    return `GitHub Releases · ${firstFeed.owner}/${firstFeed.repo}`
  }
  if (firstFeed.provider) return String(firstFeed.provider)
  return '已配置发布源'
}

function getAppInfo() {
  const packageInfo = readPackageInfo()
  const repositoryUrl = getRepositoryUrl(packageInfo)
  return {
    name: app.getName(),
    productName: packageInfo.productName || '简记账',
    version: app.getVersion(),
    appId,
    platform: process.platform,
    arch: process.arch,
    isPackaged: app.isPackaged,
    electronVersion: process.versions.electron,
    chromeVersion: process.versions.chrome,
    nodeVersion: process.versions.node,
    repositoryUrl,
    releasesUrl: repositoryUrl ? `${repositoryUrl}/releases` : '',
    updateFeed: getUpdateFeedLabel(packageInfo),
  }
}

function normalizeReleaseNotes(raw) {
  if (!raw) return null
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item : item?.note ?? ''))
      .filter(Boolean)
      .join('\n\n')
  }
  return null
}

function broadcastUpdaterEvent(event) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send('updater:event', event)
    }
  }
}

function initUpdater() {
  if (updaterInitialized) return
  updaterInitialized = true

  if (!autoUpdater) {
    broadcastUpdaterEvent({ type: 'error', error: '更新模块未加载，请确认 electron-updater 已安装。' })
    return
  }

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('checking-for-update', () => {
    broadcastUpdaterEvent({ type: 'checking' })
  })

  autoUpdater.on('update-available', (info) => {
    broadcastUpdaterEvent({
      type: 'available',
      version: info.version,
      releaseNotes: normalizeReleaseNotes(info.releaseNotes),
      releaseDate: info.releaseDate,
    })
  })

  autoUpdater.on('update-not-available', (info) => {
    broadcastUpdaterEvent({
      type: 'not-available',
      currentVersion: app.getVersion(),
      latestVersion: info.version,
    })
  })

  autoUpdater.on('download-progress', (progress) => {
    broadcastUpdaterEvent({
      type: 'progress',
      percent: Math.round(progress.percent ?? 0),
      bytesPerSecond: progress.bytesPerSecond ?? 0,
      transferred: progress.transferred ?? 0,
      total: progress.total ?? 0,
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    broadcastUpdaterEvent({ type: 'downloaded', version: info.version })
  })

  autoUpdater.on('error', (error) => {
    broadcastUpdaterEvent({ type: 'error', error: error?.message ?? String(error) })
  })
}

async function checkForUpdates() {
  initUpdater()
  if (!autoUpdater) return
  if (!app.isPackaged) {
    broadcastUpdaterEvent({
      type: 'not-available',
      currentVersion: app.getVersion(),
      latestVersion: app.getVersion(),
      dev: true,
    })
    return
  }

  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    broadcastUpdaterEvent({ type: 'error', error: error instanceof Error ? error.message : String(error) })
  }
}

async function downloadUpdate() {
  initUpdater()
  if (!autoUpdater || !app.isPackaged) return
  try {
    await autoUpdater.downloadUpdate()
  } catch (error) {
    broadcastUpdaterEvent({ type: 'error', error: error instanceof Error ? error.message : String(error) })
  }
}

function installUpdate() {
  initUpdater()
  if (!autoUpdater || !app.isPackaged) return
  autoUpdater.quitAndInstall(true, true)
}

ipcMain.handle('app:getVersion', () => app.getVersion())
ipcMain.handle('app:getInfo', () => getAppInfo())
ipcMain.handle('app:openExternal', (_event, url) => {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false
  shell.openExternal(url)
  return true
})
ipcMain.handle('updater:check', async () => checkForUpdates())
ipcMain.handle('updater:download', async () => downloadUpdate())
ipcMain.handle('updater:install', () => installUpdate())
ipcMain.handle('window:isMaximized', (event) => {
  const window = getWindowFromEvent(event)
  return window ? isWindowMaximized(window) : false
})
ipcMain.handle('window:minimize', (event) => {
  getWindowFromEvent(event)?.minimize()
})
ipcMain.handle('window:toggleMaximize', (event) => {
  const window = getWindowFromEvent(event)
  if (!window) return false
  if (isWindowMaximized(window)) {
    restoreWindowFromWorkArea(window)
  } else {
    maximizeWindowToWorkArea(window)
  }
  emitWindowState(window)
  return isWindowMaximized(window)
})
ipcMain.handle('window:close', (event) => {
  getWindowFromEvent(event)?.close()
})

app.whenReady().then(() => {
  createMainWindow()
  initUpdater()
  setTimeout(() => {
    void checkForUpdates()
  }, 3000)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
