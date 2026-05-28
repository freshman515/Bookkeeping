import type { TransactionDraft } from '../types/transaction'

export interface ValidationResult {
  valid: boolean
  message: string
}

export function validateTransactionDraft(draft: TransactionDraft): ValidationResult {
  if (!draft.date) return { valid: false, message: '请选择日期' }
  if (!draft.time) return { valid: false, message: '请选择时间' }
  if (!draft.categoryId) return { valid: false, message: '请选择分类' }
  if (!draft.item.trim()) return { valid: false, message: '请输入项目' }
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) {
    return { valid: false, message: '金额必须大于 0' }
  }
  if (!draft.accountId) return { valid: false, message: '请选择账户' }
  return { valid: true, message: '' }
}
