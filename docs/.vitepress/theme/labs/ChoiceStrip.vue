<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ label: string; items: string[]; arrows?: boolean }>()
const current = defineModel<number>({ required: true })
const group = ref<HTMLElement>()

function shift(step: number, focus = false) {
  const next = (current.value + step + props.items.length) % props.items.length
  current.value = next
  if (focus) group.value?.querySelectorAll('button')[next]?.focus()
}
</script>

<template>
  <div class="lab-switch" :class="{ 'with-arrows': arrows }">
    <button
      v-if="arrows"
      type="button"
      class="lab-arrow"
      :aria-label="'上一项，' + label"
      @click="shift(-1)"
    >
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6" /></svg>
    </button>
    <div
      ref="group"
      class="lab-options"
      :class="{ four: items.length === 4 }"
      role="group"
      :aria-label="label"
      :style="{ '--choices': items.length }"
      @keydown.left.prevent="shift(-1, true)"
      @keydown.right.prevent="shift(1, true)"
    >
      <button
        v-for="(item, index) in items"
        :key="item"
        type="button"
        :aria-pressed="current === index"
        @click="current = index"
      >
        {{ item }}
      </button>
    </div>
    <button
      v-if="arrows"
      type="button"
      class="lab-arrow"
      :aria-label="'下一项，' + label"
      @click="shift(1)"
    >
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 4 6 6-6 6" /></svg>
    </button>
  </div>
</template>
