<script setup lang="ts">
defineProps<{
  label?: string
  modelValue: string
  options: Array<{ label: string; value: string }>
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <div class="segmented-wrap">
    <span v-if="label" class="field-label">{{ label }}</span>
    <div class="segmented" role="radiogroup" :aria-label="label">
      <button
        v-for="option in options"
        :key="option.value"
        class="segment"
        :class="{ active: modelValue === option.value }"
        role="radio"
        type="button"
        :aria-checked="modelValue === option.value"
        @click="emit('update:modelValue', option.value)"
      >
        {{ option.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.segmented-wrap {
  display: grid;
  gap: 7px;
}

.segmented {
  display: inline-grid;
  grid-auto-columns: 1fr;
  grid-auto-flow: column;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: linear-gradient(180deg, var(--surface), var(--bg-muted));
  padding: 4px;
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.02);
}

.segment {
  position: relative;
  min-height: 34px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  font-weight: 750;
  transition:
    background 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.segment:hover {
  color: var(--text);
}

.segment.active {
  background: linear-gradient(180deg, var(--primary), var(--primary-strong));
  color: #fff;
  box-shadow:
    0 8px 18px rgba(15, 118, 110, 0.22),
    inset 0 0 0 1px rgba(255, 255, 255, 0.18);
  transform: translateY(-1px);
}

.segment.active::after {
  position: absolute;
  right: 8px;
  bottom: 7px;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  content: '';
}
</style>
