<script setup lang="ts">
import { CheckCircle2, Info, X, XCircle } from 'lucide-vue-next'
import { useUiStore, type ToastTone } from '../../stores/uiStore'

const ui = useUiStore()

function iconForTone(tone: ToastTone) {
  return {
    success: CheckCircle2,
    danger: XCircle,
    info: Info,
  }[tone]
}
</script>

<template>
  <div class="toast-region" aria-live="polite" aria-relevant="additions removals">
    <div v-for="toast in ui.toasts" :key="toast.id" class="toast" :class="`toast-${toast.tone}`">
      <component :is="iconForTone(toast.tone)" :size="18" aria-hidden="true" />
      <span>{{ toast.message }}</span>
      <button type="button" aria-label="关闭提示" @click="ui.dismissToast(toast.id)">
        <X :size="15" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast-region {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 1200;
  display: grid;
  width: min(360px, calc(100vw - 28px));
  gap: 10px;
  align-content: end;
}

.toast {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.98);
  padding: 12px 12px;
  box-shadow: var(--shadow-md);
}

.toast span {
  font-size: 14px;
  font-weight: 700;
}

.toast button {
  display: grid;
  width: 26px;
  height: 26px;
  place-items: center;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
}

.toast-success {
  color: var(--success);
}

.toast-danger {
  color: var(--danger);
}

.toast-info {
  color: var(--info);
}

@media (max-width: 680px) {
  .toast-region {
    right: 14px;
    bottom: 14px;
    left: 14px;
    width: auto;
  }
}
</style>
