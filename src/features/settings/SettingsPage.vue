<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  AlertCircle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  ExternalLink,
  EyeOff,
  Moon,
  Package,
  Palette,
  RefreshCcw,
  RotateCcw,
  Sparkles,
  Sun,
  WalletCards,
} from 'lucide-vue-next'
import BaseButton from '../../components/base/BaseButton.vue'
import BaseInput from '../../components/base/BaseInput.vue'
import BaseSelect from '../../components/base/BaseSelect.vue'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import type { AppSettings } from '../../types/settings'
import { downloadJson } from '../../utils/download'

const store = useBookkeepingStore()
const ui = useUiStore()
const desktop = window.bookkeepingDesktop
const testingAi = ref(false)
const appInfo = ref<DesktopAppInfo | null>(null)
const updateState = ref<{
  kind: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error'
  message: string
  version?: string
  releaseNotes?: string | null
  percent?: number
  bytesPerSecond?: number
  transferred?: number
  total?: number
}>({
  kind: 'idle',
  message: desktop ? '点击按钮检查是否有可用的新版本。' : '当前环境不支持桌面更新检查。',
})
let removeUpdateEventListener: (() => void) | undefined

const settingsForm = reactive<AppSettings>({
  id: 'default',
  currency: 'CNY',
  monthlyBudget: 4800,
  nickname: '小简',
  email: 'xiao.jian@email.com',
  avatarUrl: '',
  phoneMasked: '138 **** 5678',
  timezone: '(UTC+08:00) 北京时间',
  defaultAccountId: 'acc_bank',
  decimalPlaces: 2,
  thousandSeparator: true,
  dailyReminder: true,
  monthlyBudgetReminder: true,
  billDueReminder: true,
  productUpdateNotice: false,
  loginProtection: true,
  twoFactorAuth: false,
  autoLockMinutes: 15,
  privacyMode: false,
  cloudSync: false,
  backupFrequency: '手动备份',
  autoCategoryRule: false,
  autoTagMatch: false,
  aiParseEnabled: false,
  aiParsePreferAi: false,
  deepSeekApiKey: '',
  deepSeekModel: 'deepseek-chat',
  mergeDuplicate: false,
  themeMode: 'light',
  defaultHomeView: '看板',
  pageSize: 20,
  chartPalette: ['#2f6bff', '#22c55e', '#7c3aed', '#fb923c', '#f472b6'],
  categoryBudgets: {
    cat_food: 1500,
    cat_transport: 1000,
    cat_shopping: 1200,
    cat_housing: 1500,
    cat_fun: 600,
    cat_education: 800,
    cat_medical: 800,
    cat_daily: 800,
  },
  lastBackupAt: '',
  lastSyncAt: '',
  syncStatus: 'disabled',
  memberExpiresAt: '',
  feedbackHistory: [],
  supportHistory: [],
  updatedAt: new Date().toISOString(),
})

const currencyOptions = [{ value: 'CNY', label: '人民币（CNY）' }]
const decimalOptions = [
  { value: '0', label: '0 位小数' },
  { value: '1', label: '1 位小数' },
  { value: '2', label: '2 位小数' },
]
const deepSeekModelOptions = [
  { value: 'deepseek-chat', label: 'deepseek-chat' },
  { value: 'deepseek-reasoner', label: 'deepseek-reasoner' },
]
const homeViewOptions = [
  { value: '记账', label: '记账' },
  { value: '看板', label: '看板' },
  { value: '明细', label: '明细' },
]
const paletteCandidates = ['#14b8a6', '#ef4444', '#0ea5e9', '#f59e0b', '#6366f1', '#ec4899']

const accountOptions = computed(() => store.activeAccounts.map((account) => ({ value: account.id, label: account.name })))
const settingsPayload = computed(() => ({
  accounts: store.accounts,
  categories: store.activeCategories,
  tags: store.tags,
  transactions: store.allTransactions,
}))
const storageBytes = computed(() => new Blob([JSON.stringify({ settings: settingsForm, ...settingsPayload.value })]).size)
const storageText = computed(() => formatBytes(storageBytes.value))
const updateStatusIcon = computed(() => {
  if (updateState.value.kind === 'error') return AlertCircle
  if (updateState.value.kind === 'available' || updateState.value.kind === 'downloaded' || updateState.value.kind === 'not-available') {
    return CheckCircle2
  }
  return RefreshCcw
})
const canCheckUpdates = computed(() => Boolean(desktop) && updateState.value.kind !== 'checking' && updateState.value.kind !== 'downloading')

watch(
  () => store.settings,
  (settings) => {
    if (settings) Object.assign(settingsForm, settings)
    settingsForm.cloudSync = false
    settingsForm.syncStatus = 'disabled'
    if (!deepSeekModelOptions.some((option) => option.value === settingsForm.deepSeekModel)) {
      settingsForm.deepSeekModel = 'deepseek-chat'
    }
  },
  { immediate: true },
)

onMounted(() => {
  void loadAppInfo()
  removeUpdateEventListener = desktop?.onUpdateEvent(handleUpdateEvent)
})

onBeforeUnmount(() => {
  removeUpdateEventListener?.()
})

async function loadAppInfo(): Promise<void> {
  if (!desktop) return
  try {
    appInfo.value = await desktop.getAppInfo()
  } catch (error) {
    updateState.value = {
      kind: 'error',
      message: error instanceof Error ? `读取应用信息失败：${error.message}` : '读取应用信息失败',
    }
  }
}

function handleUpdateEvent(event: UpdaterEvent): void {
  switch (event.type) {
    case 'checking':
      updateState.value = { kind: 'checking', message: '正在检查更新...' }
      break
    case 'available':
      updateState.value = {
        kind: 'available',
        message: `发现新版本 v${event.version}，可以下载更新。`,
        version: event.version,
        releaseNotes: event.releaseNotes,
      }
      break
    case 'not-available':
      updateState.value = {
        kind: 'not-available',
        message: event.dev
          ? `当前是开发模式，版本为 v${event.currentVersion}，不会连接远程更新源。`
          : `当前已是最新版本 v${event.currentVersion}。`,
      }
      break
    case 'progress':
      updateState.value = {
        kind: 'downloading',
        message: `正在下载更新 ${event.percent}%`,
        percent: event.percent,
        bytesPerSecond: event.bytesPerSecond,
        transferred: event.transferred,
        total: event.total,
      }
      break
    case 'downloaded':
      updateState.value = {
        kind: 'downloaded',
        message: `v${event.version} 已下载完成，可以安装并重启。`,
        version: event.version,
      }
      break
    case 'error':
      updateState.value = { kind: 'error', message: event.error }
      break
  }
}

async function checkUpdates(): Promise<void> {
  if (!desktop) {
    updateState.value = { kind: 'error', message: '当前环境不支持桌面更新检查。' }
    return
  }
  updateState.value = { kind: 'checking', message: '正在检查更新...' }
  try {
    await desktop.checkForUpdates()
  } catch (error) {
    updateState.value = { kind: 'error', message: error instanceof Error ? error.message : '检查更新失败' }
  }
}

async function downloadUpdate(): Promise<void> {
  if (!desktop) return
  try {
    await desktop.downloadUpdate()
  } catch (error) {
    updateState.value = { kind: 'error', message: error instanceof Error ? error.message : '下载更新失败' }
  }
}

async function installUpdate(): Promise<void> {
  if (!desktop) return
  await desktop.installUpdate()
}

async function openExternal(url: string): Promise<void> {
  if (!url) return
  if (desktop) {
    await desktop.openExternal(url)
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

function toggle(key: keyof AppSettings): void {
  const current = settingsForm[key]
  if (typeof current === 'boolean') {
    ;(settingsForm[key] as boolean) = !current
  }
}

async function save(): Promise<void> {
  await store.saveSettings({ ...settingsForm, cloudSync: false, syncStatus: 'disabled' })
  ui.showToast('设置已保存')
}

async function testDeepSeekConnection(): Promise<void> {
  if (!settingsForm.deepSeekApiKey.trim()) {
    ui.showToast('请先填写 DeepSeek API Key', 'danger')
    return
  }

  testingAi.value = true
  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      body: JSON.stringify({
        max_tokens: 80,
        messages: [
          { role: 'system', content: '只返回 JSON。' },
          { role: 'user', content: '返回 {"ok":true,"message":"connected"}' },
        ],
        model: settingsForm.deepSeekModel || 'deepseek-chat',
        response_format: { type: 'json_object' },
        stream: false,
        temperature: 0,
      }),
      headers: {
        Authorization: `Bearer ${settingsForm.deepSeekApiKey.trim()}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })

    if (!response.ok) {
      ui.showToast(`DeepSeek 测试失败：${response.status}`, 'danger')
      return
    }

    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const content = data.choices?.[0]?.message?.content ?? ''
    JSON.parse(content)
    ui.showToast('DeepSeek 连接测试成功', 'success')
  } catch (error) {
    ui.showToast(error instanceof Error ? `DeepSeek 测试失败：${error.message}` : 'DeepSeek 测试失败', 'danger')
  } finally {
    testingAi.value = false
  }
}

async function backupNow(): Promise<void> {
  downloadJson(`账单备份-${new Date().toISOString().slice(0, 10)}.json`, {
    settings: settingsForm,
    ...settingsPayload.value,
  })
  settingsForm.lastBackupAt = new Date().toISOString()
  await store.saveSettings({ ...settingsForm, cloudSync: false, syncStatus: 'disabled' })
  ui.showToast('本地备份已导出', 'success')
}

function exportData(): void {
  downloadJson(`记账数据-${new Date().toISOString().slice(0, 10)}.json`, {
    settings: settingsForm,
    ...settingsPayload.value,
  })
  ui.showToast('数据已导出', 'success')
}

function morePalette(): void {
  const nextColor = paletteCandidates.find((color) => !settingsForm.chartPalette.includes(color))
  if (!nextColor) {
    ui.showToast('可选图表配色已全部添加', 'info')
    return
  }
  settingsForm.chartPalette.push(nextColor)
}

function restoreDefault(): void {
  settingsForm.currency = 'CNY'
  settingsForm.decimalPlaces = 2
  settingsForm.thousandSeparator = true
  settingsForm.privacyMode = false
  settingsForm.aiParseEnabled = false
  settingsForm.aiParsePreferAi = false
  settingsForm.deepSeekApiKey = ''
  settingsForm.deepSeekModel = 'deepseek-chat'
  settingsForm.mergeDuplicate = false
  settingsForm.themeMode = 'light'
  settingsForm.defaultHomeView = '看板'
  settingsForm.pageSize = 20
  settingsForm.chartPalette = ['#2f6bff', '#22c55e', '#7c3aed', '#fb923c', '#f472b6']
  ui.showToast('已恢复默认设置', 'info')
}

function removePaletteColor(color: string): void {
  if (settingsForm.chartPalette.length <= 1) {
    ui.showToast('至少保留一种图表颜色', 'info')
    return
  }
  settingsForm.chartPalette = settingsForm.chartPalette.filter((item) => item !== color)
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function formatSpeed(bytesPerSecond = 0): string {
  if (bytesPerSecond <= 0) return '计算中'
  return `${formatBytes(bytesPerSecond)}/s`
}
</script>

<template>
  <div class="settings-page">
    <main class="settings-main">
      <header class="settings-head">
        <div>
          <h1>设置</h1>
          <p>只保留当前应用真正会生效的配置。</p>
        </div>
        <div class="settings-actions">
          <BaseButton variant="secondary" @click="restoreDefault">
            <RotateCcw :size="17" aria-hidden="true" />
            恢复默认
          </BaseButton>
          <BaseButton variant="primary" @click="save">保存设置</BaseButton>
        </div>
      </header>

      <section class="settings-card">
        <div class="section-title">
          <Package :size="20" aria-hidden="true" />
          <div>
            <h2>软件更新</h2>
            <p>查看当前版本，并在桌面版中检查、下载和安装新版本。</p>
          </div>
        </div>
        <div class="about-grid">
          <div>
            <span>当前版本</span>
            <strong>{{ appInfo ? `v${appInfo.version}` : '读取中...' }}</strong>
            <small>{{ appInfo?.isPackaged ? '已打包版本' : '开发模式' }}</small>
          </div>
          <div>
            <span>平台</span>
            <strong>{{ appInfo ? `${appInfo.platform} ${appInfo.arch}` : '读取中...' }}</strong>
            <small>{{ appInfo ? `App ID: ${appInfo.appId}` : '等待桌面端信息' }}</small>
          </div>
          <div>
            <span>运行环境</span>
            <strong>{{ appInfo ? `Electron ${appInfo.electronVersion}` : '读取中...' }}</strong>
            <small>{{ appInfo ? `Chrome ${appInfo.chromeVersion} · Node ${appInfo.nodeVersion}` : '等待桌面端信息' }}</small>
          </div>
          <div>
            <span>更新源</span>
            <strong>{{ appInfo?.updateFeed ?? '读取中...' }}</strong>
            <small>{{ appInfo?.repositoryUrl || '未配置仓库地址' }}</small>
          </div>
        </div>
        <div class="update-panel" :class="`update-${updateState.kind}`">
          <component :is="updateStatusIcon" :size="18" aria-hidden="true" />
          <div>
            <strong>{{ updateState.message }}</strong>
            <small v-if="updateState.kind === 'downloading'">
              {{ formatBytes(updateState.transferred ?? 0) }} / {{ formatBytes(updateState.total ?? 0) }} · {{ formatSpeed(updateState.bytesPerSecond) }}
            </small>
            <small v-else-if="updateState.kind === 'available' && updateState.version">新版本：v{{ updateState.version }}</small>
            <small v-else-if="updateState.kind === 'downloaded' && updateState.version">已准备安装：v{{ updateState.version }}</small>
          </div>
          <div class="update-actions">
            <BaseButton v-if="appInfo?.releasesUrl" variant="secondary" type="button" @click="openExternal(appInfo.releasesUrl)">
              <ExternalLink :size="16" aria-hidden="true" />
              Releases
            </BaseButton>
            <BaseButton :disabled="!canCheckUpdates" variant="secondary" type="button" @click="checkUpdates">
              <RefreshCcw :size="16" aria-hidden="true" />
              检查更新
            </BaseButton>
            <BaseButton v-if="updateState.kind === 'available'" variant="primary" type="button" @click="downloadUpdate">
              <Download :size="16" aria-hidden="true" />
              下载更新
            </BaseButton>
            <BaseButton v-if="updateState.kind === 'downloaded'" variant="primary" type="button" @click="installUpdate">
              <RotateCcw :size="16" aria-hidden="true" />
              安装并重启
            </BaseButton>
          </div>
          <div v-if="updateState.kind === 'downloading'" class="update-progress" aria-label="下载进度">
            <span :style="{ width: `${Math.max(2, updateState.percent ?? 0)}%` }" />
          </div>
          <pre v-if="updateState.kind === 'available' && updateState.releaseNotes" class="release-notes">{{ updateState.releaseNotes }}</pre>
        </div>
      </section>

      <section class="settings-card">
        <div class="section-title">
          <WalletCards :size="20" aria-hidden="true" />
          <div>
            <h2>记账默认值</h2>
            <p>影响极速记账、金额格式和重复账单处理。</p>
          </div>
        </div>
        <div class="settings-grid">
          <BaseSelect v-model="settingsForm.defaultAccountId" label="默认账户" :options="accountOptions" />
          <BaseSelect v-model="settingsForm.currency" label="默认货币" :options="currencyOptions" />
          <BaseSelect
            :model-value="String(settingsForm.decimalPlaces)"
            label="小数位数"
            :options="decimalOptions"
            @update:model-value="settingsForm.decimalPlaces = Number($event)"
          />
          <label class="switch-field">
            <span>千位分隔符</span>
            <small>示例：1,234.56</small>
            <button :class="{ active: settingsForm.thousandSeparator }" type="button" @click="toggle('thousandSeparator')" />
          </label>
          <label class="switch-field">
            <span>重复交易合并</span>
            <small>相同项目和金额会合并为一笔</small>
            <button :class="{ active: settingsForm.mergeDuplicate }" type="button" @click="toggle('mergeDuplicate')" />
          </label>
        </div>
      </section>

      <section class="settings-card">
        <div class="section-title">
          <EyeOff :size="20" aria-hidden="true" />
          <div>
            <h2>外观与隐私</h2>
            <p>控制主题、默认页面、明细分页和金额遮挡。</p>
          </div>
        </div>
        <div class="settings-grid">
          <div class="theme-field">
            <span class="field-label">主题模式</span>
            <div class="theme-options" role="radiogroup" aria-label="主题模式">
              <button
                class="theme-option theme-light"
                type="button"
                role="radio"
                :aria-checked="settingsForm.themeMode === 'light'"
                :class="{ active: settingsForm.themeMode === 'light' }"
                @click="settingsForm.themeMode = 'light'"
              >
                <span class="theme-option-head">
                  <Sun :size="18" aria-hidden="true" />
                  <b>浅色</b>
                  <i v-if="settingsForm.themeMode === 'light'">当前</i>
                </span>
                <span class="theme-preview" aria-hidden="true">
                  <span class="preview-sidebar" />
                  <span class="preview-main">
                    <span />
                    <span />
                    <span />
                  </span>
                </span>
              </button>
              <button
                class="theme-option theme-dark"
                type="button"
                role="radio"
                :aria-checked="settingsForm.themeMode === 'dark'"
                :class="{ active: settingsForm.themeMode === 'dark' }"
                @click="settingsForm.themeMode = 'dark'"
              >
                <span class="theme-option-head">
                  <Moon :size="18" aria-hidden="true" />
                  <b>深色</b>
                  <i v-if="settingsForm.themeMode === 'dark'">当前</i>
                </span>
                <span class="theme-preview" aria-hidden="true">
                  <span class="preview-sidebar" />
                  <span class="preview-main">
                    <span />
                    <span />
                    <span />
                  </span>
                </span>
              </button>
            </div>
          </div>
          <BaseSelect v-model="settingsForm.defaultHomeView" label="首页默认视图" :options="homeViewOptions" />
          <label class="native-select">
            <span class="field-label">每页显示条数</span>
            <select v-model.number="settingsForm.pageSize">
              <option :value="10">10 条</option>
              <option :value="20">20 条</option>
              <option :value="50">50 条</option>
            </select>
          </label>
          <label class="switch-field">
            <span>隐私模式</span>
            <small>隐藏金额和账户信息</small>
            <button :class="{ active: settingsForm.privacyMode }" type="button" @click="toggle('privacyMode')" />
          </label>
        </div>
        <div class="palette-field">
          <div class="palette-head">
            <span>
              <Palette :size="17" aria-hidden="true" />
              图表配色
            </span>
            <button type="button" @click="morePalette">添加颜色</button>
          </div>
          <div class="palette-list">
            <button
              v-for="color in settingsForm.chartPalette"
              :key="color"
              type="button"
              :style="{ background: color }"
              :aria-label="`移除颜色 ${color}`"
              @click="removePaletteColor(color)"
            />
          </div>
        </div>
      </section>

      <section class="settings-card">
        <div class="section-title">
          <Sparkles :size="20" aria-hidden="true" />
          <div>
            <h2>极速记账解析</h2>
            <p>本地规则会先拦截需复核语义；没有 API Key 时继续使用本地解析。</p>
          </div>
        </div>
        <div class="settings-grid ai-grid">
          <label class="switch-field">
            <span>AI 解析兜底</span>
            <small>仅在普通账单解析失败或低置信度时调用 DeepSeek</small>
            <button :class="{ active: settingsForm.aiParseEnabled }" type="button" @click="toggle('aiParseEnabled')" />
          </label>
          <label class="switch-field">
            <span>优先使用 AI</span>
            <small>转账、还款、退款等需复核内容不会自动保存</small>
            <button :class="{ active: settingsForm.aiParsePreferAi }" type="button" @click="toggle('aiParsePreferAi')" />
          </label>
          <BaseInput v-model="settingsForm.deepSeekApiKey" label="DeepSeek API Key" type="password" placeholder="sk-..." />
          <BaseSelect v-model="settingsForm.deepSeekModel" label="模型" :options="deepSeekModelOptions" />
          <BaseButton variant="secondary" :loading="testingAi" @click="testDeepSeekConnection">测试连接</BaseButton>
          <a href="https://platform.deepseek.com" rel="noreferrer" target="_blank">打开 DeepSeek 平台</a>
        </div>
      </section>

      <section class="settings-card">
        <div class="section-title">
          <DatabaseBackup :size="20" aria-hidden="true" />
          <div>
            <h2>本地数据</h2>
            <p>当前数据保存在本机浏览器数据库中，可随时导出 JSON 备份。</p>
          </div>
        </div>
        <div class="data-grid">
          <div>
            <span>占用空间</span>
            <strong>{{ storageText }}</strong>
          </div>
          <div>
            <span>账单记录</span>
            <strong>{{ store.allTransactions.length }} 笔</strong>
          </div>
          <div>
            <span>分类 / 账户</span>
            <strong>{{ store.activeCategories.length }} 个 / {{ store.activeAccounts.length }} 个</strong>
          </div>
          <BaseButton variant="secondary" @click="backupNow">
            <DatabaseBackup :size="17" aria-hidden="true" />
            备份
          </BaseButton>
          <BaseButton variant="secondary" @click="exportData">
            <Download :size="17" aria-hidden="true" />
            导出数据
          </BaseButton>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.settings-page {
  min-height: 0;
}

.settings-main {
  display: grid;
  min-height: 0;
  overflow: auto;
  gap: 12px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
  padding: clamp(14px, 1.8vh, 20px);
  box-shadow: var(--shadow-sm);
}

.settings-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 2px 0 4px;
}

.settings-head h1,
.section-title h2 {
  margin: 0;
  color: var(--text);
  letter-spacing: 0;
}

.settings-head h1 {
  font-size: 26px;
}

.settings-head p,
.section-title p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 13px;
}

.settings-actions {
  display: flex;
  flex: 0 0 auto;
  gap: 10px;
}

.settings-card {
  display: grid;
  gap: 14px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  padding: 16px;
  box-shadow: var(--shadow-xs);
}

.section-title {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.section-title svg {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--primary);
}

.section-title h2 {
  font-size: 16px;
}

.palette-head button,
.ai-grid a {
  border: 0;
  background: transparent;
  color: var(--primary);
  font-size: 13px;
  font-weight: 850;
}

.about-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.about-grid div {
  display: grid;
  min-width: 0;
  gap: 4px;
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  background: var(--surface-soft);
  padding: 11px 12px;
}

.about-grid span,
.about-grid small {
  overflow: hidden;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.about-grid strong {
  overflow: hidden;
  color: var(--text);
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.update-panel {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface-soft);
  padding: 12px;
}

.update-panel > svg {
  color: var(--primary);
}

.update-panel.update-checking > svg {
  animation: spin 0.8s linear infinite;
}

.update-panel.update-error > svg {
  color: var(--danger);
}

.update-panel.update-available > svg,
.update-panel.update-downloaded > svg,
.update-panel.update-not-available > svg {
  color: var(--success);
}

.update-panel strong,
.update-panel small {
  display: block;
}

.update-panel strong {
  color: var(--text);
  font-size: 13px;
}

.update-panel small {
  margin-top: 4px;
  color: var(--text-muted);
  font-size: 12px;
}

.update-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.update-progress {
  overflow: hidden;
  grid-column: 1 / -1;
  height: 7px;
  border-radius: 999px;
  background: var(--line-soft);
}

.update-progress span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--primary);
  transition: width 0.16s ease;
}

.release-notes {
  overflow: auto;
  grid-column: 1 / -1;
  max-height: 140px;
  margin: 0;
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  background: var(--surface);
  color: var(--text-secondary);
  padding: 10px;
  font: inherit;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  align-items: end;
}

.ai-grid {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.switch-field,
.native-select,
.theme-field {
  display: grid;
  gap: 6px;
}

.switch-field span,
.native-select span,
.theme-field > span {
  color: var(--text);
  font-size: 13px;
  font-weight: 750;
}

.switch-field small {
  min-height: 18px;
  color: var(--text-muted);
  font-size: 12px;
}

.switch-field button {
  position: relative;
  width: 36px;
  height: 20px;
  border: 0;
  border-radius: 999px;
  background: #c5ccd8;
}

.switch-field button::after {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: #fff;
  content: "";
}

.switch-field button.active {
  background: var(--primary);
}

.switch-field button.active::after {
  left: 19px;
}

.native-select select {
  min-height: 38px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text);
  padding: 0 10px;
}

.theme-field {
  grid-column: span 2;
}

.theme-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.theme-option {
  display: grid;
  gap: 10px;
  min-height: 112px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--text);
  padding: 12px;
  text-align: left;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.theme-option:hover {
  border-color: var(--line-strong);
  background: var(--surface-soft);
  transform: translateY(-1px);
}

.theme-option.active {
  border-color: var(--primary);
  background: var(--primary-tint);
  box-shadow: var(--focus-ring);
}

.theme-option-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.theme-option-head svg {
  color: var(--primary);
}

.theme-option-head b {
  color: var(--text);
  font-size: 14px;
}

.theme-option-head i {
  margin-left: auto;
  border-radius: 999px;
  background: var(--primary);
  color: #fff;
  padding: 3px 7px;
  font-style: normal;
  font-size: 11px;
  font-weight: 850;
}

.theme-preview {
  overflow: hidden;
  display: grid;
  height: 54px;
  grid-template-columns: 34px 1fr;
  border: 1px solid var(--line);
  border-radius: 10px;
}

.preview-sidebar {
  border-right: 1px solid rgba(47, 107, 255, 0.12);
}

.preview-main {
  display: grid;
  gap: 5px;
  padding: 8px;
}

.preview-main span {
  border-radius: 999px;
}

.preview-main span:first-child {
  width: 50%;
  height: 8px;
}

.preview-main span:nth-child(2),
.preview-main span:nth-child(3) {
  height: 12px;
}

.theme-light .theme-preview {
  background: #f7f9fd;
}

.theme-light .preview-sidebar {
  background: #ffffff;
}

.theme-light .preview-main span:first-child {
  background: #172033;
}

.theme-light .preview-main span:nth-child(2) {
  background: #ffffff;
}

.theme-light .preview-main span:nth-child(3) {
  background: #dfe8ff;
}

.theme-dark .theme-preview {
  background: #0f1724;
}

.theme-dark .preview-sidebar {
  background: #101827;
}

.theme-dark .preview-main span:first-child {
  background: #f5f7fb;
}

.theme-dark .preview-main span:nth-child(2) {
  background: #202a3d;
}

.theme-dark .preview-main span:nth-child(3) {
  background: rgba(121, 167, 255, 0.22);
}

.palette-field {
  display: grid;
  gap: 10px;
  border-top: 1px solid var(--line-soft);
  padding-top: 14px;
}

.palette-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.palette-head span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--text);
  font-size: 13px;
  font-weight: 850;
}

.palette-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.palette-list button {
  width: 28px;
  height: 28px;
  border: 3px solid var(--surface);
  border-radius: 999px;
  box-shadow: 0 0 0 1px var(--line);
}

.ai-grid :deep(.field) {
  gap: 6px;
}

.ai-grid :deep(.control) {
  min-height: 38px;
}

.ai-grid a {
  align-self: center;
  text-decoration: none;
}

.data-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto auto;
  gap: 12px;
  align-items: center;
}

.data-grid div {
  display: grid;
  gap: 4px;
  min-height: 54px;
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  background: var(--surface-soft);
  padding: 10px 12px;
}

.data-grid span {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
}

.data-grid strong {
  color: var(--text);
  font-size: 15px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1180px) {
  .settings-head,
  .settings-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .about-grid,
  .settings-grid,
  .ai-grid,
  .data-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .theme-field {
    grid-column: 1 / -1;
  }
}

@media (max-width: 720px) {
  .settings-main {
    padding: 14px;
  }

  .about-grid,
  .settings-grid,
  .ai-grid,
  .data-grid {
    grid-template-columns: 1fr;
  }

  .settings-actions {
    width: 100%;
  }

  .theme-options {
    grid-template-columns: 1fr;
  }

  .update-panel {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .update-actions {
    grid-column: 1 / -1;
    justify-content: flex-start;
  }
}
</style>
