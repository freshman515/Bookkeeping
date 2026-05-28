import type { TransactionFilters } from '../types/transaction'
import { currentMonth, monthRange, previousMonthRange, recentDaysRange, today } from './date'

export interface FilterPreset {
  id: string
  label: string
  getFilters: () => Partial<TransactionFilters>
}

export const filterPresets: FilterPreset[] = [
  {
    id: 'today',
    label: '今天',
    getFilters: () => ({
      startDate: today(),
      endDate: today(),
    }),
  },
  {
    id: 'this-month',
    label: '本月',
    getFilters: () => monthRange(currentMonth()),
  },
  {
    id: 'last-month',
    label: '上月',
    getFilters: () => previousMonthRange(),
  },
  {
    id: 'recent-7-days',
    label: '最近 7 天',
    getFilters: () => recentDaysRange(7),
  },
  {
    id: 'large-expense',
    label: '大额支出',
    getFilters: () => ({
      type: 'expense',
      minAmount: '100',
    }),
  },
  {
    id: 'pending',
    label: '待核对',
    getFilters: () => ({
      status: 'pending',
    }),
  },
]
