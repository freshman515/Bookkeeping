import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import dayjs from 'dayjs'
import type { Account } from '../types/account'
import type { Category } from '../types/category'
import type { QuickTemplate } from '../types/quickTemplate'
import type { AppSettings } from '../types/settings'
import type { Tag } from '../types/tag'
import type { Transaction, TransactionDraft, TransactionFilters } from '../types/transaction'
import { currentMonth, monthRange, today } from '../utils/date'
import { configureMoneyFormat, normalizeAmount } from '../utils/money'
import { seedDatabase } from '../services/db/seed'
import {
  archiveAccount,
  createAccount,
  listAccounts,
  updateAccount,
  type AccountDraft,
} from '../services/repositories/accountRepository'
import {
  archiveCategory,
  createCategory,
  listCategories,
  updateCategory,
  updateCategorySortOrders,
  type CategoryDraft,
} from '../services/repositories/categoryRepository'
import {
  createTransaction,
  deleteTransaction,
  deleteTransactions,
  listTransactions,
  updateTransaction,
  updateTransactionStatus,
} from '../services/repositories/transactionRepository'
import {
  disableQuickTemplate,
  listQuickTemplates,
  saveQuickTemplate as persistQuickTemplate,
  type QuickTemplateDraft,
} from '../services/repositories/quickTemplateRepository'
import { createTag, listTags } from '../services/repositories/tagRepository'
import { getSettings, saveSettings as persistSettings } from '../services/repositories/settingsRepository'
import { getCategorySummary, getDailySummary, getTotals } from '../services/analytics/summary'

const syncChannelName = 'jianjizhang-data-sync'
const syncStorageKey = 'jianjizhang-data-sync-event'

interface StoreSyncMessage {
  sourceId: string
  time: number
  type: 'changed'
}

function createStoreTabId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function createSyncChannel(sourceId: string): { listen: (handler: () => void) => void; notify: () => void } {
  if (typeof window === 'undefined') {
    return {
      listen: () => undefined,
      notify: () => undefined,
    }
  }

  const postStorageMessage = (message: StoreSyncMessage): void => {
    window.localStorage.setItem(syncStorageKey, JSON.stringify(message))
  }

  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(syncChannelName)
    return {
      listen: (handler) => {
        channel.addEventListener('message', (event: MessageEvent<StoreSyncMessage>) => {
          if (event.data?.type === 'changed' && event.data.sourceId !== sourceId) handler()
        })
        window.addEventListener('storage', (event) => {
          if (event.key !== syncStorageKey || !event.newValue) return
          const message = parseSyncMessage(event.newValue)
          if (message?.sourceId !== sourceId) handler()
        })
      },
      notify: () => {
        const message: StoreSyncMessage = { sourceId, time: Date.now(), type: 'changed' }
        channel.postMessage(message)
        postStorageMessage(message)
      },
    }
  }

  return {
    listen: (handler) => {
      window.addEventListener('storage', (event) => {
        if (event.key !== syncStorageKey || !event.newValue) return
        const message = parseSyncMessage(event.newValue)
        if (message?.sourceId !== sourceId) handler()
      })
    },
    notify: () => postStorageMessage({ sourceId, time: Date.now(), type: 'changed' }),
  }
}

function parseSyncMessage(value: string): StoreSyncMessage | null {
  try {
    const message = JSON.parse(value) as Partial<StoreSyncMessage>
    return message.type === 'changed' && typeof message.sourceId === 'string' && typeof message.time === 'number'
      ? { sourceId: message.sourceId, time: message.time, type: 'changed' }
      : null
  } catch {
    return null
  }
}

export const useBookkeepingStore = defineStore('bookkeeping', () => {
  const tabId = createStoreTabId()
  const syncChannel = createSyncChannel(tabId)
  const transactions = ref<Transaction[]>([])
  const allTransactions = ref<Transaction[]>([])
  const categories = ref<Category[]>([])
  const accounts = ref<Account[]>([])
  const tags = ref<Tag[]>([])
  const quickTemplates = ref<QuickTemplate[]>([])
  const settings = ref<AppSettings | null>(null)
  const selectedMonth = ref(currentMonth())
  const loading = ref(false)
  const highlightedTransactionId = ref('')
  const lastSaveAction = ref<'created' | 'updated' | 'merged'>('created')
  const defaultFilterRange = monthRange(currentMonth())
  const filters = ref<TransactionFilters>({
    keyword: '',
    type: 'all',
    categoryId: '',
    accountId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: defaultFilterRange.startDate,
    endDate: defaultFilterRange.endDate,
  })

  const activeCategories = computed(() => categories.value.filter((category) => !category.archived))
  const activeAccounts = computed(() => accounts.value.filter((account) => !account.archived))
  const activeTags = computed(() => tags.value.filter((tag) => !tag.archived))
  const monthTransactions = computed(() => {
    const range = monthRange(selectedMonth.value)
    return allTransactions.value.filter(
      (transaction) => transaction.date >= range.startDate && transaction.date <= range.endDate,
    )
  })
  const monthTotals = computed(() => getTotals(monthTransactions.value))
  const categorySummary = computed(() => getCategorySummary(monthTransactions.value))
  const dailySummary = computed(() => getDailySummary(monthTransactions.value, selectedMonth.value))
  const recentTransactions = computed(() => allTransactions.value.slice(0, 12))
  const recordDateSet = computed(() => new Set(allTransactions.value.map((transaction) => transaction.date)))
  const streakDays = computed(() => {
    let count = 0
    let cursor = dayjs(today())
    while (recordDateSet.value.has(cursor.format('YYYY-MM-DD'))) {
      count += 1
      cursor = cursor.subtract(1, 'day')
    }
    return count
  })
  const monthRecordDays = computed(() => new Set(monthTransactions.value.map((transaction) => transaction.date)).size)

  async function initialize(): Promise<void> {
    loading.value = true
    try {
      await seedDatabase()
      await refreshAll()
    } finally {
      loading.value = false
    }
  }

  async function refreshAll(): Promise<void> {
    const [nextCategories, nextAccounts, nextTags, nextQuickTemplates, nextSettings, nextAllTransactions, nextTransactions] =
      await Promise.all([
      listCategories(),
      listAccounts(),
      listTags(),
      listQuickTemplates(),
      getSettings(),
      listTransactions(),
      listTransactions(filters.value),
    ])
    categories.value = nextCategories
    accounts.value = nextAccounts
    tags.value = nextTags
    quickTemplates.value = nextQuickTemplates
    settings.value = nextSettings ?? null
    if (settings.value) {
      configureMoneyFormat({
        currency: settings.value.currency,
        decimalPlaces: settings.value.decimalPlaces,
        thousandSeparator: settings.value.thousandSeparator,
      })
    }
    allTransactions.value = nextAllTransactions
    transactions.value = nextTransactions
  }

  function findDuplicateTransaction(draft: TransactionDraft): Transaction | undefined {
    const item = draft.item.trim().toLowerCase()
    const amount = normalizeAmount(draft.amount)
    return allTransactions.value.find(
      (transaction) =>
        transaction.date === draft.date &&
        transaction.type === draft.type &&
        transaction.categoryId === draft.categoryId &&
        transaction.accountId === draft.accountId &&
        transaction.item.trim().toLowerCase() === item &&
        normalizeAmount(transaction.amount) === amount,
    )
  }

  async function saveTransaction(draft: TransactionDraft, id?: string): Promise<Transaction> {
    let transaction: Transaction
    if (id) {
      transaction = await updateTransaction(id, draft)
      lastSaveAction.value = 'updated'
    } else if (settings.value?.mergeDuplicate) {
      const duplicate = findDuplicateTransaction(draft)
      if (duplicate) {
        transaction = await updateTransaction(duplicate.id, {
          ...draft,
          date: duplicate.date,
          time: duplicate.time,
          tagIds: Array.from(new Set([...duplicate.tagIds, ...draft.tagIds])),
          note: draft.note.trim() || duplicate.note,
          source: duplicate.source,
        })
        lastSaveAction.value = 'merged'
      } else {
        transaction = await createTransaction(draft)
        lastSaveAction.value = 'created'
      }
    } else {
      transaction = await createTransaction(draft)
      lastSaveAction.value = 'created'
    }
    await refreshAll()
    syncChannel.notify()
    highlightedTransactionId.value = transaction.id
    window.setTimeout(() => {
      if (highlightedTransactionId.value === transaction.id) {
        highlightedTransactionId.value = ''
      }
    }, 1800)
    return transaction
  }

  async function removeTransaction(id: string): Promise<void> {
    await deleteTransaction(id)
    await refreshAll()
    syncChannel.notify()
  }

  async function removeTransactions(ids: string[]): Promise<void> {
    await deleteTransactions(ids)
    await refreshAll()
    syncChannel.notify()
  }

  async function updateTransactionsStatus(ids: string[], status: Transaction['status']): Promise<void> {
    await updateTransactionStatus(ids, status)
    await refreshAll()
    syncChannel.notify()
  }

  async function saveCategory(draft: CategoryDraft, id?: string): Promise<Category> {
    const category = id ? await updateCategory(id, draft) : await createCategory(draft)
    await refreshAll()
    syncChannel.notify()
    return category
  }

  async function removeCategory(id: string): Promise<void> {
    await archiveCategory(id)
    await refreshAll()
    syncChannel.notify()
  }

  async function reorderCategories(ids: string[]): Promise<void> {
    await updateCategorySortOrders(ids)
    await refreshAll()
    syncChannel.notify()
  }

  async function saveAccount(draft: AccountDraft, id?: string): Promise<Account> {
    const account = id ? await updateAccount(id, draft) : await createAccount(draft)
    await refreshAll()
    syncChannel.notify()
    return account
  }

  async function removeAccount(id: string): Promise<void> {
    await archiveAccount(id)
    await refreshAll()
    syncChannel.notify()
  }

  async function saveTag(name: string, color?: string): Promise<Tag> {
    const tag = await createTag(name, color)
    await refreshAll()
    syncChannel.notify()
    return tag
  }

  async function saveQuickTemplate(draft: QuickTemplateDraft, id?: string): Promise<QuickTemplate> {
    const template = await persistQuickTemplate(draft, id)
    await refreshAll()
    syncChannel.notify()
    return template
  }

  async function removeQuickTemplate(id: string): Promise<void> {
    await disableQuickTemplate(id)
    await refreshAll()
    syncChannel.notify()
  }

  async function applyFilters(nextFilters: Partial<TransactionFilters>): Promise<void> {
    filters.value = { ...filters.value, ...nextFilters }
    await refreshAll()
  }

  async function saveSettings(nextSettings: AppSettings): Promise<void> {
    settings.value = await persistSettings(nextSettings)
    configureMoneyFormat({
      currency: settings.value.currency,
      decimalPlaces: settings.value.decimalPlaces,
      thousandSeparator: settings.value.thousandSeparator,
    })
    syncChannel.notify()
  }

  syncChannel.listen(() => {
    void refreshAll()
  })

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', () => {
      void refreshAll()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void refreshAll()
      }
    })
  }

  return {
    accounts,
    activeAccounts,
    activeCategories,
    activeTags,
    allTransactions,
    applyFilters,
    categorySummary,
    dailySummary,
    filters,
    highlightedTransactionId,
    initialize,
    lastSaveAction,
    loading,
    monthTotals,
    monthTransactions,
    quickTemplates,
    recentTransactions,
    refreshAll,
    reorderCategories,
    removeAccount,
    removeCategory,
    removeQuickTemplate,
    removeTransaction,
    removeTransactions,
    saveAccount,
    saveCategory,
    saveQuickTemplate,
    saveSettings,
    saveTag,
    saveTransaction,
    selectedMonth,
    settings,
    streakDays,
    monthRecordDays,
    tags,
    transactions,
    updateTransactionsStatus,
  }
})
