/// <reference types="vite/client" />

type UpdaterEvent =
  | { type: 'checking' }
  | { type: 'available'; version: string; releaseNotes: string | null; releaseDate?: string }
  | { type: 'not-available'; currentVersion: string; latestVersion: string; dev?: boolean }
  | { type: 'progress'; percent: number; bytesPerSecond: number; transferred: number; total: number }
  | { type: 'downloaded'; version: string }
  | { type: 'error'; error: string }

interface DesktopAppInfo {
  name: string
  productName: string
  version: string
  appId: string
  platform: string
  arch: string
  isPackaged: boolean
  electronVersion: string
  chromeVersion: string
  nodeVersion: string
  repositoryUrl: string
  releasesUrl: string
  updateFeed: string
}

interface Window {
  bookkeepingDesktop?: {
    getVersion: () => Promise<string>
    getAppInfo: () => Promise<DesktopAppInfo>
    openExternal: (url: string) => Promise<boolean>
    checkForUpdates: () => Promise<void>
    downloadUpdate: () => Promise<void>
    installUpdate: () => Promise<void>
    isMaximized: () => Promise<boolean>
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<boolean>
    close: () => Promise<void>
    onUpdateEvent: (callback: (event: UpdaterEvent) => void) => () => void
    onWindowStateChange: (callback: (state: { isMaximized: boolean }) => void) => () => void
    platform: string
  }
}
