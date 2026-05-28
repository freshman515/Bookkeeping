<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import dayjs from 'dayjs'
import { useRoute, useRouter } from 'vue-router'
import { Bell, CalendarDays, ChevronDown, Menu, Search, Settings } from 'lucide-vue-next'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import { currentMonth, monthRange, recentDaysRange, today } from '../../utils/date'
import { formatMoney } from '../../utils/money'

const store = useBookkeepingStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()
const searchKeyword = ref('')
const searchPanelOpen = ref(false)
const periodMenuOpen = ref(false)
const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const currentWeekRange = computed(() => {
  const current = dayjs(today())
  const day = current.day()
  const mondayOffset = day === 0 ? -6 : 1 - day
  return {
    startDate: current.add(mondayOffset, 'day').format('YYYY-MM-DD'),
    endDate: current.add(mondayOffset + 6, 'day').format('YYYY-MM-DD'),
  }
})
const previousMonth = computed(() => dayjs(`${currentMonth()}-01`).subtract(1, 'month').format('YYYY-MM'))
const periodPresets = computed(() => [
  {
    key: 'today',
    title: '今日明细',
    desc: `${dayjs(today()).format('M月D日')} ${weekdayNames[dayjs(today()).day()]}`,
    range: { startDate: today(), endDate: today() },
  },
  {
    key: 'week',
    title: '本周明细',
    desc: `${dayjs(currentWeekRange.value.startDate).format('M月D日')} - ${dayjs(currentWeekRange.value.endDate).format('M月D日')}`,
    range: currentWeekRange.value,
  },
  {
    key: 'month',
    title: '本月明细',
    desc: `${dayjs(monthRange(currentMonth()).startDate).format('M月D日')} - ${dayjs(monthRange(currentMonth()).endDate).format('M月D日')}`,
    range: monthRange(currentMonth()),
  },
  {
    key: 'last-month',
    title: '上月明细',
    desc: `${dayjs(monthRange(previousMonth.value).startDate).format('M月D日')} - ${dayjs(monthRange(previousMonth.value).endDate).format('M月D日')}`,
    range: monthRange(previousMonth.value),
  },
  {
    key: 'recent',
    title: '最近 7 天',
    desc: `${dayjs(recentDaysRange(7).startDate).format('M月D日')} - ${dayjs(recentDaysRange(7).endDate).format('M月D日')}`,
    range: recentDaysRange(7),
  },
])
const dateLabel = computed(() => {
  if (route.name === 'dashboard') {
    const range = monthRange(currentMonth())
    return `本月 ${dayjs(range.startDate).format('M月D日')} - ${dayjs(range.endDate).format('M月D日')}`
  }

  const date = dayjs(today())
  return `今天 ${date.format('M月D日')} ${weekdayNames[date.day()]}`
})
const normalizedSearchKeyword = computed(() => searchKeyword.value.trim().toLowerCase())
const searchRecordResults = computed(() => {
  const keyword = normalizedSearchKeyword.value
  if (!keyword) return []
  return store.allTransactions
    .filter((transaction) =>
      [
        transaction.item,
        transaction.note,
        transaction.categoryName,
        transaction.accountName,
        ...transaction.tagNames,
        String(transaction.amount),
        formatMoney(transaction.amount),
      ]
        .join(' ')
        .toLowerCase()
        .includes(keyword),
    )
    .slice(0, 5)
})
const searchCategoryResults = computed(() => {
  const keyword = normalizedSearchKeyword.value
  if (!keyword) return []
  return store.activeCategories.filter((category) => category.name.toLowerCase().includes(keyword)).slice(0, 4)
})
const searchAccountResults = computed(() => {
  const keyword = normalizedSearchKeyword.value
  if (!keyword) return []
  return store.activeAccounts.filter((account) => account.name.toLowerCase().includes(keyword)).slice(0, 4)
})
const hasSearchResults = computed(
  () => searchRecordResults.value.length > 0 || searchCategoryResults.value.length > 0 || searchAccountResults.value.length > 0,
)

async function submitGlobalSearch(): Promise<void> {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    ui.showToast('请输入要搜索的项目、分类、标签或金额', 'info')
    return
  }

  await store.applyFilters({ keyword, startDate: '', endDate: '' })
  await router.push({ name: 'transactions' })
  searchKeyword.value = ''
  searchPanelOpen.value = false
  ui.showToast(`已搜索：${keyword}`, 'info')
}

function openSearchPanel(): void {
  searchPanelOpen.value = true
  closePeriodMenu()
  ui.closeProfileMenu()
  ui.closeNotifications()
}

function closeSearchPanel(): void {
  window.setTimeout(() => {
    searchPanelOpen.value = false
  }, 120)
}

function clearSearch(): void {
  searchKeyword.value = ''
  searchPanelOpen.value = false
}

function signedAmount(type: string, amount: number): string {
  return `${type === 'income' ? '+' : '-'}${formatMoney(amount)}`
}

async function openTransactionResult(transaction: { date: string; item: string }): Promise<void> {
  await store.applyFilters({
    keyword: transaction.item,
    type: 'all',
    categoryId: '',
    accountId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: transaction.date,
    endDate: transaction.date,
  })
  clearSearch()
  await router.push({ name: 'transactions' })
}

async function openCategoryResult(categoryId: string): Promise<void> {
  await store.applyFilters({
    keyword: '',
    type: 'all',
    categoryId,
    accountId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
  })
  clearSearch()
  await router.push({ name: 'transactions' })
}

async function openAccountResult(accountId: string): Promise<void> {
  await store.applyFilters({
    keyword: '',
    type: 'all',
    categoryId: '',
    accountId,
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
  })
  clearSearch()
  await router.push({ name: 'transactions' })
}

function togglePeriodMenu(): void {
  periodMenuOpen.value = !periodMenuOpen.value
  if (periodMenuOpen.value) {
    ui.closeProfileMenu()
    ui.closeNotifications()
  }
}

function closePeriodMenu(): void {
  periodMenuOpen.value = false
}

async function openCurrentDashboard(): Promise<void> {
  closePeriodMenu()
  await router.push({ name: 'dashboard' })
}

async function applyPeriodPreset(range: { startDate: string; endDate: string }, title: string): Promise<void> {
  await store.applyFilters({
    keyword: '',
    type: 'all',
    categoryId: '',
    accountId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: range.startDate,
    endDate: range.endDate,
  })
  closePeriodMenu()
  await router.push({ name: 'transactions' })
  ui.showToast(`已切换到${title}`, 'info')
}

function openNotifications(): void {
  closePeriodMenu()
  ui.toggleNotifications()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    closePeriodMenu()
    searchPanelOpen.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="topbar">
    <button class="menu-button" type="button" :aria-label="ui.sidebarCollapsed ? '展开菜单' : '收起菜单'" @click="ui.toggleSidebar()">
      <Menu :size="24" aria-hidden="true" />
    </button>

    <div class="global-search-wrap">
      <label class="global-search">
        <span class="sr-only">全局搜索</span>
        <input
          v-model="searchKeyword"
          type="search"
          placeholder="搜索项目、分类、标签或金额"
          @blur="closeSearchPanel"
          @focus="openSearchPanel"
          @input="searchPanelOpen = true"
          @keydown.enter="submitGlobalSearch"
        />
        <Search :size="22" aria-hidden="true" />
      </label>
      <section v-if="searchPanelOpen && searchKeyword.trim()" class="search-panel" @mousedown.prevent>
        <header>
          <strong>全局搜索</strong>
          <button type="button" @click="submitGlobalSearch">查看全部结果</button>
        </header>
        <div v-if="hasSearchResults" class="search-results">
          <div v-if="searchRecordResults.length" class="search-group">
            <span>账单</span>
            <button v-for="record in searchRecordResults" :key="record.id" type="button" @click="openTransactionResult(record)">
              <i>{{ record.categoryName.slice(0, 1) }}</i>
              <b>{{ record.item }}</b>
              <small>{{ record.date }} · {{ record.categoryName }}</small>
              <em :class="{ income: record.type === 'income' }">{{ signedAmount(record.type, record.amount) }}</em>
            </button>
          </div>
          <div v-if="searchCategoryResults.length" class="search-group compact">
            <span>分类</span>
            <button v-for="category in searchCategoryResults" :key="category.id" type="button" @click="openCategoryResult(category.id)">
              <i :style="{ background: category.color }">{{ category.name.slice(0, 1) }}</i>
              <b>{{ category.name }}</b>
              <small>{{ category.type === 'income' ? '收入分类' : category.type === 'expense' ? '支出分类' : category.type === 'repayment' ? '还款分类' : '转账分类' }}</small>
            </button>
          </div>
          <div v-if="searchAccountResults.length" class="search-group compact">
            <span>账户</span>
            <button v-for="account in searchAccountResults" :key="account.id" type="button" @click="openAccountResult(account.id)">
              <i :style="{ background: account.color }">{{ account.name.slice(0, 1) }}</i>
              <b>{{ account.name }}</b>
              <small>查看该账户账单</small>
            </button>
          </div>
        </div>
        <p v-else>没有找到匹配结果，按 Enter 可在明细中继续搜索。</p>
      </section>
    </div>

    <div class="date-menu-wrap">
      <button class="date-button" type="button" :aria-expanded="periodMenuOpen" @click="togglePeriodMenu">
        <CalendarDays :size="20" aria-hidden="true" />
        <span>{{ dateLabel }}</span>
        <ChevronDown :size="16" aria-hidden="true" />
      </button>
      <div v-if="periodMenuOpen" class="period-menu" role="dialog" aria-label="日期范围快捷选择">
        <div class="period-menu-head">
          <strong>选择查看范围</strong>
          <small>快速切换明细筛选或回到看板</small>
        </div>
        <button
          v-for="preset in periodPresets"
          :key="preset.key"
          type="button"
          @click="applyPeriodPreset(preset.range, preset.title)"
        >
          <span>{{ preset.title }}</span>
          <small>{{ preset.desc }}</small>
        </button>
        <button class="dashboard-shortcut" type="button" @click="openCurrentDashboard">
          <span>本月看板</span>
          <small>查看趋势、分类占比和预算</small>
        </button>
      </div>
    </div>

    <button class="notify-button" type="button" :aria-expanded="ui.notificationOpen" aria-label="消息通知" @click="openNotifications">
      <Bell :size="22" aria-hidden="true" />
      <span v-if="ui.notificationUnreadCount > 0">{{ ui.notificationUnreadCount }}</span>
    </button>

    <button class="profile-button" type="button" :aria-expanded="ui.profileMenuOpen" aria-label="打开菜单" @click="closePeriodMenu(); ui.toggleProfileMenu()">
      <Settings :size="20" aria-hidden="true" />
      <span>菜单</span>
      <ChevronDown :size="16" aria-hidden="true" />
    </button>
  </header>
</template>

<style scoped>
.topbar {
  display: grid;
  grid-template-columns: 38px minmax(300px, 520px) minmax(220px, auto) 38px auto;
  gap: 12px;
  align-items: center;
  padding: 8px 16px;
}

:global(html[data-app-mode='desktop']) .topbar {
  grid-template-columns: 36px minmax(420px, 620px) minmax(360px, 1fr) 36px auto;
  gap: 14px;
  padding: 8px 18px;
}

.menu-button,
.notify-button,
.profile-button,
.date-button {
  border: 0;
  background: transparent;
  color: var(--text);
}

.menu-button,
.notify-button {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: var(--radius-sm);
}

.menu-button:hover,
.notify-button:hover {
  background: var(--surface-soft);
}

.global-search-wrap {
  position: relative;
  min-width: 0;
}

.global-search {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  min-height: 42px;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: var(--surface);
  padding: 0 15px;
  box-shadow: var(--shadow-xs);
}

:global(html[data-app-mode='desktop']) .global-search,
:global(html[data-app-mode='desktop']) .date-button {
  min-height: 40px;
}

.global-search input {
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font-size: 14px;
}

.global-search input:focus {
  outline: none;
}

.global-search:focus-within {
  border-color: var(--primary);
  box-shadow: var(--focus-ring);
}

.global-search svg {
  color: var(--text-muted);
}

.search-panel {
  position: absolute;
  z-index: 75;
  top: calc(100% + 10px);
  left: 0;
  right: 0;
  display: grid;
  gap: 10px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.99);
  padding: 12px;
  box-shadow: 0 22px 70px rgba(29, 45, 80, 0.18);
}

.search-panel header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--line-soft);
  padding: 2px 4px 10px;
}

.search-panel header strong {
  color: var(--text);
  font-size: 14px;
}

.search-panel header button {
  border: 0;
  background: transparent;
  color: var(--primary);
  font-size: 12px;
  font-weight: 850;
}

.search-results {
  display: grid;
  gap: 10px;
}

.search-group {
  display: grid;
  gap: 6px;
}

.search-group > span {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 850;
  padding: 0 4px;
}

.search-group button {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) auto;
  gap: 8px 10px;
  align-items: center;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: var(--text);
  padding: 8px;
  text-align: left;
}

.search-group button:hover {
  border-color: var(--primary-soft);
  background: #f5f8ff;
}

.search-group i {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 9px;
  background: #edf4ff;
  color: var(--primary);
  font-style: normal;
  font-weight: 900;
  grid-row: span 2;
}

.search-group b {
  overflow: hidden;
  color: var(--text);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-group small {
  overflow: hidden;
  color: var(--text-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-group em {
  color: var(--danger);
  font-style: normal;
  font-size: 13px;
  font-weight: 900;
  grid-row: span 2;
}

.search-group em.income {
  color: var(--success);
}

.search-group.compact button {
  grid-template-columns: 30px minmax(0, 1fr);
}

.search-group.compact i {
  color: #fff;
}

.search-panel p {
  margin: 4px;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.6;
}

.date-button {
  display: inline-flex;
  width: 100%;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: 1px solid var(--line);
  border-radius: 15px;
  background: var(--surface);
  padding: 0 15px;
  color: var(--text);
  font-size: 14px;
  font-weight: 750;
  box-shadow: var(--shadow-xs);
}

.date-menu-wrap {
  position: relative;
  min-width: 260px;
}

:global(html[data-app-mode='desktop']) .date-menu-wrap {
  min-width: 360px;
}

.period-menu {
  position: absolute;
  z-index: 70;
  top: calc(100% + 10px);
  right: 0;
  display: grid;
  width: 318px;
  gap: 8px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.98);
  padding: 12px;
  box-shadow: 0 22px 60px rgba(29, 45, 80, 0.16);
}

.period-menu-head {
  display: grid;
  gap: 4px;
  border-bottom: 1px solid var(--line-soft);
  padding: 4px 4px 10px;
}

.period-menu-head strong {
  color: var(--text);
  font-size: 15px;
}

.period-menu-head small,
.period-menu button small {
  color: var(--text-muted);
  font-size: 12px;
}

.period-menu button {
  display: grid;
  gap: 4px;
  border: 1px solid transparent;
  border-radius: 13px;
  background: transparent;
  padding: 11px 12px;
  color: var(--text);
  text-align: left;
}

.period-menu button:hover {
  border-color: var(--primary-soft);
  background: #f4f8ff;
}

.period-menu button span {
  font-size: 14px;
  font-weight: 850;
}

.period-menu .dashboard-shortcut {
  border-color: rgba(47, 107, 255, 0.16);
  background: linear-gradient(135deg, rgba(47, 107, 255, 0.1), rgba(98, 214, 179, 0.12));
}

.notify-button {
  position: relative;
}

.notify-button span {
  position: absolute;
  top: 4px;
  right: 5px;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border: 2px solid var(--surface);
  border-radius: 999px;
  background: var(--danger);
  color: #fff;
  font-size: 11px;
  font-weight: 850;
}

.profile-button {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  gap: 10px;
  padding: 0;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 800;
}

.profile-button:focus,
.profile-button:focus-visible {
  outline: none;
  box-shadow: none;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

@media (max-width: 1100px) {
  .topbar {
    grid-template-columns: 38px 1fr auto auto;
  }

  .date-button {
    display: none;
  }

  .date-menu-wrap {
    display: none;
  }
}

@media (max-width: 720px) {
  .topbar {
    grid-template-columns: 38px 1fr auto;
    gap: 8px;
    padding: 10px;
  }

  .global-search {
    min-height: 40px;
  }

  .profile-button span,
  .profile-button svg {
    display: none;
  }
}
</style>
