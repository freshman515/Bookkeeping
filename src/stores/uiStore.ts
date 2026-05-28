import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export type ToastTone = 'success' | 'danger' | 'info'

export interface ToastMessage {
  id: string
  tone: ToastTone
  message: string
}

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  tone?: 'danger' | 'primary'
}

interface ConfirmState extends Required<ConfirmOptions> {
  open: boolean
  resolve?: (value: boolean) => void
}

export const useUiStore = defineStore('ui', () => {
  const toasts = ref<ToastMessage[]>([])
  const profileMenuOpen = ref(false)
  const notificationOpen = ref(false)
  const notificationsRead = ref(window.localStorage.getItem('bookkeeping.notificationsRead') === 'true')
  const notificationTotal = ref(3)
  const sidebarCollapsed = ref(false)
  const confirmState = ref<ConfirmState>({
    open: false,
    title: '',
    message: '',
    confirmText: '确认',
    cancelText: '取消',
    tone: 'primary',
  })

  const activeConfirm = computed(() => confirmState.value)
  const notificationUnreadCount = computed(() => (notificationsRead.value ? 0 : notificationTotal.value))

  function showToast(message: string, tone: ToastTone = 'success'): void {
    const toast: ToastMessage = {
      id: `toast_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      tone,
      message,
    }
    toasts.value.push(toast)
    window.setTimeout(() => {
      dismissToast(toast.id)
    }, 2600)
  }

  function dismissToast(id: string): void {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
      confirmState.value = {
        open: true,
        title: options.title,
        message: options.message,
        confirmText: options.confirmText ?? '确认',
        cancelText: options.cancelText ?? '取消',
        tone: options.tone ?? 'primary',
        resolve,
      }
    })
  }

  function resolveConfirm(value: boolean): void {
    confirmState.value.resolve?.(value)
    confirmState.value = {
      open: false,
      title: '',
      message: '',
      confirmText: '确认',
      cancelText: '取消',
      tone: 'primary',
    }
  }

  function toggleProfileMenu(): void {
    profileMenuOpen.value = !profileMenuOpen.value
    if (profileMenuOpen.value) notificationOpen.value = false
  }

  function closeProfileMenu(): void {
    profileMenuOpen.value = false
  }

  function toggleNotifications(): void {
    notificationOpen.value = !notificationOpen.value
    if (notificationOpen.value) profileMenuOpen.value = false
  }

  function closeNotifications(): void {
    notificationOpen.value = false
  }

  function markNotificationsRead(): void {
    notificationsRead.value = true
    window.localStorage.setItem('bookkeeping.notificationsRead', 'true')
  }

  function setNotificationTotal(total: number): void {
    notificationTotal.value = Math.max(0, total)
  }

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  return {
    activeConfirm,
    closeNotifications,
    closeProfileMenu,
    confirm,
    dismissToast,
    markNotificationsRead,
    notificationOpen,
    notificationTotal,
    notificationUnreadCount,
    notificationsRead,
    profileMenuOpen,
    resolveConfirm,
    sidebarCollapsed,
    setNotificationTotal,
    showToast,
    toggleNotifications,
    toggleProfileMenu,
    toggleSidebar,
    toasts,
  }
})
