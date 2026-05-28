import { describe, expect, it } from 'vitest'
import type { Transaction } from '../../types/transaction'
import { getCategorySummary, getTotals } from './summary'

function transaction(type: Transaction['type'], amount: number): Transaction {
  return {
    id: `${type}-${amount}`,
    date: '2026-05-26',
    time: '12:00',
    occurredAt: '2026-05-26T12:00:00.000',
    type,
    categoryId: `cat-${type}`,
    categoryName: type,
    item: type,
    amount,
    accountId: 'acc',
    accountName: '微信',
    tagIds: [],
    tagNames: [],
    note: '',
    source: 'manual',
    status: 'posted',
    createdAt: '2026-05-26T00:00:00.000Z',
    updatedAt: '2026-05-26T00:00:00.000Z',
  }
}

describe('summary analytics', () => {
  it('counts repayments as cash outflow', () => {
    const totals = getTotals([transaction('expense', 203.79), transaction('repayment', 126)])

    expect(totals.expense).toBe(203.79)
    expect(totals.repayment).toBe(126)
    expect(totals.outflow).toBe(329.79)
    expect(totals.net).toBe(-329.79)
  })

  it('includes repayments in category outflow summaries', () => {
    const summary = getCategorySummary([transaction('expense', 203.79), transaction('repayment', 126)])

    expect(summary.map((item) => item.name)).toEqual(['expense', 'repayment'])
    expect(summary.reduce((total, item) => total + item.amount, 0)).toBeCloseTo(329.79)
  })
})
