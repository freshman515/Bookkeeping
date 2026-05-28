import type { QuickTemplate } from '../../types/quickTemplate'
import { db } from '../db/database'

export type QuickTemplateDraft = Omit<QuickTemplate, 'id' | 'createdAt' | 'updatedAt'>

export async function listQuickTemplates(): Promise<QuickTemplate[]> {
  const templates = await db.quickTemplates.toArray()
  return templates.filter((template) => template.enabled).sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function saveQuickTemplate(draft: QuickTemplateDraft, id?: string): Promise<QuickTemplate> {
  const now = new Date().toISOString()
  if (id) {
    const existing = await db.quickTemplates.get(id)
    if (!existing) throw new Error('快捷模板不存在')
    const template = { ...existing, ...draft, id, updatedAt: now }
    await db.quickTemplates.put(template)
    return template
  }

  const template: QuickTemplate = {
    ...draft,
    id: `tpl_${Date.now()}`,
    createdAt: now,
    updatedAt: now,
  }
  await db.quickTemplates.add(template)
  return template
}

export async function disableQuickTemplate(id: string): Promise<void> {
  const template = await db.quickTemplates.get(id)
  if (!template) return
  await db.quickTemplates.put({ ...template, enabled: false, updatedAt: new Date().toISOString() })
}
