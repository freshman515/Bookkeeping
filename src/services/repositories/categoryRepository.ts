import type { Category } from '../../types/category'
import type { TransactionType } from '../../types/transaction'
import { createId } from '../../utils/id'
import { db } from '../db/database'

export interface CategoryDraft {
  name: string
  type: TransactionType
  color: string
  icon: string
}

export async function listCategories(type?: TransactionType): Promise<Category[]> {
  const categories = await db.categories.toArray()
  return categories
    .filter((category) => !type || category.type === type)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function getCategory(id: string): Promise<Category | undefined> {
  return db.categories.get(id)
}

export async function createCategory(draft: CategoryDraft): Promise<Category> {
  const categories = await db.categories.where('type').equals(draft.type).toArray()
  const category: Category = {
    id: createId('cat'),
    name: draft.name.trim(),
    type: draft.type,
    color: draft.color,
    icon: draft.icon.trim() || 'circle',
    sortOrder: Math.max(0, ...categories.map((item) => item.sortOrder)) + 10,
    archived: false,
  }
  await db.categories.add(category)
  return category
}

export async function updateCategory(id: string, draft: CategoryDraft): Promise<Category> {
  const category = await db.categories.get(id)
  if (!category) throw new Error('分类不存在')

  const nextCategory: Category = {
    ...category,
    name: draft.name.trim(),
    type: draft.type,
    color: draft.color,
    icon: draft.icon.trim() || 'circle',
  }

  await db.transaction('rw', db.categories, db.transactions, async () => {
    await db.categories.put(nextCategory)
    const transactions = await db.transactions.where('categoryId').equals(id).toArray()
    await Promise.all(
      transactions.map((transaction) =>
        db.transactions.update(transaction.id, {
          categoryName: nextCategory.name,
          type: nextCategory.type,
          updatedAt: new Date().toISOString(),
        }),
      ),
    )
  })

  return nextCategory
}

export async function archiveCategory(id: string): Promise<void> {
  await db.categories.update(id, { archived: true })
}

export async function updateCategorySortOrders(ids: string[]): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    await Promise.all(
      ids.map((id, index) =>
        db.categories.update(id, {
          sortOrder: (index + 1) * 10,
        }),
      ),
    )
  })
}
