<script setup lang="ts">
import {
  BookOpen,
  CreditCard,
  Folder,
  Grid2X2,
  ReceiptText,
  Settings,
  SquarePen,
  WalletCards,
} from 'lucide-vue-next'
import { computed } from 'vue'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'

const navItems = [
  { to: '/', label: '记账', icon: SquarePen },
  { to: '/dashboard', label: '看板', icon: Grid2X2 },
  { to: '/transactions', label: '明细', icon: ReceiptText },
  { to: '/categories', label: '分类管理', icon: Folder },
  { to: '/accounts', label: '账户管理', icon: CreditCard },
  { to: '/settings', label: '设置', icon: Settings },
]

const ui = useUiStore()
const store = useBookkeepingStore()
const progressSlots = computed(() => Array.from({ length: 5 }, (_, index) => index < Math.min(store.streakDays, 5)))
</script>

<template>
  <aside class="sidebar" :class="{ collapsed: ui.sidebarCollapsed }">
    <RouterLink class="brand" to="/">
      <span class="brand-mark">
        <BookOpen :size="26" aria-hidden="true" />
      </span>
      <strong>简记账</strong>
    </RouterLink>

    <nav class="nav" aria-label="主导航">
      <RouterLink v-for="item in navItems" :key="item.to" class="nav-link" :to="item.to">
        <component :is="item.icon" :size="22" aria-hidden="true" />
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>

    <section class="streak-card" aria-label="连续记账">
      <div class="streak-art">
        <span class="paper" />
        <span class="chart-base" />
        <span class="bar bar-one" />
        <span class="bar bar-two" />
        <span class="bar bar-three" />
        <span class="coin" />
        <WalletCards :size="34" aria-hidden="true" />
      </div>
      <strong>{{ store.streakDays > 0 ? `连续记账 ${store.streakDays} 天` : '今天还没记账' }}</strong>
      <p>{{ store.monthRecordDays > 0 ? `本月已记录 ${store.monthRecordDays} 天` : '本月暂无账单' }}</p>
      <div class="streak-progress" aria-hidden="true">
        <span v-for="(active, index) in progressSlots" :key="index" :class="{ active }" />
      </div>
    </section>
  </aside>
</template>

<style scoped>
.sidebar {
  align-self: flex-start;
  display: flex;
  flex-direction: column;
  width: 224px;
  height: 100dvh;
  min-height: 0;
  gap: 30px;
  border-right: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.92);
  padding: 28px 18px 26px;
  transition:
    width 0.18s ease,
    padding 0.18s ease;
}

.brand {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 0 10px;
}

.brand-mark {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border-radius: 12px;
  background: linear-gradient(135deg, #46a2ff, var(--primary));
  color: #fff;
  box-shadow: 0 14px 28px rgba(47, 107, 255, 0.26);
}

.brand strong {
  color: var(--text);
  font-size: 25px;
  letter-spacing: 0;
}

.nav {
  display: grid;
  flex: 1 1 auto;
  min-height: 0;
  align-content: start;
  gap: 16px;
  overflow-y: auto;
  padding-top: 18px;
}

.nav-link {
  position: relative;
  display: flex;
  min-height: 58px;
  align-items: center;
  gap: 14px;
  border-radius: 14px;
  color: var(--text);
  padding: 0 18px;
  font-size: 17px;
  font-weight: 750;
  transition:
    background 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.nav-link:hover {
  background: var(--surface-soft);
  color: var(--primary);
}

.nav-link.router-link-active {
  background: linear-gradient(90deg, rgba(47, 107, 255, 0.14), rgba(47, 107, 255, 0.04));
  color: var(--primary);
  box-shadow: inset 0 0 0 1px rgba(47, 107, 255, 0.06);
}

.nav-link.router-link-active::before {
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: -18px;
  width: 3px;
  border-radius: 999px;
  background: var(--primary);
  content: '';
}

.streak-card {
  position: relative;
  overflow: hidden;
  display: grid;
  flex: 0 0 auto;
  width: 176px;
  margin-top: auto;
  justify-self: center;
  align-self: center;
  gap: 9px;
  border: 1px solid rgba(221, 229, 246, 0.72);
  border-radius: 20px;
  background:
    radial-gradient(circle at 72% 20%, rgba(255, 255, 255, 0.92), transparent 4rem),
    linear-gradient(180deg, #eef4ff 0%, #f8fbff 46%, #ffffff 100%);
  padding: 22px 13px 20px;
  text-align: center;
  box-shadow: 0 18px 38px rgba(47, 107, 255, 0.08);
}

.streak-art {
  position: relative;
  display: grid;
  height: 142px;
  place-items: center;
  color: var(--primary);
}

.paper {
  position: absolute;
  top: 14px;
  left: 38px;
  width: 82px;
  height: 104px;
  border-radius: 15px 15px 18px 18px;
  background:
    linear-gradient(160deg, rgba(255, 255, 255, 0.9) 0 36%, transparent 37%),
    linear-gradient(145deg, #b9cdff 0%, #e9f0ff 64%, #ffffff 100%);
  box-shadow:
    0 18px 30px rgba(47, 107, 255, 0.2),
    inset 0 0 0 1px rgba(255, 255, 255, 0.86);
  transform: rotate(5deg);
}

.chart-base {
  position: absolute;
  left: 44px;
  bottom: 28px;
  width: 82px;
  height: 19px;
  border-radius: 50% 50% 12px 12px;
  background: linear-gradient(180deg, #8fb0ff, #5d86ff);
  box-shadow: 0 13px 20px rgba(47, 107, 255, 0.24);
}

.bar {
  position: absolute;
  bottom: 38px;
  width: 14px;
  border-radius: 999px 999px 6px 6px;
  background: linear-gradient(180deg, #9dbcff, #3574ff);
  box-shadow: inset -2px 0 0 rgba(20, 72, 214, 0.12);
}

.bar-one {
  height: 34px;
  left: 59px;
}

.bar-two {
  height: 58px;
  left: 78px;
}

.bar-three {
  height: 78px;
  left: 98px;
  background: linear-gradient(180deg, #c3d4ff, #6b93ff);
}

.coin {
  position: absolute;
  right: 24px;
  bottom: 35px;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: radial-gradient(circle at 32% 28%, #fff2b8, #ffd466 54%, #efa92a);
  box-shadow:
    0 9px 14px rgba(238, 162, 45, 0.24),
    inset 0 0 0 4px rgba(255, 222, 129, 0.72);
}

.streak-art svg {
  position: absolute;
  left: 62px;
  top: 36px;
  color: rgba(47, 107, 255, 0.42);
  filter: drop-shadow(0 10px 14px rgba(47, 107, 255, 0.16));
}

.streak-card strong {
  color: #1b2942;
  font-size: 15px;
  line-height: 1.35;
  white-space: nowrap;
}

.streak-card p {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.45;
}

.streak-progress {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1.2fr 0.9fr 1fr;
  gap: 7px;
  margin-top: 12px;
}

.streak-progress span {
  height: 6px;
  border-radius: 999px;
  background: #d8e2fb;
}

.streak-progress span.active {
  background: linear-gradient(90deg, #4f83ff, #2f6bff);
}

.sidebar.collapsed {
  width: 88px;
  gap: 22px;
  padding: 28px 14px 26px;
}

.sidebar.collapsed .brand {
  justify-content: center;
  padding: 0;
}

.sidebar.collapsed .brand strong,
.sidebar.collapsed .nav-link span,
.sidebar.collapsed .streak-card {
  display: none;
}

.sidebar.collapsed .nav-link {
  justify-content: center;
  padding: 0;
}

.sidebar.collapsed .nav-link.router-link-active::before {
  left: -14px;
}

@media (max-width: 900px) {
  .sidebar {
    align-self: stretch;
    width: 100%;
    height: auto;
    min-height: auto;
    gap: 14px;
    border-right: 0;
    border-bottom: 1px solid var(--line);
    padding: 14px;
  }

  .brand,
  .streak-card {
    display: none;
  }

  .nav {
    display: flex;
    flex: 0 0 auto;
    gap: 8px;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 0;
  }

  .nav-link {
    flex: 0 0 auto;
    min-height: 42px;
    padding: 0 12px;
    font-size: 14px;
  }

  .nav-link.router-link-active::before {
    display: none;
  }
}
</style>
