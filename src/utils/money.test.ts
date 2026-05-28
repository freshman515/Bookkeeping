import { describe, expect, it } from 'vitest'
import { configureMoneyFormat, formatMoney, normalizeAmount } from './money'

describe('money utilities', () => {
  it('normalizes amount to cents', () => {
    expect(normalizeAmount(18.236)).toBe(18.24)
  })

  it('formats CNY values', () => {
    configureMoneyFormat({ decimalPlaces: 2, thousandSeparator: true })
    expect(formatMoney(18)).toContain('18.00')
  })

  it('uses configured decimal places and grouping', () => {
    configureMoneyFormat({ decimalPlaces: 0, thousandSeparator: false })
    expect(formatMoney(1234.56)).toBe('¥1235')
    configureMoneyFormat({ decimalPlaces: 2, thousandSeparator: true })
  })
})
