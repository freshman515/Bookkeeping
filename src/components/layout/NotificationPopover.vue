<script setup lang="ts">
import { Bell, CheckCircle2, CircleDollarSign, Info, X } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import { today } from '../../utils/date'
import { formatMoney } from '../../utils/money'

const store = useBookkeepingStore()
const ui = useUiStore()

const todayCount = computed(() => store.allTransactions.filter((transaction) => transaction.date === today()).length)
const budgetUsage = computed(() => Math.round((store.monthTotals.outflow / Math.max(store.settings?.monthlyBudget ?? 4800, 1)) * 100))
const pendingItems = computed(() => {
  const settings = store.settings
  const items = []

  if (settings?.dailyReminder) {
    items.push({
      icon: CheckCircle2,
      title: todayCount.value > 0 ? '今日账单已记录' : '今日记账提醒',
      text:
        todayCount.value > 0
          ? `今天已记录 ${todayCount.value} 笔账单，最近记录已更新到看板和明细。`
          : '今天还没有新增账单，可以从记账页快速补一笔。',
      tone: 'green',
    })
  }

  if (settings?.monthlyBudgetReminder) {
    items.push({
      icon: Info,
      title: budgetUsage.value >= 100 ? '预算已超出' : '预算提醒',
      text: `当前本月流出 ${formatMoney(store.monthTotals.outflow)}，预算使用率 ${budgetUsage.value}%。`,
      tone: budgetUsage.value >= 100 ? 'orange' : 'blue',
    })
  }

  if (settings?.billDueReminder) {
    items.push({
      icon: CircleDollarSign,
      title: '账单到期提醒',
      text: `本月还款支出 ${formatMoney(store.monthTotals.repayment)}，可在明细页继续核对还款记录。`,
      tone: 'orange',
    })
  }

  if (settings?.productUpdateNotice) {
    items.push({
      icon: Bell,
      title: '功能更新',
      text: '看板周期切换、图表配色和金额格式已根据设置同步更新。',
      tone: 'blue',
    })
  }

  return items
})

function markAllRead(): void {
  ui.markNotificationsRead()
  ui.showToast('全部通知已标记为已读', 'success')
  ui.closeNotifications()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') ui.closeNotifications()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})

watch(
  () => pendingItems.value.length,
  (total) => ui.setNotificationTotal(total),
  { immediate: true },
)
</script>

<template>
  <Teleport to="body">
    <div v-if="ui.notificationOpen" class="notification-layer" role="presentation" @click="ui.closeNotifications()">
      <aside class="notification-popover" role="dialog" aria-label="消息通知" @click.stop>
        <header>
          <div>
            <span><Bell :size="18" aria-hidden="true" /></span>
            <h2>消息通知</h2>
          </div>
          <button type="button" aria-label="关闭通知" @click="ui.closeNotifications()">
            <X :size="18" aria-hidden="true" />
          </button>
        </header>

        <section class="notice-list">
          <article v-for="item in pendingItems" :key="item.title" :class="[item.tone, { read: ui.notificationsRead }]">
            <span>
              <component :is="item.icon" :size="18" aria-hidden="true" />
            </span>
            <div>
              <strong>{{ item.title }}</strong>
              <p>{{ item.text }}</p>
            </div>
            <em>{{ ui.notificationsRead ? '已读' : '未读' }}</em>
          </article>
          <article v-if="pendingItems.length === 0" class="empty">
            <span><CheckCircle2 :size="18" aria-hidden="true" /></span>
            <div>
              <strong>暂无通知</strong>
              <p>提醒开关已关闭，后续开启后会在这里显示对应消息。</p>
            </div>
          </article>
        </section>

        <footer>
          <button type="button" :disabled="ui.notificationUnreadCount === 0" @click="markAllRead">
            {{ ui.notificationUnreadCount === 0 ? '暂无未读通知' : '全部已读' }}
          </button>
        </footer>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.notification-layer {
  position: fixed;
  inset: 0;
  z-index: 62;
  background: transparent;
}

.notification-popover {
  position: fixed;
  top: 64px;
  right: 112px;
  display: grid;
  width: 340px;
  gap: 12px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.98);
  padding: 14px;
  box-shadow: 0 22px 70px rgba(29, 45, 80, 0.18);
}

.notification-popover header,
.notification-popover header div {
  display: flex;
  align-items: center;
}

.notification-popover header {
  justify-content: space-between;
  gap: 12px;
}

.notification-popover header div {
  gap: 9px;
}

.notification-popover h2 {
  margin: 0;
  font-size: 17px;
}

.notification-popover header span {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 11px;
  background: var(--primary-soft);
  color: var(--primary);
}

.notification-popover header button {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text-muted);
}

.notification-popover header button:hover {
  background: var(--surface-soft);
  color: var(--text);
}

.notice-list {
  display: grid;
  gap: 8px;
}

.notice-list article {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: #fff;
  padding: 11px;
}

.notice-list article.read {
  background: #f8fafc;
  opacity: 0.78;
}

.notice-list article > span {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 11px;
}

.notice-list article.blue > span {
  background: var(--primary-soft);
  color: var(--primary);
}

.notice-list article.green > span {
  background: var(--success-soft);
  color: var(--success);
}

.notice-list article.orange > span {
  background: var(--warning-soft);
  color: var(--warning);
}

.notice-list article.empty {
  background: #f8fafc;
}

.notice-list article.empty > span {
  background: var(--success-soft);
  color: var(--success);
}

.notice-list strong {
  color: var(--text);
  font-size: 14px;
}

.notice-list p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.45;
}

.notice-list em {
  position: absolute;
  top: 9px;
  right: 10px;
  border-radius: 999px;
  background: #eef2f7;
  color: var(--text-muted);
  padding: 3px 7px;
  font-size: 11px;
  font-style: normal;
  font-weight: 800;
}

.notification-popover footer button {
  width: 100%;
  min-height: 38px;
  border: 0;
  border-radius: 12px;
  background: var(--primary);
  color: #fff;
  font-weight: 850;
}

.notification-popover footer button:disabled {
  background: #d8dee8;
  color: var(--text-muted);
  cursor: default;
}
</style>
