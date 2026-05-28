import type { TransactionType } from './transaction'

export interface QuickTemplate {
  id: string
  name: string
  type: TransactionType
  amount: number
  categoryId: string
  accountId: string
  item: string
  tagIds: string[]
  note: string
  icon: string
  color: string
  sortOrder: number
  enabled: boolean
  createdAt: string
  updatedAt: string
}
