<script setup lang="ts">
import BaseButton from '../base/BaseButton.vue'
import { useUiStore } from '../../stores/uiStore'

const ui = useUiStore()
</script>

<template>
  <Teleport to="body">
    <div v-if="ui.activeConfirm.open" class="modal-backdrop" role="presentation">
      <section class="modal" role="dialog" aria-modal="true" :aria-label="ui.activeConfirm.title">
        <h2>{{ ui.activeConfirm.title }}</h2>
        <p>{{ ui.activeConfirm.message }}</p>
        <div class="modal-actions">
          <BaseButton variant="secondary" @click="ui.resolveConfirm(false)">
            {{ ui.activeConfirm.cancelText }}
          </BaseButton>
          <BaseButton :variant="ui.activeConfirm.tone === 'danger' ? 'danger' : 'primary'" @click="ui.resolveConfirm(true)">
            {{ ui.activeConfirm.confirmText }}
          </BaseButton>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.32);
  padding: 20px;
}

.modal {
  width: min(420px, 100%);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface);
  padding: 20px;
  box-shadow: var(--shadow-md);
}

.modal h2 {
  margin: 0;
  font-size: 18px;
}

.modal p {
  margin: 12px 0 0;
  color: var(--text-muted);
  line-height: 1.7;
  white-space: pre-line;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}
</style>
