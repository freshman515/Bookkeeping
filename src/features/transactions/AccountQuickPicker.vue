<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import type { Account } from '../../types/account'

defineProps<{
  accounts: Account[]
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <div class="quick-picker">
    <span class="field-label">账户</span>
    <div class="quick-options">
      <button
        v-for="account in accounts"
        :key="account.id"
        class="quick-option"
        :class="{ active: modelValue === account.id }"
        :style="{ '--option-color': account.color }"
        :aria-pressed="modelValue === account.id"
        type="button"
        @click="emit('update:modelValue', account.id)"
      >
        <span class="color-dot" :style="{ backgroundColor: account.color }" />
        <span>{{ account.name }}</span>
        <Check v-if="modelValue === account.id" class="check-icon" :size="15" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.quick-picker {
  display: grid;
  gap: 9px;
}

.quick-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.quick-option {
  position: relative;
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 7px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 0 12px;
  font-weight: 750;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.quick-option:hover {
  border-color: var(--line-strong);
  color: var(--text);
  transform: translateY(-1px);
}

.quick-option.active {
  border-color: color-mix(in srgb, var(--option-color) 52%, var(--primary));
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--option-color) 16%, transparent), color-mix(in srgb, var(--surface) 92%, transparent)),
    var(--primary-tint);
  color: var(--text);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--option-color) 32%, transparent),
    0 8px 18px color-mix(in srgb, var(--option-color) 18%, transparent);
  transform: translateY(-1px);
}

.color-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--surface) 90%, transparent);
}

.quick-option.active .color-dot {
  width: 11px;
  height: 11px;
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--option-color) 16%, transparent),
    0 0 0 1px var(--surface) inset;
}

.check-icon {
  margin-left: 1px;
  color: color-mix(in srgb, var(--option-color) 78%, var(--primary-strong));
  stroke-width: 3;
}
</style>
