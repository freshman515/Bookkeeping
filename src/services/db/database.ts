import Dexie, { type Table } from 'dexie'
import type { Account } from '../../types/account'
import type { Category } from '../../types/category'
import type { QuickTemplate } from '../../types/quickTemplate'
import type { AppSettings } from '../../types/settings'
import type { Tag } from '../../types/tag'
import type { Transaction } from '../../types/transaction'

export class BookkeepingDatabase extends Dexie {
  transactions!: Table<Transaction, string>
  categories!: Table<Category, string>
  accounts!: Table<Account, string>
  tags!: Table<Tag, string>
  quickTemplates!: Table<QuickTemplate, string>
  settings!: Table<AppSettings, string>

  constructor() {
    super('jianjizhang-db')
    this.version(1).stores({
      transactions: 'id, date, occurredAt, type, categoryId, accountId, status, source, createdAt',
      categories: 'id, type, sortOrder, archived',
      accounts: 'id, sortOrder, archived',
      tags: 'id, archived, sortOrder',
      quickTemplates: 'id, type, enabled, sortOrder',
      settings: 'id',
    })
  }
}

export const db = new BookkeepingDatabase()
