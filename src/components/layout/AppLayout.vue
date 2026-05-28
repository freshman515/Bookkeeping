<script setup lang="ts">
import { onMounted, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import BaseModal from '../feedback/BaseModal.vue'
import BaseToast from '../feedback/BaseToast.vue'
import DesktopTitleBar from './DesktopTitleBar.vue'
import SidebarNav from './SidebarNav.vue'
import NotificationPopover from './NotificationPopover.vue'
import UserProfilePopover from './UserProfilePopover.vue'

const store = useBookkeepingStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()

onMounted(async () => {
  await store.initialize()
  await applyDefaultHomeView()
})

watchEffect(() => {
  document.documentElement.dataset.theme = store.settings?.themeMode === 'dark' ? 'dark' : 'light'
  document.documentElement.dataset.appMode = 'desktop'
})

async function applyDefaultHomeView(): Promise<void> {
  if (route.name !== 'home') return
  const target = {
    记账: 'home',
    看板: 'dashboard',
    明细: 'transactions',
  }[store.settings?.defaultHomeView ?? '记账']
  if (target && target !== 'home') {
    await router.replace({ name: target })
  }
}
</script>

<template>
  <div
    class="app-shell"
    :class="{
      'sidebar-collapsed': ui.sidebarCollapsed,
      'privacy-mode': store.settings?.privacyMode,
      'dark-mode': store.settings?.themeMode === 'dark',
    }"
  >
    <DesktopTitleBar />
    <SidebarNav />
    <div class="workspace">
      <main class="main">
        <RouterView />
      </main>
    </div>
    <NotificationPopover />
    <UserProfilePopover />
    <BaseToast />
    <BaseModal />
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  min-width: 0;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
  background: var(--app-bg);
}

.privacy-mode :deep(.metric-card strong),
.privacy-mode :deep(.today-metric strong),
.privacy-mode :deep(.record-amount strong),
.privacy-mode :deep(.amount-cell),
.privacy-mode :deep(.detail-hero b),
.privacy-mode :deep(.detail-list dd.danger),
.privacy-mode :deep(.profile-stats strong),
.privacy-mode :deep(.rail-row b),
.privacy-mode :deep(.account-info b),
.privacy-mode :deep(.asset-total strong),
.privacy-mode :deep(.asset-list em),
.privacy-mode :deep(.asset-sum em),
.privacy-mode :deep(.budget-row small),
.privacy-mode :deep(.transaction-table .amount),
.privacy-mode :deep(.records-table .amount-cell) {
  color: transparent !important;
  text-shadow: 0 0 11px rgba(29, 45, 80, 0.42);
  user-select: none;
}

.workspace {
  position: fixed;
  top: 40px;
  right: 0;
  bottom: 0;
  left: 208px;
  display: grid;
  width: auto;
  height: auto;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  grid-template-rows: minmax(0, 1fr);
}

.main {
  width: 100%;
  height: 100%;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  padding: 0;
}

:deep(.sidebar) {
  position: fixed;
  top: 40px;
  bottom: 0;
  left: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  width: 208px;
  height: calc(100dvh - 40px);
  gap: 22px;
  padding: 22px 14px 18px;
}

.sidebar-collapsed .workspace {
  left: 88px;
}

.sidebar-collapsed :deep(.sidebar) {
  width: 88px;
}

:deep(.brand) {
  gap: 10px;
  padding: 0 8px;
}

:deep(.brand-mark) {
  width: 42px;
  height: 42px;
}

:deep(.brand strong) {
  font-size: 22px;
}

:deep(.nav) {
  gap: 10px;
  padding-top: 12px;
}

:deep(.nav-link) {
  min-height: 48px;
  gap: 12px;
  border-radius: 12px;
  padding: 0 14px;
  font-size: 15px;
}

:deep(.streak-card) {
  width: 158px;
  gap: 7px;
  border-radius: 16px;
  padding: 14px 10px 16px;
}

:deep(.streak-art) {
  height: 112px;
  transform: scale(0.82);
  transform-origin: center;
}
</style>
