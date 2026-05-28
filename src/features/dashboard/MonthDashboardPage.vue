<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Plus,
  RotateCcw,
  Settings,
  WalletCards,
} from 'lucide-vue-next'
import DailyTrendChart from '../../components/charts/DailyTrendChart.vue'
import BaseDrawer from '../../components/feedback/BaseDrawer.vue'
import { getCategorySummary, getTotals } from '../../services/analytics/summary'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import { monthRange, today } from '../../utils/date'
import { downloadJson } from '../../utils/download'
import { formatMoney } from '../../utils/money'

const store = useBookkeepingStore()
const ui = useUiStore()
const router = useRouter()
const period = ref<'day' | 'week' | 'month'>('month')
const periodAnchorDate = ref(today())
const activeInsight = ref<'summary' | 'budget' | 'assets' | 'records' | 'heat' | 'categories' | null>(null)
const selectedBudgetCategoryId = ref('')

const categoryBudgets: Record<string, number> = {
  餐饮: 1500,
  交通: 1000,
  购物: 1200,
  住房: 1500,
  娱乐: 600,
  教育: 800,
  医疗: 800,
  日用: 800,
}
const periodNames = {
  day: '今日',
  week: '本周',
  month: '本月',
} as const
const fallbackChartPalette = ['#2f6bff', '#22c55e', '#7c3aed', '#fb923c', '#f472b6']
const periodControlNames = {
  day: '选择日期',
  week: '选择周内日期',
  month: '选择月份',
} as const

function weekRange(date: string): { startDate: string; endDate: string } {
  const current = dayjs(date)
  const day = current.day()
  const mondayOffset = day === 0 ? -6 : 1 - day
  return {
    startDate: current.add(mondayOffset, 'day').format('YYYY-MM-DD'),
    endDate: current.add(mondayOffset + 6, 'day').format('YYYY-MM-DD'),
  }
}

function addDays(date: string, days: number): string {
  return dayjs(date).add(days, 'day').format('YYYY-MM-DD')
}

function rangeDays(range: { startDate: string; endDate: string }): number {
  return dayjs(range.endDate).diff(dayjs(range.startDate), 'day') + 1
}

function dayRange(date: string): { startDate: string; endDate: string } {
  return { startDate: date, endDate: date }
}

function transactionsInRange(startDate: string, endDate: string) {
  return store.allTransactions.filter((transaction) => transaction.date >= startDate && transaction.date <= endDate)
}

function signedPercent(current: number, previous: number): string {
  if (previous === 0) return '0%'
  const value = Math.round(((current - previous) / Math.abs(previous)) * 100)
  return `${value >= 0 ? '+' : ''}${value}%`
}

function trendText(current: number, previous: number, label: string): string {
  if (previousPeriodTransactions.value.length === 0) return `${label}暂无数据`
  const diff = current - previous
  return `较${label} ${metricTrend(diff)} ${signedPercent(current, previous)}`
}

const budgetAmount = computed(() => store.settings?.monthlyBudget ?? 4800)
const chartPalette = computed(() =>
  store.settings?.chartPalette?.length ? store.settings.chartPalette : fallbackChartPalette,
)
const periodLabel = computed(() => periodNames[period.value])
const periodControlLabel = computed(() => periodControlNames[period.value])
const periodInputType = computed(() => (period.value === 'month' ? 'month' : 'date'))
const periodInputValue = computed(() =>
  period.value === 'month' ? dayjs(periodAnchorDate.value).format('YYYY-MM') : periodAnchorDate.value,
)
const periodDateRange = computed(() => {
  if (period.value === 'day') return dayRange(periodAnchorDate.value)
  if (period.value === 'week') return weekRange(periodAnchorDate.value)
  return monthRange(dayjs(periodAnchorDate.value).format('YYYY-MM'))
})
const previousPeriodRange = computed(() => {
  if (period.value === 'day') {
    return dayRange(addDays(periodAnchorDate.value, -1))
  }
  if (period.value === 'week') {
    return {
      startDate: addDays(periodDateRange.value.startDate, -7),
      endDate: addDays(periodDateRange.value.endDate, -7),
    }
  }
  return monthRange(dayjs(periodAnchorDate.value).subtract(1, 'month').format('YYYY-MM'))
})
const compareLabel = computed(() => ({ day: '昨日', week: '上周', month: '上月' })[period.value])
const periodDateText = computed(() =>
  periodDateRange.value.startDate === periodDateRange.value.endDate
    ? periodDateRange.value.startDate
    : `${periodDateRange.value.startDate} - ${periodDateRange.value.endDate}`,
)
const periodTransactions = computed(() => transactionsInRange(periodDateRange.value.startDate, periodDateRange.value.endDate))
const previousPeriodTransactions = computed(() =>
  transactionsInRange(previousPeriodRange.value.startDate, previousPeriodRange.value.endDate),
)
const periodTotals = computed(() => getTotals(periodTransactions.value))
const periodDays = computed(() => rangeDays(periodDateRange.value))
const periodMonthDays = computed(() => dayjs(periodAnchorDate.value).daysInMonth())
const periodBudgetScale = computed(() => (period.value === 'month' ? 1 : periodDays.value / Math.max(periodMonthDays.value, 1)))
const periodBudgetAmount = computed(() => Math.max(1, budgetAmount.value * periodBudgetScale.value))
const previousPeriodTotals = computed(() =>
  getTotals(transactionsInRange(previousPeriodRange.value.startDate, previousPeriodRange.value.endDate)),
)
const periodCategorySummary = computed(() =>
  getCategorySummary(periodTransactions.value)
    .map((category, index) => ({
      ...category,
      color: chartPalette.value[index % chartPalette.value.length] ?? category.color,
      budget: (store.settings?.categoryBudgets?.[category.id] ?? categoryBudgets[category.name] ?? 800) * periodBudgetScale.value,
    })),
)
const topCategories = computed(() => periodCategorySummary.value.slice(0, 6))
const selectedBudgetCategory = computed(
  () => topCategories.value.find((category) => category.id === selectedBudgetCategoryId.value) ?? topCategories.value[0] ?? null,
)
const selectedBudgetTransactionCount = computed(() => {
  const categoryId = selectedBudgetCategory.value?.id
  if (!categoryId) return 0
  return periodTransactions.value.filter((transaction) => transaction.categoryId === categoryId).length
})
const dashboardExpenseTotal = computed(() => periodTotals.value.outflow)
const dashboardIncomeTotal = computed(() => periodTotals.value.income)
const dashboardBalance = computed(() => dashboardIncomeTotal.value - dashboardExpenseTotal.value)
const previousBalance = computed(() => previousPeriodTotals.value.income - previousPeriodTotals.value.outflow)
const budgetUsedAmount = computed(() => periodCategorySummary.value.reduce((total, category) => total + category.amount, 0))
const dashboardBudgetUsedRate = computed(() => Math.round((budgetUsedAmount.value / periodBudgetAmount.value) * 100))
const recentRecords = computed(() => periodTransactions.value.slice(0, 5))
const insightRecords = computed(() => periodTransactions.value.slice(0, 12))
const expenseTrendText = computed(() => trendText(dashboardExpenseTotal.value, previousPeriodTotals.value.outflow, compareLabel.value))
const incomeTrendText = computed(() => trendText(dashboardIncomeTotal.value, previousPeriodTotals.value.income, compareLabel.value))
const balanceTrendText = computed(() => trendText(dashboardBalance.value, previousBalance.value, compareLabel.value))
const remainingPeriodDays = computed(() => {
  const start = dayjs(periodDateRange.value.startDate)
  const end = dayjs(periodDateRange.value.endDate)
  const now = dayjs(today())
  if (now.isBefore(start) || now.isAfter(end)) return periodDays.value
  return Math.max(1, end.diff(now, 'day') + 1)
})
const dailyAvailableAmount = computed(() => Math.max(0, budgetRemaining.value) / Math.max(remainingPeriodDays.value, 1))
const overBudgetCategories = computed(() => topCategories.value.filter((category) => category.amount > category.budget))
const primaryBudgetRisk = computed(() => overBudgetCategories.value[0] ?? null)
const categoryRankRows = computed(() =>
  topCategories.value.map((category) => ({
    ...category,
    percent: Math.round((category.amount / Math.max(dashboardExpenseTotal.value, 1)) * 100),
    budgetRate: budgetPercent(category.amount, category.budget),
    overAmount: Math.max(0, category.amount - category.budget),
  })),
)
const trendData = computed(() => {
  if (period.value === 'month') {
    return Array.from({ length: 6 }, (_, index) => {
      const month = dayjs(periodAnchorDate.value).subtract(5 - index, 'month').format('YYYY-MM')
      const range = monthRange(month)
      const totals = getTotals(transactionsInRange(range.startDate, range.endDate))
      return {
        date: `${month}-01`,
        label: dayjs(`${month}-01`).format('M月'),
        income: totals.income,
        expense: totals.outflow,
      }
    })
  }

  if (period.value === 'week') {
    const range = periodDateRange.value
    return Array.from({ length: 7 }, (_, index) => {
      const date = dayjs(range.startDate).add(index, 'day').format('YYYY-MM-DD')
      const transactions = store.allTransactions.filter((transaction) => transaction.date === date)
      const totals = getTotals(transactions)
      return {
        date,
        label: dayjs(date).format('M/D'),
        income: totals.income,
        expense: totals.outflow,
      }
    })
  }

  const buckets = [
    { label: '00:00', start: 0, end: 4 },
    { label: '04:00', start: 4, end: 8 },
    { label: '08:00', start: 8, end: 12 },
    { label: '12:00', start: 12, end: 16 },
    { label: '16:00', start: 16, end: 20 },
    { label: '20:00', start: 20, end: 24 },
  ]
  return buckets.map((bucket) => {
    const transactions = store.allTransactions.filter((transaction) => {
      if (transaction.date !== periodAnchorDate.value) return false
      const hour = Number((transaction.time || '00:00').slice(0, 2))
      return hour >= bucket.start && hour < bucket.end
    })
    const totals = getTotals(transactions)
    return {
      date: periodAnchorDate.value,
      label: bucket.label,
      income: totals.income,
      expense: totals.outflow,
    }
  })
})
const trendTitle = computed(() => {
  if (period.value === 'month') return '近 6 个月收支趋势'
  if (period.value === 'week') return '本周每日收支趋势'
  return '今日分时收支趋势'
})
const trendSubtitle = computed(() =>
  period.value === 'month' ? `截至 ${dayjs(periodAnchorDate.value).format('YYYY年M月')}` : periodDateText.value,
)
const trendActiveBucketCount = computed(() => trendData.value.filter((item) => item.income > 0 || item.expense > 0).length)
const trendHasLimitedHistory = computed(() => period.value === 'month' && trendActiveBucketCount.value > 0 && trendActiveBucketCount.value < 3)
const assetRows = computed(() =>
  store.activeAccounts
    .map((account) => {
      return { id: account.id, name: account.name, amount: account.balance, color: account.color }
    })
    .filter((row) => row.amount !== 0)
    .sort((first, second) => second.amount - first.amount),
)
const totalAssets = computed(() => assetRows.value.reduce((total, row) => total + row.amount, 0))
const assetCompareText = '较上月 +¥3,245.60 +12.7%'
const periodAverageExpense = computed(() => dashboardExpenseTotal.value / Math.max(periodDays.value, 1))
const activeExpenseDays = computed(
  () =>
    new Set(
      periodTransactions.value
        .filter((transaction) => transaction.type === 'expense' || transaction.type === 'repayment')
        .map((transaction) => transaction.date),
    ).size,
)
const largestOutflowTransaction = computed(
  () =>
    [...periodTransactions.value]
      .filter((transaction) => transaction.type === 'expense' || transaction.type === 'repayment')
      .sort((first, second) => second.amount - first.amount)[0] ?? null,
)
const topCategoryInsight = computed(() => topCategories.value[0] ?? null)
const budgetRemaining = computed(() => periodBudgetAmount.value - budgetUsedAmount.value)
const budgetRemainingText = computed(() =>
  budgetRemaining.value >= 0 ? formatMoney(budgetRemaining.value) : `超 ${formatMoney(Math.abs(budgetRemaining.value))}`,
)
const heatMonth = computed(() => dayjs(periodAnchorDate.value).format('YYYY-MM'))
const heatMonthTitle = computed(() => `${dayjs(`${heatMonth.value}-01`).format('M月')}支出热力图`)
const heatDailyExpense = computed(() =>
  transactionsInRange(monthRange(heatMonth.value).startDate, monthRange(heatMonth.value).endDate)
    .filter((transaction) => transaction.type === 'expense' || transaction.type === 'repayment')
    .reduce<Record<string, number>>((result, transaction) => {
      result[transaction.date] = (result[transaction.date] ?? 0) + transaction.amount
      return result
    }, {}),
)
const heatMaxExpense = computed(() => Math.max(...Object.values(heatDailyExpense.value), 0))
const heatDays = computed(() => {
  const monthStart = dayjs(`${heatMonth.value}-01`)
  const daysInMonth = monthStart.daysInMonth()
  const leadingDays = monthStart.day() === 0 ? 6 : monthStart.day() - 1
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7
  const previousMonthDays = monthStart.subtract(1, 'month').daysInMonth()

  return Array.from({ length: totalCells }, (_, index) => {
    const day = index - leadingDays + 1
    if (day < 1) return { day: String(previousMonthDays + day), date: '', level: 0, outside: true }
    if (day > daysInMonth) return { day: String(day - daysInMonth), date: '', level: 0, outside: true }
    const date = `${heatMonth.value}-${String(day).padStart(2, '0')}`
    const total = heatDailyExpense.value[date] ?? 0
    const level = total === 0 ? 0 : Math.max(1, Math.ceil((total / Math.max(heatMaxExpense.value, 1)) * 5))
    return { day: String(day), date, level, outside: false }
  })
})
const insightTitle = computed(() => {
  if (activeInsight.value === 'summary') return `${periodLabel.value}收支总览`
  if (activeInsight.value === 'budget') return '预算进度详情'
  if (activeInsight.value === 'assets') return '账户余额详情'
  if (activeInsight.value === 'records') return '最近记录详情'
  if (activeInsight.value === 'heat') return '支出热力图详情'
  if (activeInsight.value === 'categories') return '分类占比详情'
  return ''
})
const heatRankDays = computed(() => heatDailyExpense.value)
const heatRank = computed(() =>
  Object.entries(heatRankDays.value)
    .map(([date, amount]) => ({ date, amount }))
    .sort((first, second) => second.amount - first.amount)
    .slice(0, 6),
)
const summaryRows = computed(() => [
  {
    label: `${periodLabel.value}支出`,
    amount: dashboardExpenseTotal.value,
    compare: expenseTrendText.value,
    tone: 'expense',
  },
  {
    label: `${periodLabel.value}收入`,
    amount: dashboardIncomeTotal.value,
    compare: incomeTrendText.value,
    tone: 'income',
  },
  {
    label: `${periodLabel.value}结余`,
    amount: dashboardBalance.value,
    compare: balanceTrendText.value,
    tone: dashboardBalance.value >= 0 ? 'income' : 'expense',
  },
  {
    label: '预算使用率',
    amount: dashboardBudgetUsedRate.value,
    compare: `${formatMoney(budgetUsedAmount.value)} / ${formatMoney(periodBudgetAmount.value)}`,
    tone: 'budget',
  },
])

function metricTrend(value: number): string {
  return value >= 0 ? `+${formatMoney(value)}` : formatMoney(value)
}

function signedAmount(type: string, amount: number): string {
  return `${type === 'income' ? '+' : '-'}${formatMoney(amount)}`
}

function budgetPercent(amount: number, budget: number): number {
  return Math.min(100, Math.round((amount / budget) * 100))
}

async function goTo(name: 'home' | 'transactions' | 'categories' | 'accounts' | 'settings'): Promise<void> {
  activeInsight.value = null
  await router.push({ name })
}

async function goToTransactions(filters: Partial<Parameters<typeof store.applyFilters>[0]> = {}): Promise<void> {
  activeInsight.value = null
  await store.applyFilters({
    keyword: '',
    type: 'all',
    categoryId: '',
    accountId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: periodDateRange.value.startDate,
    endDate: periodDateRange.value.endDate,
    ...filters,
  })
  await router.push({ name: 'transactions' })
}

async function goToCategoryTransactions(categoryId: string): Promise<void> {
  await goToTransactions({ type: 'expense', categoryId })
}

async function goToAccountTransactions(accountId: string): Promise<void> {
  await goToTransactions({ accountId })
}

async function goToRecord(record: { date: string; item: string }): Promise<void> {
  await goToTransactions({ startDate: record.date, endDate: record.date, keyword: record.item })
}

async function goToHeatDay(date: string): Promise<void> {
  if (!date) return
  await goToTransactions({ startDate: date, endDate: date })
}

function changePeriod(nextPeriod: 'day' | 'week' | 'month'): void {
  period.value = nextPeriod
}

function shiftPeriod(direction: -1 | 1): void {
  const unit = period.value === 'month' ? 'month' : period.value === 'week' ? 'week' : 'day'
  periodAnchorDate.value = dayjs(periodAnchorDate.value).add(direction, unit).format('YYYY-MM-DD')
}

function resetPeriod(): void {
  periodAnchorDate.value = today()
}

function changePeriodInput(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement) || !target.value) return
  periodAnchorDate.value = period.value === 'month' ? `${target.value}-01` : target.value
}

function openInsight(nextInsight: NonNullable<typeof activeInsight.value>): void {
  activeInsight.value = nextInsight
}

function openBudgetInsight(categoryId = ''): void {
  selectedBudgetCategoryId.value = categoryId
  activeInsight.value = 'budget'
}

async function goToSelectedBudgetTransactions(): Promise<void> {
  await goToTransactions({
    type: 'expense',
    categoryId: selectedBudgetCategory.value?.id ?? '',
  })
}

function exportReport(): void {
  const reportDate = period.value === 'month' ? dayjs(periodAnchorDate.value).format('YYYY-MM') : periodDateText.value
  downloadJson(`财务看板-${reportDate}.json`, {
    period: period.value,
    range: periodDateRange.value,
    periodLabel: periodLabel.value,
    totals: periodTotals.value,
    categories: topCategories.value,
    trend: trendData.value,
    records: insightRecords.value,
  })
  ui.showToast('看板报表已导出', 'success')
}
</script>

<template>
  <div class="dashboard-page">
    <section class="dashboard-overview">
      <header class="dashboard-hero">
        <div>
          <h1>财务看板 <span>✦</span></h1>
          <p>全面掌握财务状况，智能分析助力决策</p>
        </div>
        <div class="hero-actions">
          <button class="primary-action" type="button" @click="goTo('home')"><Plus :size="18" aria-hidden="true" />快速记账</button>
          <button type="button" @click="goTo('settings')"><Settings :size="18" aria-hidden="true" />设置预算</button>
          <button type="button" @click="exportReport"><Download :size="18" aria-hidden="true" />导出报表</button>
        </div>
      </header>

      <div class="metric-grid">
        <article class="metric-card spendable" :class="{ danger: budgetRemaining < 0 }">
          <div class="metric-head">
            <span><WalletCards :size="19" aria-hidden="true" />{{ periodLabel }}剩余可花</span>
            <button type="button" aria-label="查看预算详情" @click="openBudgetInsight()">
              <Eye :size="17" aria-hidden="true" />
            </button>
          </div>
          <strong>{{ budgetRemainingText }}</strong>
          <small>{{ formatMoney(budgetUsedAmount) }} / {{ formatMoney(periodBudgetAmount) }}</small>
        </article>
        <article class="metric-card today">
          <div class="metric-head">
            <span><CalendarDays :size="19" aria-hidden="true" />今日建议可花</span>
            <button type="button" aria-label="查看收支总览" @click="openInsight('summary')">
              <Eye :size="17" aria-hidden="true" />
            </button>
          </div>
          <strong>{{ formatMoney(dailyAvailableAmount) }}</strong>
          <small>按剩余 {{ remainingPeriodDays }} 天估算</small>
        </article>
        <article class="metric-card expense">
          <div class="metric-head">
            <span><ArrowDownToLine :size="19" aria-hidden="true" />{{ periodLabel }}已花</span>
            <button type="button" aria-label="查看收支总览" @click="openInsight('summary')">
              <Eye :size="17" aria-hidden="true" />
            </button>
          </div>
          <strong>{{ formatMoney(dashboardExpenseTotal) }}</strong>
          <small :class="{ bad: previousPeriodTotals.outflow > 0 && dashboardExpenseTotal > previousPeriodTotals.outflow }">{{ expenseTrendText }}</small>
        </article>
        <article class="metric-card risk" :class="{ danger: overBudgetCategories.length > 0 }">
          <div class="metric-head">
            <span><ArrowUpFromLine :size="19" aria-hidden="true" />预算风险</span>
            <button type="button" aria-label="查看预算详情" @click="openBudgetInsight()">
              <Eye :size="17" aria-hidden="true" />
            </button>
          </div>
          <strong>{{ overBudgetCategories.length ? `${overBudgetCategories.length} 项超支` : '预算健康' }}</strong>
          <small>{{ primaryBudgetRisk ? `${primaryBudgetRisk.name} 超 ${formatMoney(primaryBudgetRisk.amount - primaryBudgetRisk.budget)}` : `已用 ${dashboardBudgetUsedRate}%` }}</small>
          <div class="budget-meter"><i :style="{ width: `${Math.min(100, dashboardBudgetUsedRate)}%` }" /></div>
        </article>
      </div>
    </section>

    <section class="dashboard-grid top">
      <article class="dash-card trend-card">
        <div class="card-head">
          <h2>{{ trendTitle }}</h2>
          <div class="period-controls">
            <div class="period-tabs" role="tablist" aria-label="看板周期">
              <button :class="{ active: period === 'day' }" type="button" @click="changePeriod('day')">日</button>
              <button :class="{ active: period === 'week' }" type="button" @click="changePeriod('week')">周</button>
              <button :class="{ active: period === 'month' }" type="button" @click="changePeriod('month')">月</button>
            </div>
            <div class="period-nav">
              <button type="button" aria-label="上一个周期" @click="shiftPeriod(-1)"><ChevronLeft :size="16" aria-hidden="true" /></button>
              <label>
                <span>{{ periodControlLabel }}</span>
                <input :type="periodInputType" :value="periodInputValue" @change="changePeriodInput" />
              </label>
              <button type="button" aria-label="下一个周期" @click="shiftPeriod(1)"><ChevronRight :size="16" aria-hidden="true" /></button>
              <button type="button" aria-label="回到当前周期" @click="resetPeriod"><RotateCcw :size="16" aria-hidden="true" /></button>
            </div>
          </div>
        </div>
        <p class="period-range">{{ trendSubtitle }}</p>
        <p v-if="trendHasLimitedHistory" class="trend-hint">历史数据较少，先按已记录月份展示趋势。</p>
        <DailyTrendChart :data="trendData" :palette="chartPalette" />
      </article>

      <article class="dash-card category-card">
        <div class="card-head">
          <h2>支出分类排行</h2>
          <button type="button" aria-label="查看支出分类详情" @click="openInsight('categories')">查看详情 ›</button>
        </div>
        <div class="category-layout rank-only">
          <div class="category-rank">
            <button v-for="category in categoryRankRows" :key="category.name" :class="{ over: category.overAmount > 0 }" type="button" @click="goToCategoryTransactions(category.id)">
              <span :style="{ background: category.color }" />
              <div>
                <b>{{ category.name }}</b>
                <i><em :style="{ width: `${category.percent}%`, background: category.overAmount > 0 ? 'var(--danger)' : category.color }" /></i>
              </div>
              <small>{{ category.percent }}%</small>
              <em>{{ formatMoney(category.amount) }}</em>
              <strong v-if="category.overAmount > 0">超 {{ formatMoney(category.overAmount) }}</strong>
            </button>
            <p v-if="!topCategories.length" class="empty-hint">当前周期暂无分类支出</p>
          </div>
        </div>
      </article>

      <article class="dash-card budget-card">
        <div class="card-head">
          <h2>预算进度（{{ periodLabel }}）</h2>
          <button type="button" aria-label="查看预算进度详情" @click="openBudgetInsight()">查看全部预算 ›</button>
        </div>
        <div class="budget-list">
          <button v-for="category in categoryRankRows" :key="category.name" class="budget-row" :class="{ over: category.overAmount > 0 }" type="button" @click="openBudgetInsight(category.id)">
            <span :style="{ background: category.color }">{{ category.name.slice(0, 1) }}</span>
            <div>
              <b>{{ category.name }} <em v-if="category.overAmount > 0">已超支 {{ formatMoney(category.overAmount) }}</em></b>
              <i><em :style="{ width: `${Math.min(100, category.budgetRate)}%`, background: category.overAmount > 0 ? 'var(--danger)' : category.color }" /></i>
            </div>
            <small>{{ formatMoney(category.amount) }} / {{ formatMoney(category.budget) }} · {{ category.budgetRate }}%</small>
          </button>
          <p v-if="!topCategories.length" class="empty-hint">当前周期暂无预算占用</p>
        </div>
      </article>
    </section>

    <section class="dashboard-grid bottom">
      <article class="dash-card assets-card">
        <div class="card-head">
          <h2>账户余额总览</h2>
          <button type="button" aria-label="查看账户余额详情" @click="openInsight('assets')">查看账户详情 ›</button>
        </div>
        <div class="asset-content">
          <div class="asset-total">
            <span>余额合计</span>
            <strong>{{ formatMoney(totalAssets) }}</strong>
            <small>{{ assetCompareText }}</small>
          </div>
          <div class="asset-list">
            <button v-for="row in assetRows" :key="row.name" type="button" @click="goToAccountTransactions(row.id)">
              <span :style="{ background: row.color }" />
              <b>{{ row.name }}</b>
              <em>{{ formatMoney(row.amount) }}</em>
            </button>
            <div class="asset-sum"><b>余额合计</b><em>{{ formatMoney(totalAssets) }}</em></div>
          </div>
        </div>
      </article>

      <article class="dash-card recent-card">
        <div class="card-head">
          <h2>最近记录</h2>
          <button type="button" aria-label="查看全部记录" @click="openInsight('records')">查看全部记录 ›</button>
        </div>
        <div class="recent-list">
          <button v-for="record in recentRecords" :key="record.id" type="button" @click="goToRecord(record)">
            <span>{{ record.categoryName.slice(0, 1) }}</span>
            <div><b>{{ record.item }}</b><small>{{ record.categoryName }}</small></div>
            <em :class="{ income: record.type === 'income' }">{{ signedAmount(record.type, record.amount) }}</em>
          </button>
          <p v-if="!recentRecords.length" class="empty-hint">当前周期暂无账单记录</p>
        </div>
      </article>

      <article class="dash-card heat-card">
        <div class="card-head">
          <h2>{{ heatMonthTitle }}</h2>
          <button type="button" aria-label="查看日历统计" @click="openInsight('heat')">查看日历统计 ›</button>
        </div>
        <div class="weekday-row"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
        <div class="heat-grid">
          <button
            v-for="(day, index) in heatDays"
            :key="`${day.day}-${index}`"
            :class="[`level-${day.level}`, { outside: day.outside, today: day.date === today() }]"
            type="button"
            :disabled="!day.date"
            :aria-label="day.date ? `查看 ${day.date} 明细` : '非本月日期'"
            @click="goToHeatDay(day.date)"
          >
            {{ day.day }}
          </button>
        </div>
        <div class="heat-legend"><span>支出较少</span><i v-for="level in 5" :key="level" :class="`level-${level}`" /><span>支出较多</span></div>
      </article>
    </section>

    <section class="week-strip">
      <h2>{{ periodLabel }}洞察 <span>（{{ periodDateText }}）</span></h2>
      <div>
        <article>
          <span>日均支出</span>
          <strong>{{ formatMoney(periodAverageExpense) }}</strong>
          <small>{{ activeExpenseDays }} 天有支出</small>
        </article>
        <article>
          <span>最大单笔</span>
          <strong>{{ largestOutflowTransaction ? formatMoney(largestOutflowTransaction.amount) : '-' }}</strong>
          <small>{{ largestOutflowTransaction ? largestOutflowTransaction.item : '本期暂无支出' }}</small>
        </article>
        <article>
          <span>高频分类</span>
          <strong>{{ topCategoryInsight?.name ?? '-' }}</strong>
          <small>{{ topCategoryInsight ? `${formatMoney(topCategoryInsight.amount)} · ${Math.round((topCategoryInsight.amount / Math.max(dashboardExpenseTotal, 1)) * 100)}%` : '暂无分类数据' }}</small>
        </article>
        <article :class="{ over: budgetRemaining < 0 }">
          <span>预算剩余</span>
          <strong>{{ budgetRemainingText }}</strong>
          <small>{{ periodTransactions.length }} 笔交易，{{ compareLabel }} {{ previousPeriodTransactions.length }} 笔</small>
        </article>
      </div>
    </section>

    <BaseDrawer :open="Boolean(activeInsight)" :title="insightTitle" @close="activeInsight = null">
      <section v-if="activeInsight === 'budget'" class="insight-panel">
        <p>{{ periodLabel }}预算按当前看板范围计算，可先在弹层里查看各分类占用，再按需进入账单核对。</p>
        <article v-if="selectedBudgetCategory" class="budget-focus">
          <span :style="{ background: selectedBudgetCategory.color }">{{ selectedBudgetCategory.name.slice(0, 1) }}</span>
          <div>
            <strong>{{ selectedBudgetCategory.name }}</strong>
            <small>
              已用 {{ budgetPercent(selectedBudgetCategory.amount, selectedBudgetCategory.budget) }}%，
              剩余 {{ formatMoney(Math.max(0, selectedBudgetCategory.budget - selectedBudgetCategory.amount)) }}，
              {{ selectedBudgetTransactionCount }} 笔
            </small>
            <i><em :style="{ width: `${budgetPercent(selectedBudgetCategory.amount, selectedBudgetCategory.budget)}%`, background: selectedBudgetCategory.color }" /></i>
          </div>
          <b>{{ formatMoney(selectedBudgetCategory.amount) }} / {{ formatMoney(selectedBudgetCategory.budget) }}</b>
        </article>
        <button
          v-for="category in topCategories"
          :key="category.name"
          class="insight-row interactive"
          :class="{ selected: selectedBudgetCategory?.id === category.id }"
          type="button"
          @click="selectedBudgetCategoryId = category.id"
        >
          <span :style="{ background: category.color }">{{ category.name.slice(0, 1) }}</span>
          <div>
            <strong>{{ category.name }}</strong>
            <i><em :style="{ width: `${budgetPercent(category.amount, category.budget)}%`, background: category.color }" /></i>
          </div>
          <b>{{ formatMoney(category.amount) }} / {{ formatMoney(category.budget) }}</b>
        </button>
        <div class="drawer-actions">
          <button class="drawer-action secondary" type="button" @click="goToSelectedBudgetTransactions">查看预算账单</button>
          <button class="drawer-action" type="button" @click="goTo('settings')">调整预算设置</button>
        </div>
      </section>

      <section v-else-if="activeInsight === 'assets'" class="insight-panel">
        <p>账户余额用于看板资产概览，点击账户行可以继续核对该账户账单。</p>
        <button
          v-for="row in assetRows"
          :key="row.name"
          class="insight-row compact interactive"
          type="button"
          @click="goToAccountTransactions(row.id)"
        >
          <span :style="{ background: row.color }" />
          <strong>{{ row.name }}</strong>
          <b>{{ formatMoney(row.amount) }}</b>
        </button>
        <div class="drawer-total"><span>资产总计</span><strong>{{ formatMoney(totalAssets) }}</strong></div>
        <button class="drawer-action" type="button" @click="goTo('accounts')">进入账户管理</button>
      </section>

      <section v-else-if="activeInsight === 'summary'" class="insight-panel">
        <p>这里汇总当前看板周期内的收支、结余和预算占用，右上角的“更多”入口默认先打开详情，不直接跳页。</p>
        <div v-for="row in summaryRows" :key="row.label" class="insight-row compact">
          <span :class="row.tone">{{ row.label.slice(0, 1) }}</span>
          <strong>{{ row.label }}</strong>
          <b v-if="row.label === '预算使用率'">{{ row.amount }}%</b>
          <b v-else>{{ formatMoney(row.amount) }}</b>
          <small>{{ row.compare }}</small>
        </div>
        <button class="drawer-action" type="button" @click="goToTransactions()">查看当前周期明细</button>
      </section>

      <section v-else-if="activeInsight === 'records'" class="insight-panel">
        <p>最近记录按发生时间倒序展示，可进入明细页继续筛选、编辑和删除。</p>
        <button v-for="record in insightRecords" :key="record.id" class="record-detail-row interactive" type="button" @click="goToRecord(record)">
          <span>{{ record.categoryName.slice(0, 1) }}</span>
          <div>
            <strong>{{ record.item }}</strong>
            <small>{{ record.date }} {{ record.time }} · {{ record.accountName }}</small>
          </div>
          <b :class="{ income: record.type === 'income' }">{{ signedAmount(record.type, record.amount) }}</b>
        </button>
        <button class="drawer-action" type="button" @click="goToTransactions()">查看全部明细</button>
      </section>

      <section v-else-if="activeInsight === 'heat'" class="insight-panel">
        <p>热力图展示本月每天支出强度，下面列出支出最高的日期。</p>
        <button v-for="day in heatRank" :key="day.date" class="insight-row compact interactive" type="button" @click="goToHeatDay(day.date)">
          <span>{{ dayjs(day.date).format('D') }}</span>
          <strong>{{ day.date }}</strong>
          <b>{{ formatMoney(day.amount) }}</b>
        </button>
        <button class="drawer-action" type="button" @click="goToTransactions({ startDate: monthRange(heatMonth).startDate, endDate: monthRange(heatMonth).endDate })">按日期查看明细</button>
      </section>

      <section v-else-if="activeInsight === 'categories'" class="insight-panel">
        <p>{{ periodLabel }}分类占比来自当前看板范围内的支出账单。</p>
        <button
          v-for="category in topCategories"
          :key="category.name"
          class="insight-row interactive"
          type="button"
          @click="goToCategoryTransactions(category.id)"
        >
          <span :style="{ background: category.color }">{{ category.name.slice(0, 1) }}</span>
          <div>
            <strong>{{ category.name }}</strong>
            <i><em :style="{ width: `${Math.round((category.amount / Math.max(dashboardExpenseTotal, 1)) * 100)}%`, background: category.color }" /></i>
          </div>
          <b>{{ Math.round((category.amount / Math.max(dashboardExpenseTotal, 1)) * 100) }}% · {{ formatMoney(category.amount) }}</b>
        </button>
        <button class="drawer-action" type="button" @click="goToTransactions({ type: 'expense' })">查看分类账单</button>
      </section>
    </BaseDrawer>
  </div>
</template>

<style scoped>
.dashboard-page {
  display: grid;
  height: 100%;
  grid-template-rows: minmax(174px, 0.78fr) minmax(220px, 1.04fr) minmax(230px, 0.98fr) minmax(66px, 0.24fr);
  gap: 9px;
  min-height: 0;
  overflow: hidden;
}

.dashboard-overview {
  display: grid;
  grid-template-rows: 42px minmax(96px, 1fr);
  min-height: 0;
  overflow: hidden;
  gap: 8px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
  padding: clamp(9px, 1.2vh, 12px);
  box-shadow: var(--shadow-sm);
}

.dashboard-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 0;
}

.dashboard-hero > div:first-child {
  min-width: 0;
}

.dashboard-hero h1 {
  overflow: hidden;
  margin: 0;
  color: var(--text);
  font-size: clamp(20px, 1.7vw, 24px);
  line-height: 1.05;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dashboard-hero h1 span {
  color: var(--primary);
}

.dashboard-hero p {
  overflow: hidden;
  margin: 2px 0 0;
  color: var(--text-muted);
  font-size: clamp(11px, 0.95vw, 13px);
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  justify-content: flex-end;
}

.hero-actions button {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--text);
  padding: 0 11px;
  font-size: clamp(11px, 0.92vw, 13px);
  font-weight: 850;
  box-shadow: var(--shadow-sm);
}

.hero-actions .primary-action {
  border-color: transparent;
  background: linear-gradient(135deg, var(--primary), #5a83ff);
  color: #fff;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  min-height: 0;
}

.metric-card,
.dash-card,
.week-strip {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.metric-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 22px 32px 18px auto;
  gap: 5px;
  min-height: 0;
  align-content: start;
  padding: 10px 42px 10px 13px;
  box-shadow: none;
}

.metric-card.spendable {
  background: linear-gradient(180deg, var(--surface) 0%, color-mix(in srgb, var(--primary) 7%, var(--surface)) 100%);
}

.metric-card.today {
  background: linear-gradient(180deg, var(--surface) 0%, color-mix(in srgb, var(--success) 8%, var(--surface)) 100%);
}

.metric-card.expense,
.metric-card.risk {
  background: linear-gradient(180deg, var(--surface) 0%, color-mix(in srgb, var(--warning) 9%, var(--surface)) 100%);
}

.metric-card.danger {
  border-color: rgba(220, 38, 38, 0.24);
  background: linear-gradient(180deg, var(--surface) 0%, color-mix(in srgb, var(--danger) 9%, var(--surface)) 100%);
}

.metric-head {
  display: flex;
  align-items: center;
  gap: 10px;
  grid-column: 1 / -1;
  min-width: 0;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.metric-head span {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
  overflow: hidden;
  color: var(--text);
  font-size: 12px;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-head button {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface-soft);
  color: var(--text-soft);
}

.metric-head button:hover {
  border-color: var(--primary-soft);
  background: var(--primary-soft);
  color: var(--primary);
}

.metric-head button svg {
  color: var(--text-soft);
}

.metric-card strong {
  min-width: 0;
  overflow: hidden;
  grid-column: 1 / -1;
  align-self: end;
  margin-top: 0;
  font-size: clamp(24px, 1.9vw, 30px);
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-card.spendable strong {
  color: var(--primary);
}

.metric-card.today strong {
  color: var(--success);
}

.metric-card.expense strong {
  color: #f97316;
}

.metric-card.risk strong {
  color: var(--success);
}

.metric-card.danger strong,
.metric-card.risk.danger strong {
  color: var(--danger);
}

.metric-card small,
.metric-card em {
  min-width: 0;
  overflow: hidden;
  grid-column: 1 / -1;
  align-self: center;
  color: var(--success);
  font-size: 12px;
  line-height: 1.25;
  font-style: normal;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-card small {
  color: var(--text-muted);
}

.metric-card small.bad,
.metric-card.danger small {
  color: var(--danger);
}

.budget-meter {
  grid-column: 1 / -1;
}

.budget-meter {
  overflow: hidden;
  height: 6px;
  border-radius: 999px;
  background: var(--line-soft);
}

.budget-meter i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #ff7a1a;
}

.metric-card.danger .budget-meter i {
  background: var(--danger);
}

.dashboard-grid {
  display: grid;
  min-height: 0;
  gap: 8px;
}

.dashboard-grid.top {
  grid-template-columns: minmax(0, 1.35fr) minmax(330px, 0.95fr) minmax(285px, 0.74fr);
}

.dashboard-grid.bottom {
  align-items: stretch;
  grid-template-columns: minmax(0, 1.05fr) minmax(310px, 0.78fr) minmax(320px, 0.82fr);
}

.dash-card {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  padding: clamp(8px, 1vh, 11px);
}

.trend-card {
  grid-template-rows: auto auto auto minmax(0, 1fr);
}

.heat-card {
  grid-template-rows: auto auto minmax(0, 1fr) auto;
}

.category-card,
.budget-card,
.assets-card,
.recent-card {
  align-content: stretch;
}

.card-head h2 {
  margin: 0;
  color: var(--text);
  font-size: 15px;
}

.period-range {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 760;
}

.card-head button,
.period-tabs button,
.period-nav button {
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 850;
}

.period-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.period-tabs {
  display: flex;
  gap: 6px;
}

.period-tabs button.active {
  border-color: var(--primary);
  background: var(--primary);
  color: #fff;
}

.period-nav {
  display: flex;
  align-items: center;
  gap: 6px;
}

.period-nav button {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  padding: 0;
}

.period-nav label {
  position: relative;
  display: block;
}

.period-nav label span {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.period-nav input {
  width: 120px;
  height: 30px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface-soft);
  color: var(--text);
  padding: 0 10px;
  font-weight: 850;
  outline: none;
}

.period-nav input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(47, 107, 255, 0.12);
}

.trend-card :deep(.chart) {
  min-height: 0;
  height: 100%;
}

.trend-hint {
  margin: 0;
  border-radius: 10px;
  background: var(--surface-soft);
  color: var(--text-muted);
  padding: 6px 9px;
  font-size: 12px;
  font-weight: 760;
}

.category-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(156px, 0.42fr);
  gap: 8px;
  align-items: stretch;
  min-height: 0;
  overflow: hidden;
}

.category-layout > div:first-child {
  min-height: 0;
}

.category-layout.rank-only {
  grid-template-columns: 1fr;
}

.category-card :deep(.chart) {
  min-height: 0;
  height: 100%;
}

.category-rank,
.budget-list,
.recent-list,
.asset-list {
  display: grid;
  gap: 8px;
  grid-auto-rows: minmax(0, 1fr);
  align-content: stretch;
  min-height: 0;
  overflow: hidden;
}

.category-rank > button,
.asset-list > button,
.recent-list > button {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 6px;
  align-items: center;
  box-sizing: border-box;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  font-size: 12px;
  font-family: inherit;
  min-height: 0;
  padding: 5px 7px;
  text-align: left;
  transition: background 0.18s ease, transform 0.18s ease;
}

.category-rank > button {
  grid-template-columns: 12px minmax(0, 1fr) 36px auto auto;
  font-size: 12px;
}

.budget-list .budget-row:nth-of-type(n + 6) {
  display: none;
}

.category-rank > button:hover,
.asset-list > button:hover,
.recent-list > button:hover,
.budget-row:hover {
  background: var(--surface-soft);
  transform: translateY(-1px);
}

.budget-row.over,
.budget-row.over:hover {
  background: var(--danger-soft);
}

.category-rank span,
.asset-list span,
.recent-list span {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 8px;
  color: #fff;
  font-weight: 900;
}

.category-rank span {
  width: 12px;
  height: 12px;
  border-radius: 999px;
}

.category-rank b,
.recent-list b,
.asset-list b {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-rank > button div {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.category-rank i {
  display: block;
  overflow: hidden;
  height: 6px;
  border-radius: 999px;
  background: var(--line-soft);
}

.category-rank i em {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.category-rank small,
.category-rank em,
.asset-list em,
.recent-list small {
  color: var(--text-muted);
  font-style: normal;
  font-weight: 750;
}

.category-rank > button > strong {
  color: var(--danger);
  font-size: 11px;
  white-space: nowrap;
}

.category-rank > button.over {
  background: var(--danger-soft);
}

.budget-row {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  min-height: 0;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  font-family: inherit;
  padding: 5px 7px;
  text-align: left;
  transition: background 0.18s ease, transform 0.18s ease;
}

.budget-row > span {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  font-weight: 900;
}

.budget-row b {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.budget-row b em {
  color: var(--danger);
  font-size: 11px;
  font-style: normal;
  font-weight: 850;
  white-space: nowrap;
}

.budget-row i {
  display: block;
  overflow: hidden;
  height: 6px;
  border-radius: 999px;
  background: var(--line-soft);
}

.budget-row i em {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.budget-row small {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.asset-content {
  display: grid;
  grid-template-columns: 130px minmax(0, 1fr);
  gap: 12px;
  margin-top: 0;
  min-height: 0;
  overflow: hidden;
}

.asset-total {
  display: grid;
  align-content: center;
  border-radius: 14px;
  background: var(--surface-soft);
  padding: 12px;
}

.asset-total span,
.asset-total small {
  color: var(--text-muted);
  font-weight: 750;
}

.asset-total strong {
  margin: 6px 0;
  font-size: 19px;
}

.asset-sum {
  border-top: 1px solid var(--line-soft);
  padding-top: 12px;
}

.recent-list {
  margin-top: 0;
}

.recent-list > button {
  grid-template-columns: 34px minmax(0, 1fr) auto;
}

.recent-list > button > div {
  min-width: 0;
}

.recent-list b,
.recent-list small {
  display: block;
}

.recent-list span {
  background: var(--primary-tint);
  color: var(--primary);
}

.recent-list em {
  color: var(--danger);
  font-style: normal;
  font-weight: 900;
}

.recent-list em.income {
  color: var(--success);
}

.weekday-row,
.heat-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
  justify-content: stretch;
}

.weekday-row {
  margin-top: 8px;
  color: var(--text-muted);
  font-size: 11px;
  text-align: center;
}

.heat-grid {
  margin-top: 6px;
  min-height: 0;
  grid-template-rows: repeat(5, minmax(0, 1fr));
  align-content: stretch;
}

.heat-grid button {
  display: grid;
  width: 100%;
  height: 100%;
  min-height: 0;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: var(--surface-soft);
  color: var(--text-muted);
  cursor: pointer;
  font-size: 10px;
  font-weight: 800;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.heat-grid button:not(:disabled):hover {
  box-shadow: 0 10px 18px rgba(47, 107, 255, 0.18);
  transform: translateY(-1px);
}

.heat-grid button:disabled {
  cursor: default;
}

.heat-grid .outside {
  color: var(--text-soft);
}

.heat-grid .today {
  background: var(--primary);
  color: #fff;
}

.level-1 {
  background: color-mix(in srgb, var(--primary) 18%, var(--surface)) !important;
}

.level-2 {
  background: color-mix(in srgb, var(--primary) 28%, var(--surface)) !important;
}

.level-3 {
  background: color-mix(in srgb, var(--primary) 42%, var(--surface)) !important;
}

.level-4 {
  background: color-mix(in srgb, var(--primary) 68%, var(--surface)) !important;
  color: #fff !important;
}

.level-5 {
  background: #2f6bff !important;
  color: #fff !important;
}

.heat-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  margin-top: 7px;
  color: var(--text-muted);
  font-size: 11px;
}

.empty-hint {
  margin: 10px 0 0;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.heat-legend i {
  width: 16px;
  height: 6px;
  border-radius: 999px;
}

.week-strip {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  overflow: hidden;
  padding: 6px 10px;
}

@media (min-height: 860px) {
  .dashboard-page {
    grid-template-rows: minmax(184px, 0.72fr) minmax(260px, 1.16fr) minmax(260px, 1.08fr) minmax(74px, 0.26fr);
  }

  .dashboard-overview,
  .dashboard-grid,
  .week-strip {
    gap: 12px;
  }

  .dash-card,
  .dashboard-overview {
    padding: 14px;
  }

  .week-strip {
    padding: 10px 12px;
  }

  .heat-grid button {
    width: 100%;
    height: 100%;
  }
}

:global(html[data-app-mode='desktop']) .dashboard-page {
  grid-template-rows: minmax(194px, 0.7fr) minmax(300px, 1.2fr) minmax(292px, 1.08fr) minmax(78px, 0.24fr);
  gap: 10px;
}

:global(html[data-app-mode='desktop']) .dashboard-overview {
  grid-template-rows: 42px minmax(104px, 1fr);
  padding: 13px;
}

:global(html[data-app-mode='desktop']) .metric-grid {
  gap: 10px;
}

:global(html[data-app-mode='desktop']) .metric-card {
  grid-template-rows: 22px 36px 18px auto;
  gap: 5px;
  padding: 11px 42px 11px 14px;
}

:global(html[data-app-mode='desktop']) .metric-card strong {
  font-size: clamp(24px, 1.55vw, 30px);
}

:global(html[data-app-mode='desktop']) .metric-card small {
  font-size: 12px;
}

:global(html[data-app-mode='desktop']) .dashboard-grid {
  gap: 10px;
}

:global(html[data-app-mode='desktop']) .dashboard-grid.top {
  grid-template-columns: minmax(0, 1.42fr) minmax(420px, 0.98fr) minmax(360px, 0.76fr);
}

:global(html[data-app-mode='desktop']) .dashboard-grid.bottom {
  grid-template-columns: minmax(0, 1.1fr) minmax(380px, 0.82fr) minmax(420px, 0.86fr);
}

:global(html[data-app-mode='desktop']) .dash-card {
  border-radius: 15px;
  padding: 13px;
}

:global(html[data-app-mode='desktop']) .category-layout {
  grid-template-columns: minmax(0, 1fr) minmax(176px, 0.42fr);
  gap: 10px;
}

@media (max-height: 760px) {
  .dashboard-page {
    grid-template-rows: minmax(170px, 0.78fr) minmax(188px, 0.98fr) minmax(200px, 0.98fr) 66px;
  }
}

.week-strip h2 {
  margin: 0;
  color: var(--text);
  font-size: 15px;
  line-height: 1.2;
}

.week-strip h2 span {
  display: block;
  margin-top: 3px;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.week-strip > div {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}

.week-strip article {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: linear-gradient(180deg, var(--surface) 0%, var(--surface-soft) 100%);
  padding: 7px 11px;
  min-width: 0;
}

.week-strip span,
.week-strip small {
  display: block;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.week-strip small {
  overflow: hidden;
  margin-top: 2px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.week-strip strong {
  display: block;
  overflow: hidden;
  margin: 2px 0;
  color: var(--text);
  font-size: 16px;
  line-height: 1.1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.week-strip article.over strong {
  color: var(--danger);
}

.insight-panel {
  display: grid;
  gap: 12px;
}

.insight-panel p {
  margin: 0 0 6px;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.6;
}

.insight-row,
.record-detail-row {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  color: var(--text);
  font-family: inherit;
  padding: 12px;
  text-align: left;
}

.insight-row.interactive,
.record-detail-row.interactive {
  cursor: pointer;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
}

.insight-row.interactive:hover,
.record-detail-row.interactive:hover {
  border-color: var(--primary-soft);
  box-shadow: 0 12px 26px rgba(47, 107, 255, 0.12);
  transform: translateY(-1px);
}

.insight-row.selected {
  border-color: var(--primary);
  background: var(--primary-tint);
  box-shadow: inset 3px 0 0 var(--primary);
}

.insight-row > span,
.record-detail-row > span {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 11px;
  color: #fff;
  font-weight: 900;
}

.insight-row.compact > span {
  color: #fff;
}

.insight-row.compact > span:empty {
  display: block;
}

.insight-row.compact > span.expense {
  background: var(--danger-soft);
  color: var(--danger);
}

.insight-row.compact > span.income {
  background: var(--success-soft);
  color: var(--success);
}

.insight-row.compact > span.budget {
  background: var(--warning-soft);
  color: #f97316;
}

.insight-row div,
.record-detail-row div {
  min-width: 0;
}

.insight-row strong,
.record-detail-row strong {
  display: block;
  overflow: hidden;
  color: var(--text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.insight-row i {
  display: block;
  overflow: hidden;
  height: 6px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--line-soft);
}

.insight-row i em {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.insight-row b,
.record-detail-row b {
  color: var(--text);
  font-size: 13px;
  white-space: nowrap;
}

.record-detail-row small {
  display: block;
  overflow: hidden;
  margin-top: 4px;
  color: var(--text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.insight-row.compact small {
  grid-column: 2 / -1;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 760;
}

.budget-focus {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  border: 1px solid var(--primary-soft);
  border-radius: 16px;
  background: var(--primary-tint);
  padding: 14px;
}

.budget-focus > span {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 13px;
  color: #fff;
  font-weight: 900;
}

.budget-focus div {
  min-width: 0;
}

.budget-focus strong,
.budget-focus small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.budget-focus strong {
  color: var(--text);
  font-size: 16px;
}

.budget-focus small {
  margin-top: 4px;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 760;
}

.budget-focus i {
  display: block;
  overflow: hidden;
  height: 7px;
  margin-top: 10px;
  border-radius: 999px;
  background: var(--line-soft);
}

.budget-focus i em {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.budget-focus b {
  color: var(--text);
  font-size: 13px;
  white-space: nowrap;
}

.record-detail-row > span {
  background: var(--primary-soft);
  color: var(--primary);
}

.record-detail-row b {
  color: var(--danger);
}

.record-detail-row b.income {
  color: var(--success);
}

.drawer-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 14px;
  background: var(--surface-soft);
  padding: 14px;
}

.drawer-total span {
  color: var(--text-muted);
  font-weight: 800;
}

.drawer-action {
  min-height: 42px;
  border: 0;
  border-radius: 13px;
  background: var(--primary);
  color: #fff;
  font-weight: 900;
}

.drawer-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.drawer-action.secondary {
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
}

@media (max-width: 1280px) {
  .metric-grid,
  .week-strip > div {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dashboard-page {
    grid-template-rows: 186px minmax(0, 190px) minmax(0, 204px) 74px;
  }

  .dashboard-grid.top,
  .dashboard-grid.bottom {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .dashboard-overview {
    grid-template-rows: 38px minmax(0, 1fr);
  }

  .hero-actions button {
    width: 34px;
    justify-content: center;
    overflow: hidden;
    padding: 0;
    color: transparent;
    font-size: 0;
  }

  .hero-actions button svg {
    color: var(--text);
  }

  .hero-actions .primary-action svg {
    color: #fff;
  }
}

@media (max-width: 760px) {
  .dashboard-page {
    grid-template-rows: 172px minmax(0, 1fr) minmax(0, 1fr) 58px;
  }

  .dashboard-hero {
    align-items: stretch;
    flex-direction: column;
  }

  .dashboard-overview {
    grid-template-rows: auto auto;
  }

  .metric-grid {
    overflow-x: auto;
    grid-template-columns: repeat(4, minmax(170px, 1fr));
  }

  .dashboard-grid.top,
  .dashboard-grid.bottom {
    overflow-x: auto;
    overflow-y: hidden;
    grid-template-columns: repeat(3, minmax(260px, 1fr));
  }

  .week-strip > div {
    overflow-x: auto;
    grid-template-columns: repeat(4, minmax(150px, 1fr));
  }

  .category-layout,
  .asset-content {
    grid-template-columns: 1fr;
  }

  .weekday-row,
  .heat-grid {
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }

  .heat-grid button {
    width: 100%;
    height: 100%;
  }
}
</style>
