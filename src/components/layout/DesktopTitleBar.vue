<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { BookOpen, Minus, Moon, Square, Sun, X } from 'lucide-vue-next'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'

const desktop = window.bookkeepingDesktop
const store = useBookkeepingStore()
const ui = useUiStore()
const isMaximized = ref(false)
const maximizeLabel = computed(() => (isMaximized.value ? '还原窗口' : '最大化窗口'))
const isDarkMode = computed(() => store.settings?.themeMode === 'dark')
const themeToggleLabel = computed(() => (isDarkMode.value ? '切换为浅色模式' : '切换为深色模式'))

let removeWindowStateListener: (() => void) | undefined

async function refreshWindowState(): Promise<void> {
  if (!desktop) return
  isMaximized.value = await desktop.isMaximized()
}

async function minimizeWindow(): Promise<void> {
  await desktop?.minimize()
}

async function toggleMaximizeWindow(): Promise<void> {
  if (!desktop) return
  isMaximized.value = await desktop.toggleMaximize()
}

async function closeWindow(): Promise<void> {
  await desktop?.close()
}

async function toggleThemeMode(): Promise<void> {
  if (!store.settings) return
  const themeMode = isDarkMode.value ? 'light' : 'dark'
  await store.saveSettings({ ...store.settings, themeMode })
  ui.showToast(themeMode === 'dark' ? '已切换为深色模式' : '已切换为浅色模式', 'info')
}

onMounted(() => {
  void refreshWindowState()
  removeWindowStateListener = desktop?.onWindowStateChange((state) => {
    isMaximized.value = state.isMaximized
  })
})

onBeforeUnmount(() => {
  removeWindowStateListener?.()
})
</script>

<template>
  <header class="desktop-titlebar">
    <div class="titlebar-drag">
      <span class="titlebar-mark">
        <BookOpen :size="17" aria-hidden="true" />
      </span>
      <strong>简记账</strong>
      <span>桌面版</span>
    </div>

    <div class="titlebar-actions">
      <button class="theme-toggle" type="button" :aria-label="themeToggleLabel" :title="themeToggleLabel" @click="toggleThemeMode">
        <Sun v-if="isDarkMode" :size="16" aria-hidden="true" />
        <Moon v-else :size="16" aria-hidden="true" />
      </button>
    </div>

    <div class="window-controls" aria-label="窗口控制">
      <button type="button" aria-label="最小化窗口" title="最小化" @click="minimizeWindow">
        <Minus :size="16" aria-hidden="true" />
      </button>
      <button type="button" :aria-label="maximizeLabel" :title="maximizeLabel" @click="toggleMaximizeWindow">
        <Square :size="isMaximized ? 10 : 11" aria-hidden="true" />
      </button>
      <button class="close-button" type="button" aria-label="关闭窗口" title="关闭" @click="closeWindow">
        <X :size="17" aria-hidden="true" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.desktop-titlebar {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: 1000;
  display: flex;
  height: 40px;
  flex: 0 0 40px;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
  color: var(--text-secondary);
  font-family: var(--font-sans, Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif);
  font-size: 13px;
  user-select: none;
  -webkit-app-region: drag;
}

.titlebar-drag {
  display: flex;
  height: 100%;
  min-width: 0;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  -webkit-app-region: drag;
}

.titlebar-mark {
  display: grid;
  width: 20px;
  height: 20px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 5px;
  background: linear-gradient(135deg, #46a2ff, var(--primary));
  color: #fff;
}

.titlebar-drag strong {
  overflow: hidden;
  font-size: 14px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text);
}

.titlebar-drag span:last-child {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 500;
}

.window-controls {
  display: flex;
  height: 100%;
  flex: 0 0 auto;
  align-items: stretch;
  -webkit-app-region: no-drag;
}

.titlebar-actions {
  display: flex;
  height: 100%;
  margin-left: auto;
  align-items: center;
  padding: 0 6px;
  -webkit-app-region: no-drag;
}

.theme-toggle {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text-secondary);
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    color 0.12s ease;
  -webkit-app-region: no-drag;
}

.theme-toggle:hover {
  border-color: var(--line-strong);
  background: var(--surface-soft);
  color: var(--text);
}

.window-controls button {
  display: grid;
  width: 44px;
  height: 100%;
  place-items: center;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--text-secondary);
  transition:
    background 0.1s ease,
    color 0.1s ease;
  -webkit-app-region: no-drag;
}

.window-controls button:hover {
  background: var(--surface-soft);
  color: var(--text);
}

.window-controls .close-button:hover {
  background: #ef4444;
  color: #fff;
}
</style>
