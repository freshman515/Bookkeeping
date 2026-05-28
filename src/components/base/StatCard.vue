<script setup lang="ts">
defineProps<{
  label: string
  value: string
  tone?: 'default' | 'expense' | 'income' | 'warning'
  hint?: string
}>()
</script>

<template>
  <section class="stat-card" :class="tone ? `stat-${tone}` : 'stat-default'">
    <span>{{ label }}</span>
    <strong>{{ value }}</strong>
    <small v-if="hint">{{ hint }}</small>
  </section>
</template>

<style scoped>
.stat-card {
  position: relative;
  overflow: hidden;
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.88)),
    var(--surface);
  padding: 17px;
  box-shadow: var(--shadow-sm);
}

.stat-card::after {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: var(--primary-soft);
  content: "";
  opacity: 0.45;
}

.stat-card span {
  display: block;
  color: var(--text-muted);
  font-size: 13px;
}

.stat-card strong {
  display: block;
  margin-top: 10px;
  overflow-wrap: anywhere;
  font-size: 24px;
  line-height: 1.15;
}

.stat-card small {
  display: block;
  margin-top: 7px;
  color: var(--text-soft);
  font-size: 12px;
}

.stat-expense::after {
  background: var(--danger-soft);
}

.stat-income::after {
  background: var(--success-soft);
}

.stat-warning::after {
  background: var(--warning-soft);
}

.stat-expense strong {
  color: var(--danger);
}

.stat-income strong {
  color: var(--success);
}

.stat-warning strong {
  color: var(--warning);
}
</style>
