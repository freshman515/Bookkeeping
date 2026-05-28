export interface SettingsMessage {
  text: string
  createdAt: string
}

export interface AppSettings {
  id: 'default'
  currency: 'CNY'
  monthlyBudget: number
  nickname: string
  email: string
  avatarUrl: string
  phoneMasked: string
  timezone: string
  defaultAccountId: string
  decimalPlaces: number
  thousandSeparator: boolean
  dailyReminder: boolean
  monthlyBudgetReminder: boolean
  billDueReminder: boolean
  productUpdateNotice: boolean
  loginProtection: boolean
  twoFactorAuth: boolean
  autoLockMinutes: number
  privacyMode: boolean
  cloudSync: boolean
  backupFrequency: string
  autoCategoryRule: boolean
  autoTagMatch: boolean
  aiParseEnabled: boolean
  aiParsePreferAi: boolean
  deepSeekApiKey: string
  deepSeekModel: string
  mergeDuplicate: boolean
  themeMode: 'light' | 'dark'
  defaultHomeView: string
  pageSize: number
  chartPalette: string[]
  categoryBudgets: Record<string, number>
  lastBackupAt: string
  lastSyncAt: string
  syncStatus: 'synced' | 'syncing' | 'disabled'
  memberExpiresAt: string
  feedbackHistory: SettingsMessage[]
  supportHistory: SettingsMessage[]
  updatedAt: string
}
