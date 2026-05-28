<script setup lang="ts">
import { Copy, Edit3, Trash2 } from 'lucide-vue-next'
import BaseButton from '../base/BaseButton.vue'
import EmptyState from '../base/EmptyState.vue'
import type { Transaction } from '../../types/transaction'
import { formatDateLabel } from '../../utils/date'
import { formatMoney } from '../../utils/money'

defineProps<{
  transactions: Transaction[]
  highlightedId?: string
}>()

const emit = defineEmits<{
  copy: [transaction: Transaction]
  edit: [transaction: Transaction]
  remove: [transaction: Transaction]
}>()

function typeLabel(type: Transaction['type']): string {
  return {
    expense: '消费',
    income: '收入',
    repayment: '还款',
    transfer: '转账',
  }[type]
}
</script>

<template>
  <EmptyState
    v-if="transactions.length === 0"
    title="还没有账单"
    description="先添加第一笔账单，表格和图表会自动更新。"
  />
  <div v-else class="table-wrap">
    <table class="transaction-table">
      <thead>
        <tr>
          <th>日期</th>
          <th>类型</th>
          <th>分类</th>
          <th>项目</th>
          <th class="number">金额</th>
          <th>账户</th>
          <th>备注</th>
          <th class="actions">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="transaction in transactions"
          :key="transaction.id"
          :class="{ highlighted: highlightedId === transaction.id }"
        >
          <td>
            <span class="date-full">{{ transaction.date }}</span>
            <span class="date-short">{{ formatDateLabel(transaction.date) }}</span>
          </td>
          <td>
            <span class="type-pill" :class="`type-${transaction.type}`">{{ typeLabel(transaction.type) }}</span>
          </td>
          <td>{{ transaction.categoryName }}</td>
          <td class="item-cell">{{ transaction.item }}</td>
          <td class="number" :class="transaction.type === 'income' ? 'amount-income' : 'amount-expense'">
            {{ formatMoney(transaction.amount) }}
          </td>
          <td>{{ transaction.accountName }}</td>
          <td class="note-cell">{{ transaction.note || '-' }}</td>
          <td class="actions">
            <BaseButton variant="ghost" @click="emit('copy', transaction)">
              <Copy :size="16" aria-hidden="true" />
              复制
            </BaseButton>
            <BaseButton variant="ghost" @click="emit('edit', transaction)">
              <Edit3 :size="16" aria-hidden="true" />
              编辑
            </BaseButton>
            <BaseButton variant="danger" @click="emit('remove', transaction)">
              <Trash2 :size="16" aria-hidden="true" />
              删除
            </BaseButton>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-wrap {
  max-width: 100%;
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface);
}

.transaction-table {
  width: 100%;
  min-width: 880px;
  border-collapse: collapse;
  background: var(--surface);
}

th,
td {
  border-bottom: 1px solid var(--line);
  padding: 12px 13px;
  text-align: left;
  vertical-align: middle;
  white-space: nowrap;
}

th {
  background: var(--surface-soft);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 800;
}

tr:last-child td {
  border-bottom: 0;
}

tbody tr {
  transition: background 0.14s ease;
}

tbody tr:hover {
  background: var(--primary-tint);
}

tbody tr.highlighted {
  animation: highlight-row 1.8s ease;
}

.number {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.item-cell {
  min-width: 140px;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.note-cell {
  max-width: 180px;
  overflow: hidden;
  color: var(--text-muted);
  text-overflow: ellipsis;
}

.actions {
  width: 250px;
  text-align: right;
}

td.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@keyframes highlight-row {
  0%,
  70% {
    background: var(--primary-tint);
  }

  100% {
    background: transparent;
  }
}

.type-pill {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 800;
}

.type-expense {
  background: var(--danger-soft);
  color: var(--danger);
}

.type-income {
  background: var(--success-soft);
  color: var(--success);
}

.type-repayment {
  background: var(--warning-soft);
  color: var(--warning);
}

.type-transfer {
  background: var(--surface-strong);
  color: var(--text-muted);
}

.date-short {
  display: none;
}

@media (max-width: 720px) {
  .transaction-table {
    min-width: 760px;
  }

  .date-full {
    display: none;
  }

  .date-short {
    display: inline;
  }
}
</style>
