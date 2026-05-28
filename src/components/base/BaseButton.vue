<script setup lang="ts">
withDefaults(
  defineProps<{
    type?: 'button' | 'submit'
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    loading?: boolean
    disabled?: boolean
  }>(),
  {
    type: 'button',
    variant: 'secondary',
    size: 'md',
    loading: false,
    disabled: false,
  },
)
</script>

<template>
  <button class="button" :class="[`button-${variant}`, `button-${size}`]" :type="type" :disabled="disabled || loading">
    <span v-if="loading" class="spinner" aria-hidden="true" />
    <slot />
  </button>
</template>

<style scoped>
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  font-weight: 700;
  line-height: 1;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    transform 0.16s ease;
}

.button-sm {
  min-height: 32px;
  padding: 0 10px;
  font-size: 13px;
}

.button-md {
  min-height: 38px;
  padding: 0 14px;
  font-size: 14px;
}

.button-lg {
  min-height: 44px;
  padding: 0 18px;
  font-size: 15px;
}

.button:not(:disabled):hover {
  transform: translateY(-1px);
}

.button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.button-primary {
  background: var(--primary);
  color: #fff;
  box-shadow: 0 8px 22px rgba(15, 118, 110, 0.18);
}

.button-primary:not(:disabled):hover {
  background: var(--primary-strong);
}

.button-secondary {
  border-color: var(--line);
  background: var(--surface);
  color: var(--text);
}

.button-secondary:not(:disabled):hover {
  border-color: var(--line-strong);
  background: var(--surface-soft);
}

.button-danger {
  background: var(--danger-soft);
  color: var(--danger);
}

.button-danger:not(:disabled):hover {
  border-color: rgba(220, 38, 38, 0.22);
  background: #fecaca;
}

.button-ghost {
  background: transparent;
  color: var(--text-muted);
}

.button-ghost:not(:disabled):hover {
  background: var(--surface-soft);
  color: var(--text);
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 999px;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
