export type TransactionType = 'expense' | 'income' | 'repayment' | 'transfer'

export interface Transaction {
  id: string
  date: string
  time: string
  occurredAt: string
  type: TransactionType
  categoryId: string
  categoryName: string
  item: string
  amount: number
  accountId: string
  accountName: string
  tagIds: string[]
  tagNames: string[]
  note: string
  source: 'manual' | 'template'
  status: 'posted' | 'pending'
  createdAt: string
  updatedAt: string
}

export interface TransactionDraft {
  date: string
  time: string
  type: TransactionType
  categoryId: string
  item: string
  amount: number
  accountId: string
  tagIds: string[]
  note: string
  source?: 'manual' | 'template'
}

export interface TransactionFilters {
  keyword: string
  type: 'all' | TransactionType
  categoryId: string
  accountId: string
  tagId: string
  status: 'all' | Transaction['status']
  minAmount: string
  maxAmount: string
  startDate: string
  endDate: string
}
