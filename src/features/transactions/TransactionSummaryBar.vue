<script setup lang="ts">
import { computed } from 'vue'
import type { Transaction } from '../../types/transaction'
import { getTotals } from '../../services/analytics/summary'
import { formatMoney } from '../../utils/money'

const props = defineProps<{
  transactions: Transaction[]
}>()

const totals = computed(() => getTotals(props.transactions))
</script>

<template>
  <section class="summary-bar" aria-label="筛选结果汇总">
    <div>
      <span>笔数</span>
      <strong>{{ transactions.length }} 笔</strong>
    </div>
    <div>
      <span>支出</span>
      <strong class="amount-expense">{{ formatMoney(totals.expense) }}</strong>
    </div>
    <div>
      <span>收入</span>
      <strong class="amount-income">{{ formatMoney(totals.income) }}</strong>
    </div>
    <div>
      <span>还款</span>
      <strong class="amount-warning">{{ formatMoney(totals.repayment) }}</strong>
    </div>
    <div>
      <span>净流入</span>
      <strong :class="totals.net >= 0 ? 'amount-income' : 'amount-expense'">
        {{ formatMoney(totals.net) }}
      </strong>
    </div>
  </section>
</template>

<style scoped>
.summary-bar {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.summary-bar div {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface);
  padding: 9px 10px;
  box-shadow: var(--shadow-sm);
}

.summary-bar span {
  display: block;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.summary-bar strong {
  display: block;
  margin-top: 4px;
  overflow-wrap: anywhere;
  font-size: 15px;
}

.amount-warning {
  color: var(--warning);
}

@media (max-width: 980px) {
  .summary-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .summary-bar {
    grid-template-columns: 1fr;
  }
}
</style>
