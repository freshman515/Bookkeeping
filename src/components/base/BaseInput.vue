<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    id?: string
    label?: string
    modelValue: string | number
    type?: string
    placeholder?: string
    error?: string
    min?: string | number
    max?: string | number
    step?: string | number
    maxlength?: string | number
  }>(),
  {
    id: undefined,
    label: '',
    type: 'text',
    placeholder: '',
    error: '',
    min: undefined,
    max: undefined,
    step: undefined,
    maxlength: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
  enter: []
}>()

function updateValue(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  emit('update:modelValue', props.type === 'number' ? Number(value) : value)
}
</script>

<template>
  <label class="field" :for="id">
    <span v-if="label" class="field-label">{{ label }}</span>
    <input
      :id="id"
      class="control"
      :class="{ invalid: error }"
      :maxlength="maxlength"
      :max="max"
      :min="min"
      :placeholder="placeholder"
      :step="step"
      :type="type"
      :value="modelValue"
      @input="updateValue"
      @keydown.enter="emit('enter')"
    />
    <small v-if="error" class="field-error">{{ error }}</small>
  </label>
</template>

<style scoped>
.invalid {
  border-color: var(--danger);
}

.field-error {
  color: var(--danger);
  font-size: 12px;
}
</style>
