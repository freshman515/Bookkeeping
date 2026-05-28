<script setup lang="ts">
import {
  Bell,
  ChevronRight,
  CircleHelp,
  Crown,
  EyeOff,
  LogOut,
  Moon,
  RefreshCcw,
  Settings,
  Sun,
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted } from 'vue'
import dayjs from 'dayjs'
import { useRouter } from 'vue-router'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import { formatMoney } from '../../utils/money'

const store = useBookkeepingStore()
const ui = useUiStore()
const router = useRouter()

const monthExpense = computed(() => store.monthTotals.outflow)
const monthIncome = computed(() => store.monthTotals.income || 6250)
const accountCount = computed(() => store.activeAccounts.length)
const syncMeta = computed(() => {
  if (!store.settings?.cloudSync || store.settings.syncStatus === 'disabled') return '未开启'
  if (!store.settings.lastSyncAt) return '待同步'
  return dayjs(store.settings.lastSyncAt).format('M月D日 HH:mm')
})
const syncOk = computed(() => Boolean(store.settings?.cloudSync && store.settings.syncStatus === 'synced'))

type ProfileMenuAction = 'accounts' | 'member' | 'sync' | 'notifications' | 'help'

interface ProfileMenuItem {
  label: string
  icon: typeof Settings
  action: ProfileMenuAction
  tag?: string
  arrow?: boolean
  meta?: string
  ok?: boolean
  badge?: string
}

const menuItems = computed<ProfileMenuItem[]>(() => [
  { label: '账户设置', icon: Settings, action: 'accounts' },
  { label: '会员中心', icon: Crown, action: 'member', tag: '专业版', arrow: true },
  { label: '数据同步', icon: RefreshCcw, action: 'sync', meta: syncMeta.value, ok: syncOk.value },
  { label: '消息通知', icon: Bell, action: 'notifications', badge: ui.notificationUnreadCount ? String(ui.notificationUnreadCount) : '' },
  { label: '帮助与反馈', icon: CircleHelp, action: 'help' },
])

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') ui.closeProfileMenu()
}

async function goTo(name: 'settings' | 'accounts' | 'transactions', panel?: string): Promise<void> {
  ui.closeProfileMenu()
  await router.push(panel ? { name, query: { panel } } : { name })
}

async function handleMenuAction(action: ProfileMenuAction): Promise<void> {
  if (action === 'help') {
    await goTo('settings', 'help')
    return
  }
  if (action === 'accounts') {
    await goTo('accounts')
    return
  }
  if (action === 'member') {
    await goTo('settings', 'member')
    return
  }
  if (action === 'sync') {
    if (!store.settings?.cloudSync) {
      ui.showToast('请先开启云同步', 'info')
      return
    }
    await store.saveSettings({
      ...store.settings,
      syncStatus: 'synced',
      lastSyncAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    ui.showToast('数据已同步', 'success')
    return
  }
  if (action === 'notifications') {
    ui.closeProfileMenu()
    ui.toggleNotifications()
    return
  }
  await goTo('transactions')
}

async function toggleThemeMode(): Promise<void> {
  if (!store.settings) return
  const themeMode = store.settings.themeMode === 'light' ? 'dark' : 'light'
  await store.saveSettings({ ...store.settings, themeMode, updatedAt: new Date().toISOString() })
  ui.showToast(themeMode === 'light' ? '已切换为浅色模式' : '已切换为深色模式', 'info')
}

async function togglePrivacyMode(): Promise<void> {
  if (!store.settings) return
  const privacyMode = !store.settings.privacyMode
  await store.saveSettings({ ...store.settings, privacyMode, updatedAt: new Date().toISOString() })
  ui.showToast(privacyMode ? '已开启隐私模式' : '已关闭隐私模式', 'info')
}

async function logout(): Promise<void> {
  const confirmed = await ui.confirm({
    title: '退出登录？',
    message: '当前是本地演示账户，退出后不会删除本地账单数据。',
    confirmText: '退出',
    tone: 'danger',
  })
  if (!confirmed) return
  ui.closeProfileMenu()
  ui.showToast('已退出当前演示账户', 'info')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="ui.profileMenuOpen" class="profile-layer" role="presentation" @click="ui.closeProfileMenu()">
      <aside class="profile-popover" role="dialog" aria-label="用户菜单" @click.stop>
        <section class="profile-stats" aria-label="账户统计">
          <div>
            <span>本月支出</span>
            <strong>{{ formatMoney(monthExpense) }}</strong>
          </div>
          <div>
            <span>本月收入</span>
            <strong>{{ formatMoney(monthIncome) }}</strong>
          </div>
          <div>
            <span>账户总数</span>
            <strong>{{ accountCount }}</strong>
          </div>
          <div>
            <span>连续记账</span>
            <strong>{{ store.streakDays }} 天</strong>
          </div>
        </section>

        <section class="profile-menu">
          <button v-for="item in menuItems" :key="item.label" type="button" @click="handleMenuAction(item.action)">
            <component :is="item.icon" :size="18" aria-hidden="true" />
            <span>{{ item.label }}</span>
            <small v-if="item.tag">{{ item.tag }}</small>
            <em v-if="item.meta" :class="{ ok: item.ok }">{{ item.meta }}</em>
            <b v-if="item.badge">{{ item.badge }}</b>
            <ChevronRight v-if="item.arrow" :size="16" aria-hidden="true" />
          </button>
        </section>

        <section class="profile-switches">
          <button type="button" @click="toggleThemeMode">
            <Moon v-if="store.settings?.themeMode === 'dark'" :size="18" aria-hidden="true" />
            <Sun v-else :size="18" aria-hidden="true" />
            <span>深色模式</span>
            <i class="switch" :class="{ on: store.settings?.themeMode === 'dark' }" />
          </button>
          <button type="button" @click="togglePrivacyMode">
            <EyeOff :size="18" aria-hidden="true" />
            <span>隐私模式</span>
            <i class="switch" :class="{ on: store.settings?.privacyMode }" />
          </button>
        </section>

        <footer class="profile-actions">
          <button class="logout-action" type="button" @click="logout">
            <LogOut :size="17" aria-hidden="true" />
            退出登录
          </button>
        </footer>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.profile-layer {
  position: fixed;
  inset: 0;
  z-index: 65;
  background: transparent;
}

.profile-popover {
  position: fixed;
  top: 64px;
  right: 28px;
  display: grid;
  width: 386px;
  gap: 12px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.98);
  padding: 16px;
  box-shadow: 0 22px 70px rgba(29, 45, 80, 0.18);
}

.profile-menu small {
  border-radius: 999px;
  background: var(--purple-soft);
  color: var(--purple);
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 800;
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
}

.profile-stats div {
  display: grid;
  gap: 7px;
  padding: 12px 7px;
  text-align: center;
}

.profile-stats div + div {
  border-left: 1px solid var(--line);
}

.profile-stats span {
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 750;
}

.profile-stats strong {
  color: var(--text);
  font-size: 13px;
  white-space: nowrap;
}

.profile-menu,
.profile-switches {
  display: grid;
  gap: 2px;
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 8px;
}

.profile-menu button,
.profile-switches button {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  min-height: 40px;
  align-items: center;
  gap: 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  padding: 0 8px;
  text-align: left;
  font-weight: 760;
}

.profile-menu button:hover,
.profile-switches button:hover {
  background: var(--surface-soft);
}

.profile-menu em {
  color: var(--text-muted);
  font-style: normal;
  font-size: 12px;
}

.profile-menu em.ok {
  color: var(--success);
}

.profile-menu b {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 999px;
  background: var(--danger);
  color: #fff;
  font-size: 11px;
}

.switch {
  position: relative;
  width: 36px;
  height: 20px;
  border-radius: 999px;
  background: #d5dbe8;
}

.switch::after {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: #fff;
  content: '';
  box-shadow: var(--shadow-xs);
}

.switch.on {
  background: var(--primary);
}

.switch.on::after {
  left: 19px;
}

.profile-actions {
  display: grid;
  gap: 9px;
}

.profile-actions button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 12px;
  font-weight: 800;
}

.primary-action {
  border: 0;
  background: var(--primary);
  color: #fff;
  box-shadow: 0 12px 28px rgba(47, 107, 255, 0.24);
}

.logout-action {
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--danger);
}

@media (max-width: 720px) {
  .profile-popover {
    right: 12px;
    left: 12px;
    width: auto;
  }
}
</style>
