<script setup lang="ts">
import {
  Briefcase,
  BusFront,
  Home,
  Pill,
  ReceiptText,
  Repeat2,
  Shirt,
  ShoppingBag,
  Utensils,
  Wallet,
} from 'lucide-vue-next'
import type { Category } from '../../types/category'

defineProps<{
  categories: Category[]
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  custom: []
}>()

function categoryIcon(icon: string) {
  return {
    bus: BusFront,
    coins: Wallet,
    home: Home,
    pill: Pill,
    receipt: ReceiptText,
    repeat: Repeat2,
    shirt: Shirt,
    'shopping-bag': ShoppingBag,
    utensils: Utensils,
    wallet: Wallet,
  }[icon] ?? Briefcase
}
</script>

<template>
  <div class="quick-picker">
    <div class="picker-head">
      <span>选择分类</span>
      <button type="button" @click="emit('custom')">自定义</button>
    </div>
    <div class="quick-options">
      <button
        v-for="category in categories"
        :key="category.id"
        class="quick-option"
        :class="{ active: modelValue === category.id }"
        :style="{ '--option-color': category.color }"
        :aria-pressed="modelValue === category.id"
        type="button"
        @click="emit('update:modelValue', category.id)"
      >
        <span class="icon-box">
          <component :is="categoryIcon(category.icon)" :size="28" aria-hidden="true" />
        </span>
        <span>{{ category.name }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.quick-picker {
  display: grid;
  gap: 7px;
}

.picker-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.picker-head span {
  color: var(--text);
  font-size: 14px;
  font-weight: 850;
}

.picker-head button {
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 800;
}

.quick-options {
  display: grid;
  grid-auto-columns: clamp(52px, 4.7vw, 62px);
  grid-auto-flow: column;
  gap: 7px;
  overflow-x: auto;
  padding: 4px 2px 5px;
}

.quick-option {
  position: relative;
  display: grid;
  min-height: clamp(54px, 6.6vh, 64px);
  align-items: center;
  justify-items: center;
  gap: 4px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 6px 5px;
  font-weight: 750;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.quick-option:hover {
  border-color: color-mix(in srgb, var(--option-color) 44%, var(--line-strong));
  color: var(--text);
  transform: translateY(-1px);
}

.quick-option.active {
  border-color: var(--primary);
  background: var(--surface);
  color: var(--text);
  box-shadow:
    inset 0 0 0 1px rgba(47, 107, 255, 0.18),
    0 14px 26px rgba(47, 107, 255, 0.15);
  transform: translateY(-1px);
}

.icon-box {
  display: grid;
  width: clamp(28px, 3.9vh, 34px);
  height: clamp(28px, 3.9vh, 34px);
  place-items: center;
  border-radius: 11px;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--option-color) 18%, var(--surface)), color-mix(in srgb, var(--surface) 72%, transparent)),
    color-mix(in srgb, var(--option-color) 10%, var(--surface-soft));
  color: color-mix(in srgb, var(--option-color) 88%, var(--primary));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--surface) 76%, transparent);
}

.quick-option.active .icon-box {
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--option-color) 24%, var(--surface)), color-mix(in srgb, var(--surface) 78%, transparent)),
    color-mix(in srgb, var(--option-color) 14%, var(--surface-soft));
}

.quick-option > span:last-child {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
}
</style>
