<script setup lang="ts">
const value = defineModel<number>({ required: true })
withDefaults(
  defineProps<{
    name: string
    min: number
    max: number
    step?: number
    unit?: string
    digits?: number
  }>(),
  { step: 0.05, digits: 2, unit: '' },
)
</script>
<template>
  <label class="lab-range">
    <span>{{ name }}</span>
    <input
      type="range"
      :aria-label="name"
      v-model.number="value"
      :min="min"
      :max="max"
      :step="step"
    />
    <output>{{ value.toFixed(digits) }}{{ unit }}</output>
  </label>
</template>
