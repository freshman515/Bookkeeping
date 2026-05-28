<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Archive,
  Banknote,
  Check,
  CreditCard,
  Eye,
  Landmark,
  Pencil,
  Plus,
  RefreshCcw,
  Star,
  Smartphone,
  Sparkles,
  WalletCards,
  X,
} from 'lucide-vue-next'
import BaseButton from '../../components/base/BaseButton.vue'
import BaseInput from '../../components/base/BaseInput.vue'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import type { Account } from '../../types/account'
import type { Transaction } from '../../types/transaction'
import { formatMoney, normalizeAmount } from '../../utils/money'

interface AccountForm {
  name: string
  color: string
}

interface AccountStat {
  account: Account
  group: AccountGroup
  icon: typeof CreditCard
  monthOutflow: number
  monthIncome: number
  monthRepayment: number
  totalOutflow: number
  totalIncome: number
  netFlow: number
  transactionCount: number
  lastUsed: string
  recentTransactions: Transaction[]
}

type AccountGroup = 'asset' | 'wallet' | 'credit' | 'cash' | 'other'
type AccountTab = 'all' | AccountGroup

const store = useBookkeepingStore()
const ui = useUiStore()
const router = useRouter()
const selectedAccountId = ref('')
const activeTab = ref<AccountTab>('all')
const editing = ref<Account | null>(null)
const editorOpen = ref(false)
const saving = ref(false)
const refreshing = ref(false)
const errorMessage = ref('')

const form = reactive<AccountForm>({
  name: '',
  color: '#2f6bff',
})

const tabs: Array<{ value: AccountTab; label: string }> = [
  { value: 'all', label: '全部账户' },
  { value: 'asset', label: '银行卡' },
  { value: 'wallet', label: '支付钱包' },
  { value: 'credit', label: '信用账户' },
  { value: 'cash', label: '现金' },
]

const formTitle = computed(() => (editing.value ? '编辑账户' : '新增账户'))
const defaultAccountId = computed(() => store.settings?.defaultAccountId ?? '')

const accountStats = computed<AccountStat[]>(() =>
  store.activeAccounts.map((account) => {
    const monthTransactions = store.monthTransactions.filter((transaction) => transaction.accountId === account.id)
    const allTransactions = store.allTransactions.filter((transaction) => transaction.accountId === account.id)
    const monthOutflow = sumByType(monthTransactions, ['expense', 'repayment'])
    const monthIncome = sumByType(monthTransactions, ['income'])
    const monthRepayment = sumByType(monthTransactions, ['repayment'])
    const totalOutflow = sumByType(allTransactions, ['expense', 'repayment'])
    const totalIncome = sumByType(allTransactions, ['income'])
    const recentTransactions = allTransactions.slice(0, 5)

    return {
      account,
      group: classifyAccount(account),
      icon: accountIcon(account),
      monthOutflow,
      monthIncome,
      monthRepayment,
      totalOutflow,
      totalIncome,
      netFlow: normalizeAmount(totalIncome - totalOutflow),
      transactionCount: allTransactions.length,
      lastUsed: recentTransactions[0]?.date ?? '暂无记录',
      recentTransactions,
    }
  }),
)

const filteredAccountStats = computed(() =>
  accountStats.value.filter((stat) => activeTab.value === 'all' || stat.group === activeTab.value),
)

const selectedStat = computed(() => {
  return (
    filteredAccountStats.value.find((stat) => stat.account.id === selectedAccountId.value) ??
    filteredAccountStats.value[0] ??
    null
  )
})

const monthOutflowTotal = computed(() => normalizeAmount(accountStats.value.reduce((total, item) => total + item.monthOutflow, 0)))
const monthIncomeTotal = computed(() => normalizeAmount(accountStats.value.reduce((total, item) => total + item.monthIncome, 0)))
const usedAccountCount = computed(() => accountStats.value.filter((item) => item.transactionCount > 0).length)
const creditAccountCount = computed(() => accountStats.value.filter((item) => item.group === 'credit').length)

watch(
  () => store.activeAccounts.map((account) => account.id).join(','),
  () => {
    if (!selectedAccountId.value || !store.activeAccounts.some((account) => account.id === selectedAccountId.value)) {
      selectedAccountId.value = store.activeAccounts[0]?.id ?? ''
    }
  },
  { immediate: true },
)

watch(activeTab, () => {
  const stillVisible = filteredAccountStats.value.some((stat) => stat.account.id === selectedAccountId.value)
  if (!stillVisible) selectedAccountId.value = filteredAccountStats.value[0]?.account.id ?? ''
})

function sumByType(transactions: Transaction[], types: Transaction['type'][]): number {
  return normalizeAmount(
    transactions.reduce((total, transaction) => (types.includes(transaction.type) ? total + transaction.amount : total), 0),
  )
}

function classifyAccount(account: Account): AccountGroup {
  const name = account.name
  if (name.includes('现金')) return 'cash'
  if (name.includes('花呗') || name.includes('月付') || name.includes('信用') || name.includes('白条')) return 'credit'
  if (name.includes('微信') || name.includes('支付宝') || name.includes('云闪付')) return 'wallet'
  if (name.includes('银行') || name.includes('储蓄') || name.includes('卡')) return 'asset'
  return 'other'
}

function accountIcon(account: Account) {
  const group = classifyAccount(account)
  if (group === 'wallet') return Smartphone
  if (group === 'cash') return Banknote
  if (group === 'asset') return Landmark
  return CreditCard
}

function accountGroupLabel(group: AccountGroup): string {
  const labels: Record<AccountGroup, string> = {
    asset: '银行卡',
    wallet: '支付钱包',
    credit: '信用账户',
    cash: '现金',
    other: '其他账户',
  }
  return labels[group]
}

function transactionAmountClass(transaction: Transaction): string {
  if (transaction.type === 'income') return 'amount-income'
  if (transaction.type === 'transfer') return 'amount-neutral'
  return 'amount-expense'
}

function transactionPrefix(transaction: Transaction): string {
  if (transaction.type === 'income') return '+'
  if (transaction.type === 'transfer') return ''
  return '-'
}

function accountStyle(account: Account): Record<string, string> {
  return { '--account-color': account.color }
}

function selectAccount(account: Account): void {
  selectedAccountId.value = account.id
}

function resetForm(): void {
  editing.value = null
  form.name = ''
  form.color = '#2f6bff'
  errorMessage.value = ''
}

function startCreate(): void {
  resetForm()
  editorOpen.value = true
}

function closeEditor(): void {
  editorOpen.value = false
  resetForm()
}

function editAccount(account: Account): void {
  editing.value = account
  selectedAccountId.value = account.id
  form.name = account.name
  form.color = account.color
  errorMessage.value = ''
  editorOpen.value = true
}

async function refreshAccounts(): Promise<void> {
  refreshing.value = true
  try {
    await store.refreshAll()
    ui.showToast('账户数据已刷新', 'success')
  } finally {
    refreshing.value = false
  }
}

async function viewAccountTransactions(account: Account): Promise<void> {
  await store.applyFilters({
    keyword: '',
    type: 'all',
    accountId: account.id,
    categoryId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
  })
  await router.push({ name: 'transactions' })
}

async function setDefaultAccount(account: Account): Promise<void> {
  if (!store.settings) return
  await store.saveSettings({ ...store.settings, defaultAccountId: account.id })
  ui.showToast(`默认账户已设为 ${account.name}`, 'success')
}

async function submit(): Promise<void> {
  if (!form.name.trim()) {
    errorMessage.value = '请输入账户名称'
    return
  }
  saving.value = true
  errorMessage.value = ''
  try {
    const account = await store.saveAccount({ name: form.name, color: form.color, balance: editing.value?.balance ?? 0 }, editing.value?.id)
    selectedAccountId.value = account.id
    ui.showToast(editing.value ? '账户已更新' : '账户已添加')
    closeEditor()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '保存失败'
    ui.showToast(errorMessage.value, 'danger')
  } finally {
    saving.value = false
  }
}

async function archive(account: Account): Promise<void> {
  const confirmed = await ui.confirm({
    title: '归档这个账户？',
    message: `${account.name}\n归档后不会出现在新增账单的账户选择中，历史账单仍会保留。`,
    confirmText: '归档',
    tone: 'danger',
  })
  if (!confirmed) return

  await store.removeAccount(account.id)
  ui.showToast('账户已归档', 'info')
  if (editing.value?.id === account.id) {
    resetForm()
  }
}
</script>

<template>
  <div class="page account-page">
    <header class="page-header">
      <div>
        <h1 class="page-title">账户管理</h1>
        <p class="page-subtitle">管理银行卡、支付钱包、信用账户和现金，快速查看每个账户的账单状态。</p>
      </div>
      <div class="page-actions">
        <BaseButton :loading="refreshing" variant="secondary" @click="refreshAccounts">
          <RefreshCcw :size="16" aria-hidden="true" />
          刷新
        </BaseButton>
        <BaseButton variant="primary" @click="startCreate">
          <Plus :size="17" aria-hidden="true" />
          新增账户
        </BaseButton>
      </div>
    </header>

    <section class="account-overview" aria-label="账户概览">
      <article>
        <span>活跃账户</span>
        <strong>{{ store.activeAccounts.length }}</strong>
        <small>{{ usedAccountCount }} 个已有账单记录</small>
      </article>
      <article>
        <span>本月流出</span>
        <strong class="amount-expense">{{ formatMoney(monthOutflowTotal) }}</strong>
        <small>消费和还款合计</small>
      </article>
      <article>
        <span>本月收入</span>
        <strong class="amount-income">{{ formatMoney(monthIncomeTotal) }}</strong>
        <small>按收款账户归集</small>
      </article>
      <article>
        <span>信用账户</span>
        <strong>{{ creditAccountCount }}</strong>
        <small>花呗、月付等单独管理</small>
      </article>
    </section>

    <div class="account-workspace">
      <section class="panel account-list-panel">
        <div class="panel-header account-list-header">
          <div>
            <h2 class="panel-title">账户列表</h2>
            <p>选择账户查看账单记录，也可以直接编辑或归档。</p>
          </div>
          <div class="tab-strip" role="tablist" aria-label="账户类型筛选">
            <button
              v-for="tab in tabs"
              :key="tab.value"
              :class="{ active: activeTab === tab.value }"
              type="button"
              @click="activeTab = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div class="panel-body account-grid">
          <article
            v-for="stat in filteredAccountStats"
            :key="stat.account.id"
            class="account-card"
            :class="{ selected: selectedStat?.account.id === stat.account.id }"
            :style="accountStyle(stat.account)"
            @click="selectAccount(stat.account)"
          >
            <div class="account-card-top">
              <span class="account-icon">
                <component :is="stat.icon" :size="22" aria-hidden="true" />
              </span>
              <div class="account-title">
                <strong>{{ stat.account.name }}</strong>
                <span>
                  {{ accountGroupLabel(stat.group) }}
                  <em>{{ stat.transactionCount }} 笔账单</em>
                </span>
              </div>
            </div>

            <div class="account-card-stats">
              <div>
                <span>本月流出</span>
                <b class="amount-expense">{{ formatMoney(stat.monthOutflow) }}</b>
              </div>
              <div>
                <span>本月收入</span>
                <b class="amount-income">{{ formatMoney(stat.monthIncome) }}</b>
              </div>
            </div>

            <div class="account-card-bottom">
              <span>{{ stat.lastUsed === '暂无记录' ? '暂无账单记录' : `最近 ${stat.lastUsed}` }}</span>
              <span v-if="defaultAccountId === stat.account.id" class="default-chip">默认</span>
            </div>

            <div class="card-actions" @click.stop>
              <button type="button" :aria-label="`查看 ${stat.account.name} 明细`" @click="viewAccountTransactions(stat.account)">
                <Eye :size="14" aria-hidden="true" />
                明细
              </button>
              <button type="button" :aria-label="`编辑 ${stat.account.name}`" @click="editAccount(stat.account)">
                <Pencil :size="14" aria-hidden="true" />
                编辑
              </button>
              <button type="button" :aria-label="`归档 ${stat.account.name}`" @click="archive(stat.account)">
                <Archive :size="14" aria-hidden="true" />
                归档
              </button>
            </div>
          </article>
          <p v-if="filteredAccountStats.length === 0" class="account-empty">当前类型还没有账户，新增后会显示在这里。</p>
        </div>
      </section>

      <aside class="account-side">
        <section v-if="selectedStat" class="panel detail-panel" :style="accountStyle(selectedStat.account)">
          <div class="detail-head">
            <span class="account-icon large">
              <component :is="selectedStat.icon" :size="26" aria-hidden="true" />
            </span>
            <div>
              <strong>{{ selectedStat.account.name }}</strong>
              <small>{{ accountGroupLabel(selectedStat.group) }} · 最近使用 {{ selectedStat.lastUsed }}{{ defaultAccountId === selectedStat.account.id ? ' · 默认账户' : '' }}</small>
            </div>
          </div>
          <div class="detail-actions">
            <button type="button" @click="viewAccountTransactions(selectedStat.account)">
              <Eye :size="15" aria-hidden="true" />
              查看明细
            </button>
            <button type="button" @click="editAccount(selectedStat.account)">
              <Pencil :size="15" aria-hidden="true" />
              编辑账户
            </button>
            <button type="button" :disabled="defaultAccountId === selectedStat.account.id" @click="setDefaultAccount(selectedStat.account)">
              <Star :size="15" aria-hidden="true" />
              {{ defaultAccountId === selectedStat.account.id ? '已是默认' : '设为默认' }}
            </button>
          </div>
          <div class="detail-stats">
            <div>
              <span>本月流出</span>
              <b class="amount-expense">{{ formatMoney(selectedStat.monthOutflow) }}</b>
            </div>
            <div>
              <span>本月收入</span>
              <b class="amount-income">{{ formatMoney(selectedStat.monthIncome) }}</b>
            </div>
            <div>
              <span>还款支出</span>
              <b>{{ formatMoney(selectedStat.monthRepayment) }}</b>
            </div>
          </div>

          <div class="recent-block">
            <div class="block-title">
              <h3>最近账单</h3>
              <span>{{ selectedStat.transactionCount }} 笔</span>
            </div>
            <div v-if="selectedStat.recentTransactions.length" class="recent-list">
              <div v-for="transaction in selectedStat.recentTransactions" :key="transaction.id" class="recent-item">
                <span>{{ transaction.categoryName }}</span>
                <div>
                  <strong>{{ transaction.item }}</strong>
                  <small>{{ transaction.date }} {{ transaction.time }}</small>
                </div>
                <b :class="transactionAmountClass(transaction)">
                  {{ transactionPrefix(transaction) }}{{ formatMoney(transaction.amount) }}
                </b>
              </div>
            </div>
            <p v-else class="empty-copy">这个账户还没有账单记录。</p>
          </div>
        </section>

      </aside>
    </div>

    <Teleport to="body">
      <div v-if="editorOpen" class="account-dialog-backdrop" role="presentation" @click.self="closeEditor">
        <section class="account-dialog" role="dialog" aria-modal="true" :aria-label="formTitle">
          <header>
            <div>
              <h2>{{ formTitle }}</h2>
              <p>{{ editing ? '修改账户名称和展示颜色。' : '添加一个新的常用付款或收款账户。' }}</p>
            </div>
            <button type="button" aria-label="关闭账户弹窗" @click="closeEditor">
              <X :size="18" aria-hidden="true" />
            </button>
          </header>
          <form class="editor-form" @submit.prevent="submit">
            <BaseInput v-model="form.name" label="账户名称" maxlength="24" placeholder="例如：招商银行储蓄卡" />
            <div class="color-layout">
              <BaseInput v-model="form.color" label="展示颜色" type="color" />
              <div class="account-preview" :style="{ '--account-color': form.color }">
                <span>
                  <WalletCards :size="19" aria-hidden="true" />
                </span>
                <div>
                  <strong>{{ form.name || '账户预览' }}</strong>
                  <small>用于列表、筛选和记账选择</small>
                </div>
              </div>
            </div>
            <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>
            <div class="editor-hint">
              <Sparkles :size="16" aria-hidden="true" />
              账户类型会根据名称自动归类，常见关键词包括银行卡、微信、支付宝、现金、花呗和月付。
            </div>
            <div class="form-actions">
              <BaseButton :disabled="saving" type="button" variant="secondary" @click="closeEditor">取消</BaseButton>
              <BaseButton :loading="saving" type="submit" variant="primary">
                <Check v-if="editing" :size="17" aria-hidden="true" />
                <Plus v-else :size="17" aria-hidden="true" />
                {{ editing ? '保存修改' : '添加账户' }}
              </BaseButton>
            </div>
          </form>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.account-page {
  grid-template-rows: auto auto minmax(0, 1fr);
  gap: 14px;
}

.page-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.account-overview {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.account-overview article {
  --overview-accent: var(--primary);
  position: relative;
  overflow: hidden;
  display: grid;
  gap: 5px;
  min-height: 88px;
  border: 1px solid color-mix(in srgb, var(--overview-accent) 14%, var(--line));
  border-radius: 14px;
  background: linear-gradient(180deg, var(--surface), color-mix(in srgb, var(--overview-accent) 4%, var(--surface)));
  padding: 12px 14px 12px 16px;
  box-shadow: var(--shadow-xs);
}

.account-overview article:nth-child(2) {
  --overview-accent: var(--danger);
}

.account-overview article:nth-child(3) {
  --overview-accent: var(--success);
}

.account-overview article:nth-child(4) {
  --overview-accent: var(--purple);
}

.account-overview article::before {
  position: absolute;
  inset: 12px auto 12px 0;
  width: 4px;
  border-radius: 0 999px 999px 0;
  background: var(--overview-accent);
  content: '';
}

.account-overview span,
.account-overview small {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.account-overview strong {
  align-self: end;
  font-size: 24px;
  line-height: 1;
}

.account-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 376px;
  min-height: 0;
  gap: 12px;
  align-items: stretch;
}

.account-list-header {
  align-items: flex-start;
  flex-direction: column;
  padding: 14px;
}

.account-list-header p {
  margin: 5px 0 0;
  color: var(--text-muted);
  font-size: 13px;
}

.account-list-panel {
  display: grid;
  min-height: 0;
  overflow: hidden;
  grid-template-rows: auto minmax(0, 1fr);
}

.account-list-panel .panel-body {
  min-height: 0;
  overflow: auto;
}

.tab-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.tab-strip button {
  min-height: 30px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-secondary);
  padding: 0 12px;
  font-size: 12px;
  font-weight: 800;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.tab-strip button.active {
  border-color: rgba(47, 107, 255, 0.25);
  background: var(--primary-tint);
  color: var(--primary);
  box-shadow: none;
}

.account-grid {
  display: grid;
  align-content: start;
  align-items: start;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  grid-auto-rows: minmax(184px, auto);
  gap: 12px;
}

.account-empty {
  display: grid;
  min-height: 150px;
  place-items: center;
  border: 1px dashed var(--line);
  border-radius: 14px;
  background: var(--surface-soft);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.account-card {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 184px;
  flex-direction: column;
  gap: 12px;
  border: 1px solid color-mix(in srgb, var(--account-color) 18%, var(--line));
  border-radius: 14px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--account-color) 5%, var(--surface)), var(--surface) 48%);
  padding: 14px;
  box-shadow: var(--shadow-xs);
  cursor: pointer;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.account-card:hover,
.account-card.selected {
  border-color: color-mix(in srgb, var(--account-color) 52%, var(--line));
  box-shadow: 0 14px 34px color-mix(in srgb, var(--account-color) 10%, rgba(29, 45, 80, 0.14));
  transform: translateY(-1px);
}

.account-card.selected::after {
  position: absolute;
  inset: 13px 13px auto auto;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--account-color);
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--account-color) 14%, transparent);
  content: '';
}

.account-card-top,
.detail-head {
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 12px;
}

.account-icon {
  display: grid;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 12px;
  background: var(--account-color);
  color: #fff;
  box-shadow: 0 12px 24px color-mix(in srgb, var(--account-color) 18%, transparent);
}

.account-icon.large {
  width: 54px;
  height: 54px;
}

.account-title,
.detail-head > div,
.account-preview > div {
  min-width: 0;
}

.account-card strong,
.detail-head strong,
.account-preview strong {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-title > span,
.detail-head small,
.account-preview small {
  display: block;
  margin-top: 4px;
  color: var(--text-muted);
  font-size: 12px;
}

.account-title > span {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-right: 18px;
  font-weight: 750;
}

.account-title em {
  color: var(--text-soft);
  font-style: normal;
}

.account-card-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.account-card-stats div {
  display: grid;
  gap: 5px;
  min-width: 0;
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  background: color-mix(in srgb, var(--account-color) 4%, var(--surface));
  padding: 9px 10px;
}

.account-card-stats span,
.account-card-bottom {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.account-card-stats b {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
}

.account-card-bottom {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.account-card-bottom > span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.default-chip {
  flex: 0 0 auto;
  border-radius: 999px;
  background: color-mix(in srgb, var(--account-color) 12%, var(--surface-soft));
  color: var(--account-color);
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 850;
}

.card-actions {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  margin-top: auto;
  border-top: 1px solid var(--line-soft);
  padding-top: 10px;
}

.card-actions button {
  display: inline-flex;
  height: 30px;
  min-height: 30px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-secondary);
  padding: 0 9px;
  font-size: 12px;
  font-weight: 800;
}

.card-actions button:hover {
  border-color: var(--line-strong);
  color: var(--text);
}

.account-side {
  display: grid;
  min-height: 0;
  overflow: hidden;
  gap: 12px;
}

.detail-panel {
  display: grid;
  min-height: 0;
  overflow: hidden;
  gap: 14px;
  border-color: color-mix(in srgb, var(--account-color) 18%, var(--line));
  background: linear-gradient(180deg, color-mix(in srgb, var(--account-color) 4%, var(--surface)), var(--surface) 34%);
  padding: 14px;
}

.detail-head {
  align-items: center;
  border-bottom: 1px solid var(--line-soft);
  padding-bottom: 12px;
}

.detail-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.detail-actions button {
  display: inline-flex;
  min-width: 0;
  min-height: 36px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid color-mix(in srgb, var(--account-color) 18%, var(--line));
  border-radius: 10px;
  background: color-mix(in srgb, var(--account-color) 6%, var(--surface));
  color: var(--text-secondary);
  padding: 0 9px;
  font-size: 12px;
  font-weight: 850;
  white-space: nowrap;
}

.detail-actions button:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--account-color) 42%, var(--line));
  color: var(--text);
}

.detail-actions button:disabled {
  cursor: not-allowed;
  opacity: 0.62;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.detail-stats div {
  display: grid;
  gap: 7px;
  min-width: 0;
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  background: color-mix(in srgb, var(--account-color) 4%, var(--surface-soft));
  padding: 12px;
}

.detail-stats div:nth-child(3) {
  grid-column: 1 / -1;
}

.detail-stats span {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.detail-stats b {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 16px;
}

.recent-block {
  display: grid;
  min-height: 0;
  gap: 12px;
}

.block-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.block-title h3 {
  margin: 0;
  font-size: 15px;
}

.block-title span {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.recent-list {
  display: grid;
  gap: 8px;
  min-height: 0;
  overflow: auto;
}

.recent-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  border: 1px solid var(--line-soft);
  border-radius: var(--radius-sm);
  background: var(--surface);
  padding: 10px;
}

.recent-item > span {
  max-width: 58px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--account-color) 12%, var(--surface-soft));
  color: var(--account-color);
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-item strong,
.recent-item small {
  display: block;
}

.recent-item strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.recent-item small {
  margin-top: 3px;
  color: var(--text-muted);
  font-size: 12px;
}

.recent-item b {
  font-size: 13px;
}

.empty-copy,
.form-error {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
}

.form-error {
  color: var(--danger);
}

.account-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.28);
  padding: 24px;
}

.account-dialog {
  width: min(560px, 100%);
  max-height: min(760px, calc(100vh - 48px));
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: var(--surface);
  box-shadow: 0 28px 80px rgba(15, 23, 42, 0.22);
}

.account-dialog header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--line);
  padding: 20px 22px 18px;
}

.account-dialog h2 {
  margin: 0;
  color: var(--text);
  font-size: 21px;
}

.account-dialog header p {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.account-dialog header > button {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--text-muted);
}

.account-dialog header > button:hover {
  border-color: var(--line-strong);
  color: var(--text);
}

.account-dialog .editor-form {
  padding: 20px 22px 22px;
}

.editor-form {
  display: grid;
  gap: 16px;
}

.color-layout {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 12px;
  align-items: end;
}

.account-preview {
  display: flex;
  min-width: 0;
  min-height: 44px;
  align-items: center;
  gap: 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  padding: 10px 12px;
}

.account-preview > span {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  background: var(--account-color);
  color: #fff;
}

.editor-hint {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  border: 1px solid rgba(47, 107, 255, 0.14);
  border-radius: var(--radius-sm);
  background: var(--primary-tint);
  color: var(--text-secondary);
  padding: 11px 12px;
  font-size: 12px;
  line-height: 1.6;
}

.editor-hint svg {
  flex: 0 0 auto;
  color: var(--primary);
  margin-top: 2px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 1180px) {
  .account-workspace {
    grid-template-columns: 1fr;
  }

  .account-side {
    position: static;
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .account-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .page-actions {
    width: 100%;
  }

  .page-actions,
  .account-overview,
  .account-grid,
  .account-side,
  .detail-actions,
  .detail-stats,
  .color-layout {
    grid-template-columns: 1fr;
  }

  .page-actions {
    flex-direction: column;
  }

  .card-actions {
    flex-wrap: wrap;
  }
}
</style>
