import type { AppSettings } from '../../types/settings'
import { db } from '../db/database'

export async function getSettings(): Promise<AppSettings | undefined> {
  return db.settings.get('default')
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const plainSettings = JSON.parse(JSON.stringify(settings)) as AppSettings
  const nextSettings: AppSettings = {
    ...plainSettings,
    id: 'default',
    updatedAt: new Date().toISOString(),
  }
  await db.settings.put(nextSettings)
  return nextSettings
}
