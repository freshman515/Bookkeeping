import type { TransactionType } from './transaction'

export interface Category {
  id: string
  name: string
  type: TransactionType
  color: string
  icon: string
  sortOrder: number
  archived: boolean
}
