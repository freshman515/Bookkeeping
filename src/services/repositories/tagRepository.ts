import type { Tag } from '../../types/tag'
import { createId } from '../../utils/id'
import { db } from '../db/database'

export async function listTags(): Promise<Tag[]> {
  const tags = await db.tags.toArray()
  return tags.filter((tag) => !tag.archived).sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function listTagsByIds(ids: string[]): Promise<Tag[]> {
  if (ids.length === 0) return []
  const tags = await db.tags.bulkGet(ids)
  return tags.filter((tag): tag is Tag => Boolean(tag && !tag.archived))
}

export async function createTag(name: string, color = '#2f6bff'): Promise<Tag> {
  const tags = await db.tags.toArray()
  const now = new Date().toISOString()
  const tag: Tag = {
    id: createId('tag'),
    name: name.trim(),
    color,
    archived: false,
    sortOrder: Math.max(0, ...tags.map((item) => item.sortOrder)) + 10,
    createdAt: now,
    updatedAt: now,
  }
  await db.tags.add(tag)
  return tag
}
