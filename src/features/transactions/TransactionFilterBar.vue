<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-vue-next'
import BaseButton from '../../components/base/BaseButton.vue'
import BaseSelect from '../../components/base/BaseSelect.vue'
import type { TransactionFilters } from '../../types/transaction'

const props = defineProps<{
  accountOptions: Array<{ label: string; value: string }>
  categoryOptions: Array<{ label: string; value: string }>
  filters: TransactionFilters
  showClear: boolean
  tagOptions: Array<{ label: string; value: string }>
  typeOptions: Array<{ label: string; value: string }>
}>()

const emit = defineEmits<{
  change: [filters: Partial<TransactionFilters>]
  clear: []
}>()

const draftFilters = reactive<TransactionFilters>({ ...props.filters })
const advancedOpen = ref(false)
let keywordTimer = 0
let syncingFromProps = false

const activeAdvancedCount = computed(() =>
  [
    draftFilters.accountId,
    draftFilters.categoryId,
    draftFilters.tagId,
    draftFilters.minAmount,
    draftFilters.maxAmount,
  ].filter(Boolean).length,
)

watch(
  () => props.filters,
  (filters) => {
    syncingFromProps = true
    Object.assign(draftFilters, filters)
    queueMicrotask(() => {
      syncingFromProps = false
    })
  },
  { deep: true },
)

watch(
  () => draftFilters.keyword,
  (keyword) => {
    if (syncingFromProps) return
    window.clearTimeout(keywordTimer)
    keywordTimer = window.setTimeout(() => {
      emit('change', { keyword })
    }, 260)
  },
)

watch(
  () =>
    [
      draftFilters.type,
      draftFilters.categoryId,
      draftFilters.accountId,
      draftFilters.tagId,
      draftFilters.status,
      draftFilters.minAmount,
      draftFilters.maxAmount,
      draftFilters.startDate,
      draftFilters.endDate,
    ] as const,
  ([type, categoryId, accountId, tagId, status, minAmount, maxAmount, startDate, endDate]) => {
    if (syncingFromProps) return
    emit('change', { type, categoryId, accountId, tagId, status, minAmount, maxAmount, startDate, endDate })
  },
)

function setType(type: TransactionFilters['type']): void {
  draftFilters.type = type
}
</script>

<template>
  <div class="filter-content">
    <div class="filter-primary" :class="{ 'without-clear': !showClear }">
      <label class="search-field">
        <Search :size="18" aria-hidden="true" />
        <input v-model="draftFilters.keyword" placeholder="搜索账单，例如 午饭、地铁、招商银行" type="search" />
      </label>
      <label class="field type-field">
        <span class="type-tabs" role="group" aria-label="账单类型">
          <button
            v-for="option in typeOptions"
            :key="option.value"
            type="button"
            :class="{ active: draftFilters.type === option.value }"
            @click="setType(option.value as TransactionFilters['type'])"
          >
            {{ option.label }}
          </button>
        </span>
      </label>
      <button class="advanced-toggle" type="button" @click="advancedOpen = !advancedOpen">
        <SlidersHorizontal :size="17" aria-hidden="true" />
        高级筛选
        <b v-if="activeAdvancedCount">{{ activeAdvancedCount }}</b>
        <ChevronDown :class="{ open: advancedOpen }" :size="16" aria-hidden="true" />
      </button>
      <button v-if="showClear" class="clear-button" type="button" @click="emit('clear')">
        <X :size="16" aria-hidden="true" />
        清空筛选
      </button>
    </div>

    <div v-if="advancedOpen" class="filter-grid">
      <label class="field range-field date-range">
        <span class="field-label">日期范围</span>
        <span class="range-control">
          <input v-model="draftFilters.startDate" aria-label="开始日期" type="date" />
          <i aria-hidden="true">~</i>
          <input v-model="draftFilters.endDate" aria-label="结束日期" type="date" />
        </span>
      </label>
      <BaseSelect v-model="draftFilters.accountId" label="账户" :options="accountOptions" />
      <BaseSelect v-model="draftFilters.categoryId" label="分类" :options="categoryOptions" />
      <BaseSelect v-model="draftFilters.tagId" label="标签" :options="tagOptions" />
      <label class="field range-field amount-range">
        <span class="field-label">金额范围</span>
        <span class="range-control">
          <input v-model="draftFilters.minAmount" aria-label="最小金额" inputmode="decimal" placeholder="最小金额" type="number" />
          <i aria-hidden="true">~</i>
          <input v-model="draftFilters.maxAmount" aria-label="最大金额" inputmode="decimal" placeholder="最大金额" type="number" />
        </span>
      </label>
      <div class="filter-actions">
        <BaseButton variant="secondary" @click="emit('clear')">重置</BaseButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filter-content {
  display: grid;
  gap: 10px;
}

.filter-primary {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(340px, 0.65fr) auto auto;
  gap: 10px;
  align-items: center;
}

.filter-primary.without-clear {
  grid-template-columns: minmax(280px, 1fr) minmax(340px, 0.65fr) auto;
}

.filter-grid {
  display: grid;
  grid-template-columns: minmax(240px, 1.2fr) repeat(3, minmax(150px, 0.75fr)) minmax(200px, 1fr) auto;
  gap: 10px;
  align-items: end;
  border-top: 1px solid var(--line-soft);
  padding-top: 10px;
}

.filter-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.filter-grid :deep(.field) {
  gap: 4px;
}

.filter-grid :deep(.field-label),
.field-label {
  font-size: 12px;
}

.filter-grid :deep(.control),
.range-control,
.type-tabs {
  min-height: 32px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: var(--surface);
}

.range-field,
.type-field {
  display: grid;
  gap: 4px;
}

.search-field {
  display: flex;
  min-width: 0;
  min-height: 40px;
  align-items: center;
  gap: 9px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface-soft);
  padding: 0 12px;
  color: var(--text-muted);
}

.range-control {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 9px;
  color: var(--text-muted);
}

.range-control input,
.search-field input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 12px;
  font-weight: 750;
}

.range-control input::placeholder,
.search-field input::placeholder {
  color: var(--text-soft);
}

.range-control i {
  color: var(--text-muted);
  font-style: normal;
  font-weight: 800;
}

.type-tabs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  overflow: hidden;
  padding: 2px;
  min-height: 40px;
  background: var(--surface-soft);
}

.type-tabs button {
  min-width: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 850;
}

.type-tabs button.active {
  background: var(--primary-tint);
  color: var(--primary);
  box-shadow: inset 0 0 0 1px rgba(47, 107, 255, 0.45);
}

.filter-grid :deep(.control) {
  padding: 0 9px;
  border-color: var(--line);
}

.filter-actions :deep(.button) {
  min-height: 32px;
  width: 100%;
}

.advanced-toggle,
.clear-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 0 12px;
  font-size: 13px;
  font-weight: 850;
  white-space: nowrap;
}

.advanced-toggle b {
  display: grid;
  min-width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 999px;
  background: var(--primary);
  color: #fff;
  font-size: 11px;
}

.advanced-toggle svg:last-child {
  transition: transform 0.16s ease;
}

.advanced-toggle svg.open {
  transform: rotate(180deg);
}

.date-range {
  min-width: 220px;
}

.amount-range {
  min-width: 200px;
}

.search-field {
  min-width: 220px;
}

@media (max-width: 1080px) {
  .filter-primary,
  .filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .date-range,
  .search-field {
    min-width: 0;
  }
}

@media (max-width: 680px) {
  .filter-primary,
  .filter-grid {
    grid-template-columns: 1fr;
  }

  .date-range,
  .amount-range,
  .search-field {
    min-width: 0;
  }
}
</style>
