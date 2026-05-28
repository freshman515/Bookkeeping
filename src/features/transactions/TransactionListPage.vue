<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  List,
  MoreVertical,
  Plus,
  SquarePen,
  Table2,
  Trash2,
  X,
} from 'lucide-vue-next'
import BaseButton from '../../components/base/BaseButton.vue'
import BaseDrawer from '../../components/feedback/BaseDrawer.vue'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import type { Transaction, TransactionFilters } from '../../types/transaction'
import { currentMonth, formatDateLabel, monthRange, recentDaysRange, today } from '../../utils/date'
import { downloadText } from '../../utils/download'
import { formatMoney } from '../../utils/money'
import { getTotals } from '../../services/analytics/summary'
import QuickTransactionForm from './QuickTransactionForm.vue'
import TransactionFilterBar from './TransactionFilterBar.vue'
import TransactionSummaryBar from './TransactionSummaryBar.vue'

const store = useBookkeepingStore()
const ui = useUiStore()
const editing = ref<Transaction | null>(null)
const copySource = ref<Transaction | null>(null)
const creating = ref(false)
const copyToken = ref(0)
const selectedId = ref('')
const selectedIds = ref<string[]>([])
const selectionMode = ref(false)
const lastSelectedId = ref('')
const bulkDrawerOpen = ref(false)
const bulkStatus = ref<Transaction['status']>('posted')
const rowActionId = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const viewMode = ref<'list' | 'table'>('list')
const drawerOpen = computed(() => Boolean(creating.value || editing.value || copySource.value))
const drawerTitle = computed(() => (editing.value ? '编辑账单' : copySource.value ? '复制账单' : '新增账单'))
const selectedTransaction = computed(
  () => store.transactions.find((transaction) => transaction.id === selectedId.value) ?? null,
)
const totalPages = computed(() => Math.max(1, Math.ceil(store.transactions.length / pageSize.value)))
const pagedTransactions = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return store.transactions.slice(start, start + pageSize.value)
})
const groupedTransactions = computed(() => {
  const groups = new Map<string, Transaction[]>()
  for (const transaction of pagedTransactions.value) {
    groups.set(transaction.date, [...(groups.get(transaction.date) ?? []), transaction])
  }
  return Array.from(groups.entries()).map(([date, transactions]) => {
    const expense = transactions
      .filter((transaction) => transaction.type === 'expense' || transaction.type === 'repayment')
      .reduce((total, transaction) => total + transaction.amount, 0)
    const income = transactions
      .filter((transaction) => transaction.type === 'income')
      .reduce((total, transaction) => total + transaction.amount, 0)
    const transfer = transactions
      .filter((transaction) => transaction.type === 'transfer')
      .reduce((total, transaction) => total + transaction.amount, 0)
    return { date, transactions, expense, income, transfer }
  })
})
const resultTotals = computed(() => getTotals(store.transactions))
const selectedTransactions = computed(() =>
  store.transactions.filter((transaction) => selectedIds.value.includes(transaction.id)),
)
const pageSelectedCount = computed(() =>
  pagedTransactions.value.filter((transaction) => selectedIds.value.includes(transaction.id)).length,
)
const allPageSelected = computed(
  () => pagedTransactions.value.length > 0 && pageSelectedCount.value === pagedTransactions.value.length,
)
const somePageSelected = computed(() => pageSelectedCount.value > 0 && !allPageSelected.value)
const isBulkSelecting = computed(() => selectionMode.value || selectedIds.value.length > 0)
const visiblePages = computed(() => {
  const pages: Array<number | 'ellipsis'> = []
  for (let page = 1; page <= totalPages.value; page += 1) {
    if (page === 1 || page === totalPages.value || Math.abs(page - currentPage.value) <= 1) {
      pages.push(page)
    } else if (pages[pages.length - 1] !== 'ellipsis') {
      pages.push('ellipsis')
    }
  }
  return pages
})

watch(
  () => store.settings?.pageSize,
  (nextPageSize) => {
    if (nextPageSize && nextPageSize !== pageSize.value) {
      pageSize.value = nextPageSize
    }
  },
  { immediate: true },
)

const filteredCategories = computed(() =>
  store.filters.type === 'all'
    ? store.activeCategories
    : store.activeCategories.filter((category) => category.type === store.filters.type),
)
const typeOptions = [
  { value: 'all', label: '全部' },
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
  { value: 'repayment', label: '还款' },
  { value: 'transfer', label: '转账' },
]
const categoryOptions = computed(() => [
  { value: '', label: '全部分类' },
  ...filteredCategories.value.map((category) => ({ value: category.id, label: category.name })),
])
const accountOptions = computed(() => [
  { value: '', label: '全部账户' },
  ...store.activeAccounts.map((account) => ({ value: account.id, label: account.name })),
])
const tagOptions = computed(() => [
  { value: '', label: '全部标签' },
  ...store.activeTags.map((tag) => ({ value: tag.id, label: tag.name })),
])
const todayRange = computed(() => ({ startDate: today(), endDate: today() }))
const weekRange = computed(() => recentDaysRange(7))
const selectedMonthRange = computed(() => monthRange(currentMonth()))
const activePreset = computed(() => {
  if (store.filters.type === 'expense' && store.filters.minAmount === '100') return 'large'
  if (store.filters.status === 'pending') return 'pending'
  if (matchesDateRange(todayRange.value)) return 'today'
  if (matchesDateRange(weekRange.value)) return 'week'
  if (matchesDateRange(selectedMonthRange.value)) return 'month'
  return ''
})
const scopeLabel = computed(() => {
  if (activePreset.value === 'today') return '今天'
  if (activePreset.value === 'week') return '本周'
  if (activePreset.value === 'month') return '本月'
  if (activePreset.value === 'large') return '大额支出'
  if (activePreset.value === 'pending') return '待核对'
  if (store.filters.startDate && store.filters.endDate) return `${store.filters.startDate} 至 ${store.filters.endDate}`
  if (store.filters.startDate) return `${store.filters.startDate} 之后`
  if (store.filters.endDate) return `${store.filters.endDate} 之前`
  return '全部时间'
})
const filterSummaryLabel = computed(() => {
  const parts = [scopeLabel.value]
  if (store.filters.type !== 'all') parts.push(typeLabel(store.filters.type))
  if (store.filters.categoryId) parts.push(optionLabel(categoryOptions.value, store.filters.categoryId))
  if (store.filters.accountId) parts.push(optionLabel(accountOptions.value, store.filters.accountId))
  if (store.filters.tagId) parts.push(optionLabel(tagOptions.value, store.filters.tagId))
  if (store.filters.keyword.trim()) parts.push(`搜索“${store.filters.keyword.trim()}”`)
  const label = parts.length === 1 ? `${scopeLabel.value}全部账单` : parts.filter(Boolean).join(' · ')
  return `${label}：${store.transactions.length} 笔`
})
const hasClearableFilters = computed(() => {
  const filters = store.filters
  const hasPresetFilter = activePreset.value === 'large' || activePreset.value === 'pending'
  const hasCustomDateRange = Boolean((filters.startDate || filters.endDate) && !activePreset.value)
  return Boolean(
    filters.keyword.trim()
      || filters.type !== 'all'
      || filters.categoryId
      || filters.accountId
      || filters.tagId
      || filters.status !== 'all'
      || filters.minAmount
      || filters.maxAmount
      || hasPresetFilter
      || hasCustomDateRange,
  )
})

watch(
  () => [store.transactions.length, pageSize.value] as const,
  () => {
    if (currentPage.value > totalPages.value) {
      currentPage.value = totalPages.value
    }
  },
)

watch(
  () => store.filters,
  () => {
    currentPage.value = 1
    selectedIds.value = selectedIds.value.filter((id) =>
      store.transactions.some((transaction) => transaction.id === id),
    )
  },
  { deep: true },
)

watch(
  () => store.transactions.map((transaction) => transaction.id).join('|'),
  () => {
    selectedIds.value = selectedIds.value.filter((id) =>
      store.transactions.some((transaction) => transaction.id === id),
    )
    if (selectedId.value && !store.transactions.some((transaction) => transaction.id === selectedId.value)) {
      selectedId.value = ''
      rowActionId.value = ''
    }
  },
)

async function clearFilters(): Promise<void> {
  await store.applyFilters({
    keyword: '',
    type: 'all',
    categoryId: '',
    accountId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
  })
}

async function applyPreset(filters: Partial<TransactionFilters>): Promise<void> {
  await store.applyFilters({
    type: 'all',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
    ...filters,
  })
}

async function changeFilters(filters: Partial<TransactionFilters>): Promise<void> {
  await store.applyFilters(filters)
}

function matchesDateRange(range: { startDate: string; endDate: string }): boolean {
  return store.filters.startDate === range.startDate && store.filters.endDate === range.endDate
}

async function removeTransaction(transaction: Transaction): Promise<void> {
  const confirmed = await ui.confirm({
    title: '确认删除这笔账单？',
    message: `${transaction.item}\n${transaction.categoryName} · ${transaction.accountName} · ${formatMoney(transaction.amount)}`,
    confirmText: '删除',
    tone: 'danger',
  })
  if (confirmed) {
    await store.removeTransaction(transaction.id)
    rowActionId.value = ''
    ui.showToast('账单已删除', 'info')
  }
}

function copyTransaction(transaction: Transaction): void {
  creating.value = false
  editing.value = null
  rowActionId.value = ''
  copySource.value = transaction
  copyToken.value += 1
  ui.showToast('已复制到账单表单', 'info')
}

function editTransaction(transaction: Transaction): void {
  selectedId.value = transaction.id
  rowActionId.value = ''
  creating.value = false
  copySource.value = null
  editing.value = transaction
}

function createTransaction(): void {
  selectedId.value = ''
  rowActionId.value = ''
  editing.value = null
  copySource.value = null
  creating.value = true
}

function exportTransactions(): void {
  downloadTransactions(store.transactions, `账单明细-${today()}.csv`)
}

function exportSelectedTransactions(): void {
  if (selectedTransactions.value.length === 0) return
  downloadTransactions(selectedTransactions.value, `已选账单-${today()}.csv`)
}

function downloadTransactions(transactions: Transaction[], filename: string): void {
  const header = ['日期', '时间', '类型', '分类', '项目', '金额', '账户', '标签', '备注', '状态']
  const rows = transactions.map((transaction) => [
    transaction.date,
    transaction.time,
    typeLabel(transaction.type),
    transaction.categoryName,
    transaction.item,
    transaction.amount.toFixed(2),
    transaction.accountName,
    transaction.tagNames.join('/'),
    transaction.note,
    statusLabel(transaction.status),
  ])
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  downloadText(filename, `\uFEFF${csv}`, 'text/csv;charset=utf-8')
  ui.showToast(`已导出 ${transactions.length} 笔账单`, 'success')
}

function batchEditSelected(): void {
  if (selectedIds.value.length === 0) {
    ui.showToast('请先勾选需要批量处理的账单', 'info')
    return
  }
  bulkStatus.value = selectedTransactions.value.some((transaction) => transaction.status === 'pending') ? 'posted' : 'pending'
  bulkDrawerOpen.value = true
}

async function applyBulkStatus(): Promise<void> {
  if (selectedIds.value.length === 0) return
  await store.updateTransactionsStatus(selectedIds.value, bulkStatus.value)
  ui.showToast(`已更新 ${selectedIds.value.length} 笔账单状态`, 'success')
  clearSelection()
  bulkDrawerOpen.value = false
}

function toggleRowActions(transaction: Transaction): void {
  selectedId.value = transaction.id
  rowActionId.value = rowActionId.value === transaction.id ? '' : transaction.id
}

async function toggleTransactionStatus(transaction: Transaction): Promise<void> {
  const nextStatus: Transaction['status'] = transaction.status === 'posted' ? 'pending' : 'posted'
  await store.updateTransactionsStatus([transaction.id], nextStatus)
  rowActionId.value = ''
  ui.showToast(nextStatus === 'posted' ? '已标记为入账' : '已标记为待处理', 'success')
}

async function deleteSelected(): Promise<void> {
  if (selectedIds.value.length === 0) {
    ui.showToast('请先勾选需要删除的账单', 'info')
    return
  }
  const confirmed = await ui.confirm({
    title: `删除 ${selectedIds.value.length} 笔账单？`,
    message: '删除后无法在当前应用内恢复，请确认这些记录不再需要。',
    confirmText: '批量删除',
    tone: 'danger',
  })
  if (!confirmed) return
  const deletingIds = [...selectedIds.value]
  await store.removeTransactions(deletingIds)
  ui.showToast(`已删除 ${deletingIds.length} 笔账单`, 'info')
  if (selectedId.value && deletingIds.includes(selectedId.value)) selectedId.value = ''
  clearSelection()
}

function clearEditor(): void {
  creating.value = false
  editing.value = null
  copySource.value = null
  rowActionId.value = ''
}

function typeLabel(type: Transaction['type']): string {
  return {
    expense: '支出',
    income: '收入',
    repayment: '还款',
    transfer: '转账',
  }[type]
}

function statusLabel(status: Transaction['status']): string {
  return status === 'posted' ? '已入账' : '待处理'
}

function optionLabel(options: Array<{ label: string; value: string }>, value: string): string {
  return options.find((option) => option.value === value)?.label ?? ''
}

function signedAmount(transaction: Transaction): string {
  if (transaction.type === 'transfer') return formatMoney(transaction.amount)
  const prefix = transaction.type === 'income' ? '+' : '-'
  return `${prefix}${formatMoney(transaction.amount)}`
}

function amountClass(transaction: Transaction): string {
  if (transaction.type === 'income') return 'income'
  if (transaction.type === 'transfer') return 'transfer'
  return transaction.amount >= 100 ? 'large-expense' : 'expense'
}

function shortAccountName(name: string): string {
  const tail = name.match(/尾号\s*(\d+)/)?.[1] ?? name.match(/(\d{4})(?!.*\d)/)?.[1] ?? ''
  const base = name
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace('招商银行', '招商')
    .replace('储蓄卡', '储蓄卡')
    .trim()
  return tail ? `${base} ${tail}` : base
}

function weekdayLabel(date: string): string {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(`${date}T00:00:00`).getDay()] ?? ''
}

function emptyText(value: string, fallback: string): string {
  return value.trim() || fallback
}

function selectTransaction(transaction: Transaction): void {
  selectedId.value = transaction.id
}

function handleTransactionClick(transaction: Transaction, event: MouseEvent): void {
  if (isBulkSelecting.value) {
    toggleSelectTransaction(transaction, event)
    return
  }
  selectTransaction(transaction)
}

function preventRangeTextSelection(event: MouseEvent): void {
  if (event.shiftKey && isBulkSelecting.value) {
    event.preventDefault()
  }
}

function isSelected(transaction: Transaction): boolean {
  return selectedIds.value.includes(transaction.id)
}

function toggleSelectTransaction(transaction: Transaction, event?: MouseEvent): void {
  selectedId.value = transaction.id
  if (event?.shiftKey && selectTransactionRange(transaction)) {
    return
  }
  selectedIds.value = isSelected(transaction)
    ? selectedIds.value.filter((id) => id !== transaction.id)
    : [...selectedIds.value, transaction.id]
  lastSelectedId.value = transaction.id
}

function selectTransactionRange(transaction: Transaction): boolean {
  if (!lastSelectedId.value) return false
  const pageIds = pagedTransactions.value.map((item) => item.id)
  const startIndex = pageIds.indexOf(lastSelectedId.value)
  const endIndex = pageIds.indexOf(transaction.id)
  if (startIndex < 0 || endIndex < 0) return false
  const [from, to] = startIndex < endIndex ? [startIndex, endIndex] : [endIndex, startIndex]
  selectedIds.value = Array.from(new Set([...selectedIds.value, ...pageIds.slice(from, to + 1)]))
  return true
}

function toggleSelectionMode(): void {
  selectionMode.value = !selectionMode.value
}

function clearSelection(): void {
  selectedIds.value = []
  selectionMode.value = false
  lastSelectedId.value = ''
}

function toggleSelectPage(): void {
  const pageIds = pagedTransactions.value.map((transaction) => transaction.id)
  if (allPageSelected.value) {
    selectedIds.value = selectedIds.value.filter((id) => !pageIds.includes(id))
    lastSelectedId.value = ''
    return
  }
  selectedIds.value = Array.from(new Set([...selectedIds.value, ...pageIds]))
  lastSelectedId.value = pageIds[0] ?? ''
}

async function changePageSize(): Promise<void> {
  currentPage.value = 1
  if (!store.settings) return
  await store.saveSettings({
    ...store.settings,
    pageSize: pageSize.value,
    updatedAt: new Date().toISOString(),
  })
}

function goPage(page: number): void {
  currentPage.value = Math.min(totalPages.value, Math.max(1, page))
}

function handlePageInput(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  goPage(Number(target.value))
}
</script>

<template>
  <div class="transactions-page">
    <section class="transactions-shell">
      <div class="details-workspace" :class="{ 'without-detail': !selectedTransaction }">
        <div class="details-main">
          <header class="page-intro">
            <div>
              <h1>账单明细</h1>
              <p>{{ filterSummaryLabel }}</p>
            </div>
            <div class="intro-totals">
              <span>支出 {{ formatMoney(resultTotals.expense) }}</span>
              <span>收入 {{ formatMoney(resultTotals.income) }}</span>
              <span :class="resultTotals.net >= 0 ? 'income' : 'expense'">净流入 {{ formatMoney(resultTotals.net) }}</span>
            </div>
          </header>

          <section class="filter-panel">
            <TransactionFilterBar
              :account-options="accountOptions"
              :category-options="categoryOptions"
              :filters="store.filters"
              :show-clear="hasClearableFilters"
              :tag-options="tagOptions"
              :type-options="typeOptions"
              @change="changeFilters"
              @clear="clearFilters"
            />
            <div class="preset-row">
              <span>常用</span>
              <button :class="{ active: activePreset === 'today' }" type="button" @click="applyPreset(todayRange)">今天</button>
              <button :class="{ active: activePreset === 'week' }" type="button" @click="applyPreset(weekRange)">本周</button>
              <button :class="{ active: activePreset === 'month' }" type="button" @click="applyPreset(selectedMonthRange)">本月</button>
              <button :class="{ active: activePreset === 'large' }" type="button" @click="applyPreset({ type: 'expense', minAmount: '100' })">大额支出</button>
              <button :class="{ active: activePreset === 'pending' }" type="button" @click="applyPreset({ status: 'pending' })">待核对</button>
            </div>
          </section>

          <section class="records-panel">
            <div class="records-top">
              <div class="records-toolbar">
                <TransactionSummaryBar :transactions="store.transactions" />
                <div class="bulk-actions">
                  <BaseButton variant="primary" @click="createTransaction"><Plus :size="16" aria-hidden="true" />记一笔</BaseButton>
                  <button class="mode-toggle" :class="{ active: viewMode === 'list' }" type="button" @click="viewMode = 'list'">
                    <List :size="16" aria-hidden="true" />列表
                  </button>
                  <button class="mode-toggle" :class="{ active: viewMode === 'table' }" type="button" @click="viewMode = 'table'">
                    <Table2 :size="16" aria-hidden="true" />表格
                  </button>
                  <button class="mode-toggle" :class="{ active: isBulkSelecting }" type="button" @click="toggleSelectionMode">
                    <CheckCircle2 :size="16" aria-hidden="true" />批量选择
                  </button>
                  <BaseButton variant="secondary" @click="exportTransactions"><Download :size="16" aria-hidden="true" />导出</BaseButton>
                </div>
              </div>

              <div v-if="isBulkSelecting" class="selection-bar">
                <strong>已选择 {{ selectedIds.length }} 笔</strong>
                <div>
                  <BaseButton variant="secondary" @click="batchEditSelected"><SquarePen :size="16" aria-hidden="true" />批量编辑</BaseButton>
                  <BaseButton variant="secondary" @click="exportSelectedTransactions"><Download :size="16" aria-hidden="true" />导出</BaseButton>
                  <BaseButton variant="danger" @click="deleteSelected"><Trash2 :size="16" aria-hidden="true" />删除</BaseButton>
                  <BaseButton variant="secondary" @click="clearSelection">取消选择</BaseButton>
                </div>
              </div>
            </div>

            <div v-if="viewMode === 'list'" class="records-list-wrap">
              <section v-for="group in groupedTransactions" :key="group.date" class="date-group">
                <header>
                  <div>
                    <strong>{{ formatDateLabel(group.date) }}</strong>
                    <span>{{ weekdayLabel(group.date) }}</span>
                  </div>
                  <small>
                    支出 {{ formatMoney(group.expense) }}
                    <template v-if="group.income">｜收入 {{ formatMoney(group.income) }}</template>
                    <template v-if="group.transfer">｜转账 {{ formatMoney(group.transfer) }}</template>
                  </small>
                </header>
                <article
                  v-for="transaction in group.transactions"
                  :key="transaction.id"
                  class="record-item"
                  :class="{ selected: selectedTransaction?.id === transaction.id, checked: isSelected(transaction) }"
                  @mousedown="preventRangeTextSelection"
                  @click="handleTransactionClick(transaction, $event)"
                >
                  <label class="select-target" @click.stop>
                    <input
                      type="checkbox"
                      :checked="isSelected(transaction)"
                      aria-label="选择账单"
                      @click.stop="toggleSelectTransaction(transaction, $event)"
                    />
                  </label>
                  <time>{{ transaction.time }}</time>
                  <span class="category-cell">
                    <i>{{ transaction.categoryName.slice(0, 1) }}</i>
                    {{ transaction.categoryName }}
                  </span>
                  <div class="record-body">
                    <div class="record-main">
                      <strong>{{ transaction.item }}</strong>
                      <small>
                        {{ shortAccountName(transaction.accountName) }}
                        <template v-if="transaction.tagNames.length"> · {{ transaction.tagNames.slice(0, 2).join(' / ') }}</template>
                        <template v-if="transaction.note"> · {{ transaction.note }}</template>
                        <template v-if="transaction.type === 'transfer'"> · 不计入支出</template>
                      </small>
                    </div>
                    <b class="amount-cell" :class="amountClass(transaction)">{{ signedAmount(transaction) }}</b>
                  </div>
                  <span v-if="transaction.status !== 'posted'" class="status-pill pending">{{ statusLabel(transaction.status) }}</span>
                  <button
                    class="icon-action"
                    type="button"
                    :aria-expanded="rowActionId === transaction.id"
                    :aria-label="`打开 ${transaction.item} 的更多操作`"
                    @click.stop="toggleRowActions(transaction)"
                  >
                    <MoreVertical :size="17" aria-hidden="true" />
                  </button>
                  <div v-if="rowActionId === transaction.id" class="row-action-menu" @click.stop>
                    <button type="button" @click="editTransaction(transaction)"><Edit3 :size="15" aria-hidden="true" />编辑账单</button>
                    <button type="button" @click="copyTransaction(transaction)"><Copy :size="15" aria-hidden="true" />复制账单</button>
                    <button type="button" @click="toggleTransactionStatus(transaction)">
                      <CheckCircle2 :size="15" aria-hidden="true" />
                      {{ transaction.status === 'posted' ? '标记待处理' : '标记已入账' }}
                    </button>
                    <button class="danger" type="button" @click="removeTransaction(transaction)"><Trash2 :size="15" aria-hidden="true" />删除账单</button>
                  </div>
                </article>
              </section>
            </div>

            <div v-else class="records-table-wrap">
              <table class="records-table">
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        aria-label="全选当前页"
                        :checked="allPageSelected"
                        :data-indeterminate="somePageSelected"
                        @change="toggleSelectPage"
                      />
                    </th>
                    <th>日期</th>
                    <th>分类</th>
                    <th>内容</th>
                    <th>账户</th>
                    <th>标签</th>
                    <th class="amount-head">金额</th>
                    <th>备注</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="transaction in pagedTransactions"
                    :key="transaction.id"
                    :class="{ selected: selectedTransaction?.id === transaction.id, checked: isSelected(transaction) }"
                    @mousedown="preventRangeTextSelection"
                    @click="handleTransactionClick(transaction, $event)"
                  >
                    <td class="select-cell" @click.stop>
                      <input
                        type="checkbox"
                        :checked="isSelected(transaction)"
                        aria-label="选择账单"
                        @click.stop="toggleSelectTransaction(transaction, $event)"
                      />
                    </td>
                    <td>
                      <span class="date-line">{{ formatDateLabel(transaction.date) }}</span>
                      <small>{{ transaction.time }}</small>
                    </td>
                    <td>
                      <span class="category-cell">
                        <i>{{ transaction.categoryName.slice(0, 1) }}</i>
                        {{ transaction.categoryName }}
                      </span>
                    </td>
                    <td class="project-cell">{{ transaction.item }}</td>
                    <td class="account-cell">{{ shortAccountName(transaction.accountName) }}</td>
                    <td>
                      <div class="tag-cell">
                        <span v-for="tagName in transaction.tagNames.slice(0, 2)" :key="tagName">{{ tagName }}</span>
                        <span v-if="transaction.tagNames.length === 0" class="empty-tag">-</span>
                      </div>
                    </td>
                    <td class="amount-cell" :class="amountClass(transaction)">
                      {{ signedAmount(transaction) }}
                    </td>
                    <td class="note-cell">{{ emptyText(transaction.note, '未填写备注') }}</td>
                    <td>
                      <span v-if="transaction.status !== 'posted'" class="status-pill" :class="transaction.status">
                        <CheckCircle2 :size="13" aria-hidden="true" />
                        {{ statusLabel(transaction.status) }}
                      </span>
                    </td>
                    <td class="action-cell">
                      <button
                        class="icon-action"
                        type="button"
                        :aria-expanded="rowActionId === transaction.id"
                        :aria-label="`打开 ${transaction.item} 的更多操作`"
                        @click.stop="toggleRowActions(transaction)"
                      >
                        <MoreVertical :size="17" aria-hidden="true" />
                      </button>
                      <div v-if="rowActionId === transaction.id" class="row-action-menu" @click.stop>
                        <button type="button" @click="editTransaction(transaction)">
                          <Edit3 :size="15" aria-hidden="true" />
                          编辑账单
                        </button>
                        <button type="button" @click="copyTransaction(transaction)">
                          <Copy :size="15" aria-hidden="true" />
                          复制账单
                        </button>
                        <button type="button" @click="toggleTransactionStatus(transaction)">
                          <CheckCircle2 :size="15" aria-hidden="true" />
                          {{ transaction.status === 'posted' ? '标记待处理' : '标记已入账' }}
                        </button>
                        <button class="danger" type="button" @click="removeTransaction(transaction)">
                          <Trash2 :size="15" aria-hidden="true" />
                          删除账单
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="totalPages > 1" class="pagination-bar">
              <button type="button" :disabled="currentPage === 1" @click="goPage(currentPage - 1)">‹</button>
              <template v-for="(page, index) in visiblePages" :key="`${page}-${index}`">
                <span v-if="page === 'ellipsis'" class="pagination-ellipsis">…</span>
                <button
                  v-else
                  :class="{ active: currentPage === page }"
                  type="button"
                  @click="goPage(page)"
                >
                  {{ page }}
                </button>
              </template>
              <button type="button" :disabled="currentPage === totalPages" @click="goPage(currentPage + 1)">›</button>
              <select v-model.number="pageSize" aria-label="每页条数" @change="changePageSize">
                <option :value="10">10条/页</option>
                <option :value="20">20条/页</option>
                <option :value="50">50条/页</option>
              </select>
              <span>跳转到</span>
              <input
                :value="currentPage"
                aria-label="跳转页码"
                inputmode="numeric"
                type="number"
                @change="handlePageInput"
              />
              <span>页</span>
            </div>
          </section>
        </div>

        <aside v-if="selectedTransaction" class="detail-panel">
          <div class="detail-head">
            <h2>账单详情</h2>
            <button type="button" aria-label="关闭详情" @click="selectedId = ''"><X :size="18" aria-hidden="true" /></button>
          </div>

          <div class="detail-hero">
            <span>{{ selectedTransaction.categoryName.slice(0, 1) }}</span>
            <strong>{{ selectedTransaction.item }}</strong>
            <b :class="amountClass(selectedTransaction)">{{ signedAmount(selectedTransaction) }}</b>
            <small><i /> {{ statusLabel(selectedTransaction.status) }}</small>
          </div>

          <BaseButton class="detail-edit" variant="secondary" @click="editTransaction(selectedTransaction)">
            <Edit3 :size="17" aria-hidden="true" />
            编辑
          </BaseButton>

          <dl class="detail-list">
            <div><dt>日期</dt><dd>{{ selectedTransaction.date }} {{ selectedTransaction.time }}</dd></div>
            <div><dt>类型</dt><dd :class="amountClass(selectedTransaction)">{{ typeLabel(selectedTransaction.type) }}</dd></div>
            <div><dt>账户</dt><dd>{{ shortAccountName(selectedTransaction.accountName) }}</dd></div>
            <div><dt>分类</dt><dd>{{ selectedTransaction.categoryName }}</dd></div>
            <div>
              <dt>标签</dt>
              <dd class="detail-tags">
                <span v-for="tagName in selectedTransaction.tagNames" :key="tagName">{{ tagName }}</span>
                <span v-if="selectedTransaction.tagNames.length === 0">添加标签</span>
              </dd>
            </div>
            <div><dt>备注</dt><dd>{{ emptyText(selectedTransaction.note, '未填写备注') }}</dd></div>
            <div><dt>内容</dt><dd>{{ selectedTransaction.item }}</dd></div>
            <div><dt>{{ typeLabel(selectedTransaction.type) }}金额</dt><dd :class="amountClass(selectedTransaction)">{{ signedAmount(selectedTransaction) }}</dd></div>
            <div v-if="selectedTransaction.type === 'transfer'"><dt>统计规则</dt><dd>不计入支出</dd></div>
            <div><dt>创建时间</dt><dd>{{ selectedTransaction.createdAt.slice(0, 19).replace('T', ' ') }}</dd></div>
            <div><dt>更新时间</dt><dd>{{ selectedTransaction.updatedAt.slice(0, 19).replace('T', ' ') }}</dd></div>
            <div><dt>来源</dt><dd>{{ selectedTransaction.source === 'template' ? '快捷模板' : '手动记账' }}</dd></div>
          </dl>

          <BaseButton class="copy-button" variant="secondary" @click="copyTransaction(selectedTransaction)">
            <Copy :size="17" aria-hidden="true" />
            复制账单
          </BaseButton>
          <BaseButton class="copy-button" variant="danger" @click="removeTransaction(selectedTransaction)">
            <Trash2 :size="17" aria-hidden="true" />
            删除账单
          </BaseButton>
        </aside>
      </div>
    </section>

    <BaseDrawer :open="drawerOpen" :title="drawerTitle" @close="clearEditor">
      <QuickTransactionForm
        :copy-source="copySource"
        :copy-token="copyToken"
        :transaction="editing"
        @cancel="clearEditor"
        @saved="clearEditor"
      />
    </BaseDrawer>

    <BaseDrawer :open="bulkDrawerOpen" title="批量编辑" @close="bulkDrawerOpen = false">
      <section class="bulk-panel">
        <p>已选择 {{ selectedIds.length }} 笔账单。批量编辑用于快速核对账单状态，不会修改金额、账户和分类。</p>
        <label class="bulk-status-field">
          <span class="field-label">账单状态</span>
          <select v-model="bulkStatus">
            <option value="posted">已入账</option>
            <option value="pending">待处理</option>
          </select>
        </label>
        <div class="bulk-preview">
          <span v-for="transaction in selectedTransactions.slice(0, 5)" :key="transaction.id">
            {{ transaction.item }} · {{ formatMoney(transaction.amount) }}
          </span>
          <em v-if="selectedTransactions.length > 5">还有 {{ selectedTransactions.length - 5 }} 笔</em>
        </div>
        <div class="bulk-panel-actions">
          <BaseButton variant="secondary" @click="bulkDrawerOpen = false">取消</BaseButton>
          <BaseButton variant="primary" @click="applyBulkStatus">应用修改</BaseButton>
        </div>
      </section>
    </BaseDrawer>
  </div>
</template>

<style scoped>
.transactions-page {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
}

.transactions-shell {
  min-height: 0;
  overflow: hidden;
  border: 0;
  border-radius: 0;
  background: transparent;
  padding: 0;
  box-shadow: none;
}

.details-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  height: 100%;
  min-height: 0;
  gap: 0;
  align-items: stretch;
}

.details-workspace.without-detail {
  grid-template-columns: minmax(0, 1fr);
}

.details-main {
  display: grid;
  min-height: 0;
  grid-template-rows: auto auto minmax(0, 1fr);
  overflow: hidden;
  gap: 0;
}

.page-intro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--line);
  padding: 10px 10px 9px;
}

.page-intro h1 {
  margin: 0;
  color: var(--text);
  font-size: 24px;
  line-height: 1.2;
}

.page-intro p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 760;
}

.intro-totals {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.intro-totals span {
  display: inline-flex;
  min-height: 30px;
  align-items: center;
  border-radius: 999px;
  background: var(--surface-soft);
  color: var(--text-muted);
  padding: 0 10px;
  font-size: 12px;
  font-weight: 850;
}

.intro-totals .income {
  color: var(--success);
}

.intro-totals .expense {
  color: var(--danger);
}

.filter-panel,
.records-panel,
.detail-panel {
  border: 0;
  border-radius: 0;
  background: transparent;
}

.filter-panel {
  border-bottom: 1px solid var(--line);
  padding: 10px;
}

.preset-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  border-top: 1px solid var(--line-soft);
  padding-top: 9px;
}

.preset-row span {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 850;
}

.preset-row button {
  min-height: 26px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 0 10px;
  font-size: 12px;
  font-weight: 800;
}

.preset-row button.active,
.preset-row button:hover {
  border-color: var(--primary);
  background: var(--primary-tint);
  color: var(--primary);
}

.records-panel {
  overflow: hidden;
  display: grid;
  min-height: 0;
  grid-template-rows: auto minmax(0, 1fr) auto;
}

.records-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  border-bottom: 1px solid var(--line);
  padding: 8px 10px;
}

.records-toolbar :deep(.summary-bar) {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.records-toolbar :deep(.summary-bar div) {
  border: 0;
  background: transparent;
  padding: 0;
  box-shadow: none;
}

.records-toolbar :deep(.summary-bar strong) {
  margin-top: 1px;
  font-size: 13px;
}

.bulk-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.mode-toggle {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 0 10px;
  font-size: 13px;
  font-weight: 850;
}

.mode-toggle.active {
  border-color: var(--primary);
  background: var(--primary-tint);
  color: var(--primary);
}

.selection-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid var(--line);
  background: var(--surface-soft);
  padding: 8px 10px;
}

.selection-bar strong {
  color: var(--primary);
  font-size: 13px;
}

.selection-bar div {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.records-table-wrap {
  max-width: 100%;
  min-height: 0;
  overflow: auto;
}

.records-list-wrap {
  min-height: 0;
  overflow: auto;
  padding: 10px;
}

.date-group {
  display: grid;
  gap: 8px;
  margin-bottom: 12px;
}

.date-group > header {
  position: sticky;
  z-index: 2;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-radius: 12px;
  background: var(--surface-soft);
  padding: 9px 12px;
}

.date-group > header div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.date-group > header strong {
  color: var(--text);
  font-size: 15px;
}

.date-group > header span,
.date-group > header small {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 800;
}

.record-item {
  position: relative;
  display: grid;
  grid-template-columns: 36px 48px minmax(88px, 128px) minmax(0, 1fr) auto 30px;
  gap: 10px;
  align-items: center;
  border: 1px solid transparent;
  border-radius: 13px;
  background: var(--surface);
  padding: 10px 9px;
  cursor: pointer;
  user-select: none;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.record-item:hover {
  background: var(--surface-soft);
}

.record-item.selected {
  border-color: rgba(47, 107, 255, 0.24);
  background: var(--primary-tint);
  box-shadow: inset 3px 0 0 var(--primary);
}

.record-item.checked {
  border-color: var(--primary-soft);
}

.record-item input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: var(--primary);
}

.select-target {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border-radius: 10px;
  cursor: pointer;
}

.select-target:hover {
  background: var(--surface-soft);
}

.record-item time {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 850;
}

.record-main {
  min-width: 0;
}

.record-body {
  display: grid;
  grid-template-columns: minmax(180px, 420px) auto;
  justify-content: start;
  gap: 24px;
  align-items: center;
  min-width: 0;
}

.record-main strong,
.record-main small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.record-main strong {
  color: var(--text);
  font-size: 15px;
}

.record-main small {
  margin-top: 3px;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 720;
}

.records-table {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
}

.records-table th,
.records-table td {
  border-bottom: 1px solid var(--line-soft);
  padding: 6px 10px;
  text-align: left;
  vertical-align: middle;
  white-space: nowrap;
}

.records-table th {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 850;
}

.records-table tbody tr {
  cursor: pointer;
  user-select: none;
  transition:
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.records-table tbody tr:hover,
.records-table tbody tr.selected {
  background: var(--primary-tint);
  box-shadow: inset 2px 0 0 var(--primary);
}

.records-table tbody tr.checked {
  background: var(--surface-soft);
}

.records-table input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: var(--primary);
}

.records-table .select-cell {
  width: 44px;
  padding: 0 6px;
  text-align: center;
}

.records-table input[data-indeterminate="true"] {
  box-shadow: 0 0 0 2px var(--primary-soft);
}

.date-line {
  display: block;
  color: var(--text);
  font-weight: 800;
}

.records-table small {
  display: block;
  margin-top: 1px;
  color: var(--text-soft);
  font-size: 12px;
}

.category-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
}

.category-cell i {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 8px;
  background: var(--primary-tint);
  color: var(--primary);
  font-style: normal;
}

.project-cell {
  max-width: 150px;
  overflow: hidden;
  color: var(--text);
  font-size: 14px;
  font-weight: 760;
  text-overflow: ellipsis;
}

.account-cell,
.note-cell {
  max-width: 150px;
  overflow: hidden;
  color: var(--text-muted);
  font-size: 13px;
  text-overflow: ellipsis;
}

.tag-cell {
  display: flex;
  gap: 6px;
}

.tag-cell span,
.detail-tags span {
  display: inline-flex;
  min-height: 22px;
  align-items: center;
  border-radius: 999px;
  background: var(--success-soft);
  color: var(--success);
  padding: 0 8px;
  font-size: 12px;
  font-weight: 850;
}

.tag-cell .empty-tag {
  background: transparent;
  color: var(--text-soft);
}

.amount-head,
.amount-cell {
  text-align: right;
}

.amount-cell {
  color: var(--text);
  font-size: 16px;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  white-space: nowrap;
}

.record-body .amount-cell {
  min-width: 120px;
  font-size: 17px;
}

.records-table td.amount-cell {
  font-size: 15px;
}

.amount-cell.expense {
  color: var(--danger);
}

.amount-cell.income {
  color: var(--success);
}

.amount-cell.transfer {
  color: var(--text-muted);
}

.amount-cell.large-expense {
  color: var(--danger);
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 800;
}

.status-pill.posted {
  color: var(--success);
}

.status-pill.pending {
  color: var(--warning);
}

.icon-action {
  display: grid;
  width: 26px;
  height: 26px;
  place-items: center;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text-muted);
}

.icon-action:hover {
  background: var(--surface-soft);
  color: var(--text);
}

.action-cell {
  position: relative;
}

.row-action-menu {
  position: absolute;
  z-index: 20;
  top: 34px;
  right: 10px;
  display: grid;
  min-width: 142px;
  gap: 3px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  padding: 6px;
  box-shadow: 0 18px 44px rgba(29, 45, 80, 0.16);
}

.row-action-menu button {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--text);
  padding: 0 9px;
  font-size: 13px;
  font-weight: 820;
  text-align: left;
}

.row-action-menu button:hover {
  background: var(--primary-tint);
}

.row-action-menu button.danger {
  color: var(--danger);
}

.row-action-menu button.danger:hover {
  background: var(--danger-soft);
}

.pagination-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
}

.pagination-bar button,
.pagination-bar select,
.pagination-bar input {
  min-width: 30px;
  min-height: 30px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--text);
  font-weight: 800;
}

.pagination-bar button.active {
  border-color: var(--primary);
  background: linear-gradient(135deg, var(--primary), #5a83ff);
  color: #fff;
  box-shadow: 0 10px 18px rgba(47, 107, 255, 0.2);
}

.pagination-bar button:disabled {
  color: var(--text-soft);
  cursor: not-allowed;
  opacity: 0.55;
}

.pagination-bar select {
  width: 96px;
  padding: 0 10px;
}

.pagination-bar input {
  width: 56px;
  padding: 0 10px;
  text-align: center;
}

.pagination-bar span {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.pagination-ellipsis {
  min-width: 24px;
  text-align: center;
}

.detail-panel {
  border-left: 1px solid var(--line);
  overflow: hidden;
}

.detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  padding: 12px;
}

.detail-head h2 {
  margin: 0;
  color: var(--text);
  font-size: 16px;
}

.detail-head button {
  border: 0;
  background: transparent;
  color: var(--text-muted);
}

.detail-hero {
  display: grid;
  gap: 7px;
  justify-items: start;
  padding: 14px 12px;
}

.detail-hero span {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 12px;
  background: var(--primary-tint);
  color: var(--primary);
  font-size: 20px;
  font-weight: 900;
}

.detail-hero strong {
  color: var(--text);
  font-size: 16px;
}

.detail-hero b {
  color: var(--danger);
  font-size: 24px;
  font-weight: 900;
}

.detail-hero b.income,
.detail-list dd.income {
  color: var(--success);
}

.detail-hero b.transfer,
.detail-list dd.transfer {
  color: var(--text-muted);
}

.detail-hero b.large-expense,
.detail-list dd.large-expense {
  color: var(--danger);
}

.detail-hero small {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
  font-weight: 800;
}

.detail-hero small i {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--success);
}

.detail-edit,
.copy-button {
  width: calc(100% - 24px);
  margin: 0 12px 10px;
}

.detail-list {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0 12px 12px;
}

.detail-list div {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 10px;
  border-top: 1px solid var(--line-soft);
  padding: 7px 0;
}

.detail-list dt {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 800;
}

.detail-list dd {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--text);
  font-size: 13px;
  font-weight: 750;
  text-align: right;
}

.detail-list dd.expense {
  color: var(--danger);
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.bulk-panel {
  display: grid;
  gap: 14px;
}

.bulk-panel p {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.7;
}

.bulk-status-field {
  display: grid;
  gap: 8px;
}

.bulk-status-field select {
  min-height: 42px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--text);
  padding: 0 12px;
  font: inherit;
  font-weight: 760;
}

.bulk-preview {
  display: grid;
  gap: 8px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  padding: 12px;
}

.bulk-preview span,
.bulk-preview em {
  overflow: hidden;
  color: var(--text-muted);
  font-size: 13px;
  font-style: normal;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bulk-preview em {
  color: var(--primary);
  font-weight: 850;
}

.bulk-panel-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

@media (max-width: 1180px) {
  .details-workspace {
    grid-template-columns: 1fr;
  }

  .detail-panel {
    order: -1;
  }
}

@media (max-width: 720px) {
  .transactions-shell {
    padding: 10px;
  }

  .page-intro,
  .selection-bar {
    align-items: stretch;
    flex-direction: column;
  }

  .records-toolbar {
    grid-template-columns: 1fr;
  }

  .intro-totals,
  .selection-bar div {
    justify-content: flex-start;
  }
}
</style>
