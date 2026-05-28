import type { Transaction, TransactionDraft, TransactionFilters } from '../../types/transaction'
import { createId } from '../../utils/id'
import { normalizeAmount } from '../../utils/money'
import { db } from '../db/database'
import { getAccount } from './accountRepository'
import { getCategory } from './categoryRepository'
import { listTagsByIds } from './tagRepository'

async function toTransaction(draft: TransactionDraft, id = createId('txn')): Promise<Transaction> {
  const [category, account, tags] = await Promise.all([
    getCategory(draft.categoryId),
    getAccount(draft.accountId),
    listTagsByIds(draft.tagIds),
  ])
  if (!category) throw new Error('分类不存在')
  if (!account) throw new Error('账户不存在')

  const now = new Date().toISOString()
  const previous = await db.transactions.get(id)
  const time = draft.time || '00:00'
  return {
    id,
    date: draft.date,
    time,
    occurredAt: `${draft.date}T${time}:00.000`,
    type: draft.type,
    categoryId: draft.categoryId,
    categoryName: category.name,
    item: draft.item.trim(),
    amount: normalizeAmount(draft.amount),
    accountId: draft.accountId,
    accountName: account.name,
    tagIds: tags.map((tag) => tag.id),
    tagNames: tags.map((tag) => tag.name),
    note: draft.note.trim(),
    source: draft.source ?? 'manual',
    status: 'posted',
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  }
}

export async function createTransaction(draft: TransactionDraft): Promise<Transaction> {
  const transaction = await toTransaction(draft)
  await db.transactions.add(transaction)
  return transaction
}

export async function updateTransaction(id: string, draft: TransactionDraft): Promise<Transaction> {
  const transaction = await toTransaction(draft, id)
  await db.transactions.put(transaction)
  return transaction
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.transactions.delete(id)
}

export async function deleteTransactions(ids: string[]): Promise<void> {
  await db.transactions.bulkDelete(ids)
}

export async function updateTransactionStatus(ids: string[], status: Transaction['status']): Promise<void> {
  const now = new Date().toISOString()
  const transactions = await db.transactions.bulkGet(ids)
  await db.transactions.bulkPut(
    transactions
      .filter((transaction): transaction is Transaction => Boolean(transaction))
      .map((transaction) => ({
        ...transaction,
        status,
        updatedAt: now,
      })),
  )
}

export async function listTransactions(filters?: Partial<TransactionFilters>): Promise<Transaction[]> {
  let transactions = await db.transactions.orderBy('date').reverse().toArray()

  if (filters?.startDate) {
    transactions = transactions.filter((transaction) => transaction.date >= filters.startDate!)
  }
  if (filters?.endDate) {
    transactions = transactions.filter((transaction) => transaction.date <= filters.endDate!)
  }
  if (filters?.type && filters.type !== 'all') {
    transactions = transactions.filter((transaction) => transaction.type === filters.type)
  }
  if (filters?.categoryId) {
    transactions = transactions.filter((transaction) => transaction.categoryId === filters.categoryId)
  }
  if (filters?.accountId) {
    transactions = transactions.filter((transaction) => transaction.accountId === filters.accountId)
  }
  if (filters?.tagId) {
    transactions = transactions.filter((transaction) => transaction.tagIds.includes(filters.tagId!))
  }
  if (filters?.status && filters.status !== 'all') {
    transactions = transactions.filter((transaction) => transaction.status === filters.status)
  }
  if (filters?.minAmount) {
    const minAmount = Number(filters.minAmount)
    if (Number.isFinite(minAmount)) {
      transactions = transactions.filter((transaction) => transaction.amount >= minAmount)
    }
  }
  if (filters?.maxAmount) {
    const maxAmount = Number(filters.maxAmount)
    if (Number.isFinite(maxAmount)) {
      transactions = transactions.filter((transaction) => transaction.amount <= maxAmount)
    }
  }
  if (filters?.keyword?.trim()) {
    const keyword = filters.keyword.trim().toLowerCase()
    transactions = transactions.filter((transaction) =>
      [transaction.item, transaction.note, transaction.categoryName, transaction.accountName, ...transaction.tagNames]
        .join(' ')
        .toLowerCase()
        .includes(keyword),
    )
  }

  return transactions.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.time || '').localeCompare(a.time || '') ||
      b.createdAt.localeCompare(a.createdAt),
  )
}
