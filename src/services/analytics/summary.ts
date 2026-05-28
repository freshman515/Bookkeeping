import dayjs from 'dayjs'
import type { Transaction } from '../../types/transaction'
import { normalizeAmount } from '../../utils/money'

export interface SummaryTotals {
  expense: number
  income: number
  repayment: number
  transfer: number
  outflow: number
  net: number
}

export interface CategorySummary {
  id: string
  name: string
  amount: number
  color: string
}

export interface DailySummary {
  date: string
  expense: number
  income: number
}

export function getTotals(transactions: Transaction[]): SummaryTotals {
  const totals = transactions.reduce(
    (result, transaction) => {
      result[transaction.type] += transaction.amount
      return result
    },
    { expense: 0, income: 0, repayment: 0, transfer: 0 },
  )

  return {
    expense: normalizeAmount(totals.expense),
    income: normalizeAmount(totals.income),
    repayment: normalizeAmount(totals.repayment),
    transfer: normalizeAmount(totals.transfer),
    outflow: normalizeAmount(totals.expense + totals.repayment),
    net: normalizeAmount(totals.income - totals.expense - totals.repayment),
  }
}

export function getCategorySummary(transactions: Transaction[]): CategorySummary[] {
  const summary = new Map<string, CategorySummary>()
  for (const transaction of transactions.filter((item) => item.type === 'expense' || item.type === 'repayment')) {
    const current = summary.get(transaction.categoryId)
    summary.set(transaction.categoryId, {
      id: transaction.categoryId,
      name: transaction.categoryName,
      amount: (current?.amount ?? 0) + transaction.amount,
      color: current?.color ?? '#2563eb',
    })
  }
  return Array.from(summary.values()).sort((a, b) => b.amount - a.amount)
}

export function getDailySummary(transactions: Transaction[], month: string): DailySummary[] {
  const start = dayjs(`${month}-01`)
  const days = start.daysInMonth()
  const values = new Map<string, DailySummary>()

  for (let index = 0; index < days; index += 1) {
    const date = start.add(index, 'day').format('YYYY-MM-DD')
    values.set(date, { date, expense: 0, income: 0 })
  }

  for (const transaction of transactions) {
    const value = values.get(transaction.date)
    if (!value) continue
    if (transaction.type === 'expense' || transaction.type === 'repayment') value.expense += transaction.amount
    if (transaction.type === 'income') value.income += transaction.amount
  }

  return Array.from(values.values())
}
