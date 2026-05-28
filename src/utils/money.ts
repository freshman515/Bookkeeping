import { ref } from 'vue'

export interface MoneyFormatOptions {
  currency: 'CNY'
  decimalPlaces: number
  thousandSeparator: boolean
}

const defaultMoneyFormat: MoneyFormatOptions = {
  currency: 'CNY',
  decimalPlaces: 2,
  thousandSeparator: true,
}

const moneyFormatOptions = ref<MoneyFormatOptions>({ ...defaultMoneyFormat })

export function configureMoneyFormat(options: Partial<MoneyFormatOptions>): void {
  moneyFormatOptions.value = {
    ...moneyFormatOptions.value,
    ...options,
    decimalPlaces: Math.max(0, Math.min(2, Number(options.decimalPlaces ?? moneyFormatOptions.value.decimalPlaces))),
  }
}

export function formatMoney(value: number): string {
  const options = moneyFormatOptions.value
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: options.currency,
    minimumFractionDigits: options.decimalPlaces,
    maximumFractionDigits: options.decimalPlaces,
    useGrouping: options.thousandSeparator,
  }).format(value)
}

export function normalizeAmount(value: number): number {
  return Math.round(value * 100) / 100
}
