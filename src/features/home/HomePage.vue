<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  BookOpen,
  BriefcaseBusiness,
  Bus,
  ChevronRight,
  Circle,
  Coins,
  Coffee,
  Eye,
  Home as HomeIcon,
  Pill,
  Receipt,
  Repeat,
  SendHorizontal,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Tags,
  TrendingDown,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-vue-next'
import BaseDrawer from '../../components/feedback/BaseDrawer.vue'
import BaseInput from '../../components/base/BaseInput.vue'
import BaseSelect from '../../components/base/BaseSelect.vue'
import QuickTransactionForm from '../transactions/QuickTransactionForm.vue'
import { parseQuickEntries, parseQuickEntryWithAi, type ParsedQuickEntry } from '../../services/quickEntryParser'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import type { QuickTemplate } from '../../types/quickTemplate'
import type { Transaction, TransactionType } from '../../types/transaction'
import { currentTime, today } from '../../utils/date'
import { formatMoney } from '../../utils/money'

const store = useBookkeepingStore()
const ui = useUiStore()
const router = useRouter()
const editing = ref<Transaction | null>(null)
const copySource = ref<Transaction | null>(null)
const copyToken = ref(0)
const quickDrawerOpen = ref(false)
const editingQuickId = ref('')
const quickError = ref('')
const fastInput = ref('')
const fastSaving = ref(false)
const fastError = ref('')
const quickForm = reactive({
  name: '',
  type: 'expense' as TransactionType,
  amount: 0,
  categoryId: '',
  accountId: '',
  item: '',
  note: '',
})

const todayTransactions = computed(() => store.allTransactions.filter((transaction) => transaction.date === today()))
const todayExpense = computed(() =>
  todayTransactions.value
    .filter((transaction) => transaction.type === 'expense' || transaction.type === 'repayment')
    .reduce((total, transaction) => total + transaction.amount, 0),
)
const todayIncome = computed(() =>
  todayTransactions.value
    .filter((transaction) => transaction.type === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0),
)
const recentRecords = computed(() => store.recentTransactions.slice(0, 14))
const quickItems = computed(() => store.quickTemplates.slice(0, 6))
const transactionTypeOptions = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
  { value: 'repayment', label: '还款' },
  { value: 'transfer', label: '转账' },
]
const quickCategoryOptions = computed(() =>
  store.activeCategories
    .filter((category) => category.type === quickForm.type)
    .map((category) => ({ value: category.id, label: category.name })),
)
const quickAccountOptions = computed(() => store.activeAccounts.map((account) => ({ value: account.id, label: account.name })))
const editingQuickTemplate = computed(() => store.quickTemplates.find((template) => template.id === editingQuickId.value))
const fastParsed = computed(() =>
  parseQuickEntries(fastInput.value, {
    accounts: store.activeAccounts,
    categories: store.activeCategories,
    defaultAccountId: store.settings?.defaultAccountId,
    recentTransactions: store.recentTransactions,
    tags: store.activeTags,
  }),
)
const categoryIcons = {
  book: BookOpen,
  briefcase: BriefcaseBusiness,
  bus: Bus,
  circle: Circle,
  coins: Coins,
  coffee: Coffee,
  bowl: Utensils,
  home: HomeIcon,
  pill: Pill,
  receipt: Receipt,
  repeat: Repeat,
  shirt: Shirt,
  'shopping-bag': ShoppingBag,
  utensils: Utensils,
  wallet: Wallet,
}

watch(
  () => quickForm.type,
  () => {
    if (!quickCategoryOptions.value.some((option) => option.value === quickForm.categoryId)) {
      quickForm.categoryId = quickCategoryOptions.value[0]?.value ?? ''
    }
  },
)

function iconComponent(icon: string) {
  return categoryIcons[icon as keyof typeof categoryIcons] ?? Tags
}

async function submitFastInput(): Promise<void> {
  fastError.value = ''
  fastSaving.value = true
  try {
    const parsed = await parseFastEntryForSubmit()
    if (!parsed.ok) {
      fastError.value = parsed.message
      return
    }
    const saveResult = await saveParsedFastEntries(parsed.value)
    if (saveResult.saved > 0) fastInput.value = ''
    if (saveResult.saved === 0 && saveResult.skipped > 0) {
      fastError.value = `已跳过 ${saveResult.skipped} 笔需确认账单，未保存`
      return
    }
    if (saveResult.skipped > 0) {
      fastError.value = `已保存 ${saveResult.saved} 笔，跳过 ${saveResult.skipped} 笔`
    }
    if (saveResult.saved > 0) {
      ui.showToast(saveResult.saved === 1 ? '已保存 1 笔账单' : `已保存 ${saveResult.saved} 笔账单`, 'success')
    }
  } catch (error) {
    fastError.value = error instanceof Error ? error.message : '保存失败'
  } finally {
    fastSaving.value = false
  }
}

async function parseFastEntryForSubmit() {
  const localResult = fastParsed.value
  const settings = store.settings
  if (localResult.ok && localResult.value.some((entry) => entry.needsReview)) return localResult
  const hasLowConfidence = localResult.ok && localResult.value.some((entry) => entry.confidence !== 'high')
  const shouldUseAi =
    settings?.aiParseEnabled
    && Boolean(settings.deepSeekApiKey.trim())
    && (settings.aiParsePreferAi || !localResult.ok || hasLowConfidence)
  if (!shouldUseAi) return localResult

  const aiResult = await parseQuickEntryWithAi(
    fastInput.value,
    {
      accounts: store.activeAccounts,
      categories: store.activeCategories,
      defaultAccountId: settings.defaultAccountId,
      recentTransactions: store.recentTransactions,
      tags: store.activeTags,
    },
    {
      apiKey: settings.deepSeekApiKey,
      model: settings.deepSeekModel,
    },
  )
  if (aiResult.ok || !localResult.ok) return aiResult
  return localResult
}

async function saveParsedFastEntries(entries: ParsedQuickEntry[]): Promise<{ saved: number; skipped: number }> {
  let saved = 0
  let skipped = 0
  const reviewTotal = entries.filter((entry) => entry.needsReview).length
  let reviewIndex = 0

  for (const entry of entries) {
    if (entry.needsReview) {
      reviewIndex += 1
      const confirmed = await confirmReviewEntry(entry, reviewIndex, reviewTotal)
      if (!confirmed) {
        skipped += 1
        continue
      }
    }
    await store.saveTransaction(entry.draft)
    saved += 1
  }

  return { saved, skipped }
}

async function confirmReviewEntry(entry: ParsedQuickEntry, index: number, total: number): Promise<boolean> {
  return ui.confirm({
    cancelText: '跳过',
    confirmText: '保存这一笔',
    message: reviewConfirmMessage(entry),
    title: `确认账单 ${index}/${total}：${reviewEntryLabel(entry)}`,
  })
}

function reviewConfirmMessage(entry: ParsedQuickEntry): string {
  const warnings = entry.warnings.length ? entry.warnings.join('；') : '解析结果需要人工确认'
  return [
    `原文：${entry.rawText}`,
    `项目：${entry.summary.item}`,
    `金额：${formatMoney(entry.draft.amount)}`,
    `类型：${transactionKindLabel(entry.transactionKind)}`,
    `分类：${entry.summary.categoryName}`,
    `账户：${entry.summary.accountName}`,
    `日期：${entry.draft.date} ${entry.draft.time}`,
    `原因：${warnings}`,
  ].join('\n')
}

function reviewEntryLabel(entry: ParsedQuickEntry): string {
  const warningText = entry.warnings.join(' ')
  if (warningText.includes('缺少明确项目')) return '项目待确认'
  if (warningText.includes('分期')) return '分期'
  if (warningText.includes('外币')) return '外币'
  if (warningText.includes('模糊')) return '模糊金额'
  if (warningText.includes('金额超过')) return '大额金额'
  if (warningText.includes('正负号')) return '正负号'
  if (entry.transactionKind === 'expense' && warningText) return '支出待确认'
  if (entry.transactionKind === 'income' && warningText) return '收入待确认'
  return transactionKindLabel(entry.transactionKind)
}

function transactionKindLabel(kind: string): string {
  const labels: Record<string, string> = {
    borrowing: '借入',
    deposit: '押金',
    expense: '支出',
    income: '收入',
    investment: '投资',
    lending: '借出',
    refund: '退款',
    reimbursement: '报销',
    repayment: '还款',
    transfer: '转账',
    unknown: '不确定',
  }
  return labels[kind] ?? '不确定'
}

function categoryVisual(transaction: Transaction) {
  const category = store.activeCategories.find((item) => item.id === transaction.categoryId)
  return {
    color: category?.color ?? '#2f6bff',
    icon: iconComponent(category?.icon ?? 'circle'),
  }
}

function copyQuickTemplate(template: QuickTemplate): void {
  const category = store.activeCategories.find((item) => item.id === template.categoryId)
  const account = store.activeAccounts.find((item) => item.id === template.accountId)
  if (!category || !account) return

  editing.value = null
  copySource.value = {
    id: template.id,
    date: today(),
    time: currentTime(),
    occurredAt: `${today()}T${currentTime()}:00.000`,
    type: template.type,
    categoryId: template.categoryId,
    categoryName: category.name,
    item: template.item,
    amount: template.amount,
    accountId: template.accountId,
    accountName: account.name,
    tagIds: [...template.tagIds],
    tagNames: store.activeTags.filter((tag) => template.tagIds.includes(tag.id)).map((tag) => tag.name),
    note: template.note,
    source: 'template',
    status: 'posted',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  copyToken.value += 1
  ui.showToast('已套用快捷模板', 'info')
}

function formatExpense(value: number): string {
  return `-${formatMoney(value)}`
}

function resetQuickForm(): void {
  editingQuickId.value = ''
  quickError.value = ''
  quickForm.name = ''
  quickForm.type = 'expense'
  quickForm.amount = 0
  quickForm.categoryId = quickCategoryOptions.value[0]?.value ?? ''
  quickForm.accountId = quickAccountOptions.value[0]?.value ?? ''
  quickForm.item = ''
  quickForm.note = ''
}

function openQuickManager(): void {
  resetQuickForm()
  quickDrawerOpen.value = true
}

function editQuickTemplate(template: QuickTemplate): void {
  editingQuickId.value = template.id
  quickError.value = ''
  quickForm.name = template.name
  quickForm.type = template.type
  quickForm.amount = template.amount
  quickForm.categoryId = template.categoryId
  quickForm.accountId = template.accountId
  quickForm.item = template.item
  quickForm.note = template.note
}

async function saveQuickTemplate(): Promise<void> {
  const category = store.activeCategories.find((item) => item.id === quickForm.categoryId)
  const account = store.activeAccounts.find((item) => item.id === quickForm.accountId)
  if (!quickForm.name.trim() || !quickForm.item.trim() || quickForm.amount <= 0 || !category || !account) {
    quickError.value = '请填写名称、项目、金额、分类和账户'
    return
  }

  const existing = editingQuickTemplate.value
  await store.saveQuickTemplate(
    {
      name: quickForm.name.trim(),
      type: quickForm.type,
      amount: quickForm.amount,
      categoryId: category.id,
      accountId: account.id,
      item: quickForm.item.trim(),
      tagIds: existing?.tagIds ?? [],
      note: quickForm.note.trim(),
      icon: category.icon,
      color: category.color,
      sortOrder: existing?.sortOrder ?? (store.quickTemplates[store.quickTemplates.length - 1]?.sortOrder ?? 0) + 10,
      enabled: true,
    },
    editingQuickId.value || undefined,
  )
  ui.showToast(editingQuickId.value ? '快捷项已更新' : '快捷项已添加', 'success')
  resetQuickForm()
}

async function removeQuickTemplate(template: QuickTemplate): Promise<void> {
  const confirmed = await ui.confirm({
    title: '删除快捷项？',
    message: `${template.name} · ${formatMoney(template.amount)}`,
    confirmText: '删除',
    tone: 'danger',
  })
  if (!confirmed) return
  await store.removeQuickTemplate(template.id)
  if (editingQuickId.value === template.id) resetQuickForm()
  ui.showToast('快捷项已删除', 'info')
}

async function goTo(name: 'dashboard' | 'transactions' | 'categories'): Promise<void> {
  await router.push({ name })
}
</script>

<template>
  <div class="home-workspace">
    <div class="home-main">
      <section class="entry-card">
        <div class="entry-title-row">
          <div>
            <h1>{{ editing ? '编辑这一笔' : '快速记一笔' }} <Sparkles :size="28" aria-hidden="true" /></h1>
            <p>{{ editing ? '修改后会同步更新看板和明细。' : '轻松记录每一笔收支，养成好习惯' }}</p>
          </div>
        </div>

        <form class="fast-entry" @submit.prevent="submitFastInput">
          <label>
            <span>极速记账</span>
            <input
              v-model="fastInput"
              inputmode="text"
              placeholder="一碗羊肉米线22元，给妈妈 500，微信超市23+18+9"
              type="text"
            />
          </label>
          <button type="submit" :disabled="fastSaving">
            <SendHorizontal :size="18" aria-hidden="true" />
            记一笔
          </button>
          <small v-if="fastError">{{ fastError }}</small>
        </form>

        <QuickTransactionForm
          :copy-source="copySource"
          :copy-token="copyToken"
          :transaction="editing"
          @cancel="editing = null"
          @saved="editing = null"
        />
      </section>

      <section v-if="quickItems.length > 0" class="quick-card">
        <div class="compact-head">
          <h2>快速记账</h2>
          <button type="button" @click="openQuickManager">
            <Settings :size="17" aria-hidden="true" />
            管理快捷项
          </button>
        </div>
        <div class="quick-actions">
          <button
            v-for="item in quickItems"
            :key="item.id"
            :style="{ '--quick-color': item.color }"
            type="button"
            @click="copyQuickTemplate(item)"
          >
            <component :is="iconComponent(item.icon)" :size="22" aria-hidden="true" />
            <span>{{ item.name }}</span>
          </button>
        </div>
      </section>

    </div>

    <aside class="home-rail" aria-label="记账概览">
      <section class="rail-card today-card">
        <div class="rail-head">
          <h2>今日总览</h2>
          <button type="button" aria-label="查看今日总览" @click="goTo('dashboard')"><Eye :size="18" aria-hidden="true" /></button>
        </div>
        <div class="today-metric">
          <span>今日支出</span>
          <strong>{{ formatMoney(todayExpense) }}</strong>
          <small><TrendingDown :size="14" aria-hidden="true" /> 较昨日 -¥32.50 ↓ 20.2%</small>
        </div>
        <div class="today-divider" />
        <div class="today-metric income">
          <span>今日收入</span>
          <strong>{{ formatMoney(todayIncome) }}</strong>
          <small><TrendingUp :size="14" aria-hidden="true" /> 较昨日 ±0.00 — 0%</small>
        </div>
      </section>

      <section class="rail-card recent-card">
        <div class="rail-head">
          <h2>最近记录</h2>
          <button type="button" @click="goTo('transactions')">更多 <ChevronRight :size="15" aria-hidden="true" /></button>
        </div>
        <div class="rail-list">
          <article v-for="record in recentRecords" :key="record.id" class="rail-record">
            <span class="record-icon" :style="{ '--record-color': categoryVisual(record).color }">
              <component :is="categoryVisual(record).icon" :size="20" aria-hidden="true" />
            </span>
            <div>
              <strong>{{ record.item }}</strong>
              <small>{{ record.accountName }}</small>
            </div>
            <div class="record-amount">
              <strong :class="{ income: record.type === 'income' }">
                {{ record.type === 'income' ? formatMoney(record.amount) : formatExpense(record.amount) }}
              </strong>
              <small>{{ record.date === today() ? '今天' : record.date.slice(5) }}</small>
            </div>
          </article>
        </div>
      </section>

    </aside>

    <BaseDrawer :open="quickDrawerOpen" title="管理快捷项" @close="quickDrawerOpen = false">
      <section class="quick-manager">
        <div class="quick-manager-list">
          <article v-for="template in store.quickTemplates" :key="template.id" class="quick-manager-item">
            <span :style="{ '--quick-color': template.color }">
              <component :is="iconComponent(template.icon)" :size="18" aria-hidden="true" />
            </span>
            <div>
              <strong>{{ template.name }}</strong>
              <small>{{ template.item }} · {{ formatMoney(template.amount) }}</small>
            </div>
            <button type="button" @click="editQuickTemplate(template)">编辑</button>
            <button class="danger" type="button" @click="removeQuickTemplate(template)">删除</button>
          </article>
        </div>

        <div class="quick-editor">
          <h3>{{ editingQuickId ? '编辑快捷项' : '新增快捷项' }}</h3>
          <BaseInput v-model="quickForm.name" label="快捷名称 *" maxlength="16" placeholder="例如：早餐" />
          <BaseInput v-model="quickForm.item" label="账单项目 *" maxlength="40" placeholder="例如：早餐 - 豆浆油条" />
          <BaseInput v-model="quickForm.amount" label="默认金额 *" min="0" step="0.01" type="number" placeholder="例如：8.5" />
          <BaseSelect v-model="quickForm.type" label="账单类型" :options="transactionTypeOptions" />
          <BaseSelect v-model="quickForm.categoryId" label="分类" :options="quickCategoryOptions" />
          <BaseSelect v-model="quickForm.accountId" label="账户" :options="quickAccountOptions" />
          <BaseInput v-model="quickForm.note" label="备注" maxlength="80" placeholder="可选" />
          <small v-if="quickError" class="quick-error">{{ quickError }}</small>
          <div class="quick-editor-actions">
            <button type="button" @click="resetQuickForm">清空</button>
            <button class="primary" type="button" @click="saveQuickTemplate">{{ editingQuickId ? '保存修改' : '添加快捷项' }}</button>
          </div>
        </div>
      </section>
    </BaseDrawer>
  </div>
</template>

<style scoped>
.home-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  grid-template-rows: minmax(0, 1fr);
  gap: 0;
  align-items: stretch;
}

.home-main {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  gap: 0;
}

.entry-card,
.quick-card,
.rail-card {
  background: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.entry-card {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
  padding: clamp(18px, 2.2vh, 26px);
}

.entry-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: clamp(8px, 1.2vh, 12px);
}

.entry-title-row h1 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--text);
  font-size: 24px;
  letter-spacing: 0;
}

.entry-title-row h1 svg {
  color: var(--primary);
}

.entry-title-row p {
  margin: 3px 0 0;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 650;
}

.fast-entry {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 132px;
  gap: 10px;
  align-items: end;
  margin-bottom: clamp(14px, 2vh, 20px);
}

.fast-entry label {
  display: grid;
  gap: 7px;
}

.fast-entry label span {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 850;
}

.fast-entry input {
  width: 100%;
  min-height: 52px;
  border: 1px solid rgba(47, 107, 255, 0.18);
  border-radius: 14px;
  background: var(--surface-soft);
  color: var(--text);
  padding: 0 16px;
  font-size: 20px;
  font-weight: 850;
  outline: none;
}

.fast-entry input:focus {
  border-color: var(--primary);
  background: var(--surface);
  box-shadow: var(--focus-ring);
}

.fast-entry button {
  display: inline-flex;
  min-height: 52px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: 14px;
  background: var(--primary);
  color: #fff;
  font-weight: 900;
}

.fast-entry button:disabled {
  cursor: not-allowed;
  opacity: 0.62;
}

.fast-entry small {
  grid-column: 1 / -1;
  color: var(--danger);
  font-size: 12px;
  font-weight: 800;
}

.quick-card {
  border-top: 1px solid var(--line);
  padding: 12px 14px 14px;
}

.compact-head,
.rail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.compact-head h2,
.rail-head h2 {
  margin: 0;
  color: var(--text);
  font-size: 17px;
}

.compact-head button,
.rail-head button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.quick-actions {
  display: grid;
  margin-top: 12px;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
}

.quick-actions button {
  display: inline-flex;
  min-width: 0;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid color-mix(in srgb, var(--quick-color, var(--primary)) 18%, var(--line));
  border-radius: 11px;
  background: color-mix(in srgb, var(--quick-color, var(--primary)) 7%, var(--surface));
  color: var(--text);
  font-weight: 800;
}

.quick-actions svg {
  color: var(--quick-color, var(--primary));
}

.quick-actions span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.home-rail {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100%;
  min-height: 0;
  overflow: hidden;
  gap: 0;
  border-left: 1px solid var(--line);
}

.rail-card {
  min-height: 0;
  overflow: hidden;
  padding: clamp(10px, 1.25vh, 14px);
}

.recent-card {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  border-top: 1px solid var(--line);
}

.rail-head button[aria-label] {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 999px;
  background: var(--surface-soft);
  color: var(--text-muted);
}

.today-metric {
  display: grid;
  gap: 5px;
  margin-top: 10px;
}

.today-metric span {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.today-metric strong {
  color: var(--primary);
  font-size: 23px;
  line-height: 1;
}

.today-metric.income strong {
  color: var(--success);
}

.today-metric small {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--success);
  font-size: 12px;
  font-weight: 700;
}

.today-metric.income small {
  color: var(--text-soft);
}

.today-divider {
  height: 1px;
  margin-top: 10px;
  background: var(--line-soft);
}

.rail-list {
  display: grid;
  align-content: start;
  gap: 10px;
  min-height: 0;
  margin-top: 12px;
  overflow: auto;
  padding-right: 2px;
}

.rail-record {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) auto;
  gap: 9px;
  align-items: center;
}

.record-icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 11px;
  background: color-mix(in srgb, var(--record-color, var(--primary)) 12%, var(--surface));
  color: var(--record-color, var(--primary));
}

.rail-record strong,
.rail-record small {
  display: block;
}

.rail-record strong {
  overflow: hidden;
  color: var(--text);
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail-record small {
  margin-top: 4px;
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 650;
}

.record-amount {
  text-align: right;
}

.record-amount strong {
  color: var(--danger);
}

.record-amount strong.income {
  color: var(--success);
}

.quick-manager {
  display: grid;
  gap: 18px;
}

.entry-card :deep(.quick-form) {
  align-content: start;
  gap: clamp(9px, 1.2vh, 13px);
  min-height: 0;
}

.entry-card :deep(.suggestions) {
  display: none;
}

.entry-card :deep(.tag-picker) {
  display: none;
}

.entry-card :deep(.optional-grid) {
  grid-template-columns: minmax(0, 1fr);
}

.entry-card :deep(.type-tabs) {
  border-color: var(--line);
  background: var(--surface-soft);
}

.entry-card :deep(.project-field .control),
.entry-card :deep(.note-field .control),
.entry-card :deep(.select-control) {
  border-color: var(--line);
}

.entry-card :deep(.quick-options) {
  gap: 8px;
}

.entry-card :deep(.quick-option) {
  border-color: var(--line);
  background: var(--surface);
  box-shadow: none;
}

.entry-card :deep(.quick-option.active) {
  border-color: var(--primary);
}

.entry-card :deep(.amount-control) {
  min-height: clamp(70px, 8.5vh, 86px);
  border-color: rgba(47, 107, 255, 0.2);
  background: var(--surface-soft);
}

.entry-card :deep(.amount-control input) {
  font-size: clamp(44px, 4vw, 58px);
  letter-spacing: 0;
}

.entry-card :deep(.amount-control span) {
  font-size: 24px;
}

.entry-card :deep(.form-actions) {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.entry-card :deep(.form-actions .button) {
  min-height: 44px;
}

.quick-manager-list {
  display: grid;
  gap: 10px;
}

.quick-manager-item {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto auto;
  gap: 10px;
  align-items: center;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  padding: 12px;
}

.quick-manager-item > span {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 13px;
  background: color-mix(in srgb, var(--quick-color, var(--primary)) 12%, var(--surface));
  color: var(--quick-color, var(--primary));
}

.quick-manager-item strong,
.quick-manager-item small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-manager-item strong {
  color: var(--text);
  font-size: 14px;
}

.quick-manager-item small {
  margin-top: 4px;
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 700;
}

.quick-manager-item button,
.quick-editor-actions button {
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 9px 12px;
  font-weight: 850;
}

.quick-manager-item button.danger {
  border-color: color-mix(in srgb, var(--danger) 28%, var(--line));
  color: var(--danger);
}

.quick-editor {
  display: grid;
  gap: 12px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface-soft);
  padding: 16px;
}

.quick-editor h3 {
  margin: 0;
  font-size: 17px;
}

.quick-error {
  color: var(--danger);
  font-size: 12px;
  font-weight: 750;
}

.quick-editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.quick-editor-actions button.primary {
  border-color: var(--primary);
  background: var(--primary);
  color: #fff;
}

@media (max-width: 960px) {
  .home-workspace {
    grid-template-columns: 1fr;
  }

  .home-rail {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: auto;
    border-top: 1px solid var(--line);
    border-left: 0;
  }

  .recent-card {
    border-top: 0;
    border-left: 1px solid var(--line);
  }
}

@media (max-width: 520px) {
  .entry-card {
    padding: 22px;
  }

  .entry-title-row h1 {
    font-size: 24px;
  }

  .home-rail,
  .quick-actions {
    grid-template-columns: 1fr;
  }

  .recent-card {
    border-top: 1px solid var(--line);
    border-left: 0;
  }

  .fast-entry {
    grid-template-columns: 1fr;
  }
}
</style>
