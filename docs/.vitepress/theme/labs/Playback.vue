<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{ count: number; interval?: number }>()
const step = defineModel<number>({ required: true })
const playing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

function stop() {
  clearInterval(timer)
  playing.value = false
}
function play() {
  if (playing.value) return stop()
  if (step.value === props.count - 1) step.value = 0
  playing.value = true
  timer = setInterval(() => {
    const next = Math.min(step.value + 1, props.count - 1)
    step.value = next
    if (next >= props.count - 1) stop()
  }, props.interval ?? 2100)
}
function move(to: number) {
  stop()
  step.value = to
}
watch(() => props.count, stop)
onBeforeUnmount(stop)
defineExpose({ stop })
</script>

<template>
  <div class="lab-play" role="group" aria-label="演示进度">
    <button type="button" :disabled="step === 0" @click="move(step - 1)">上一步</button>
    <button type="button" class="lab-main" @click="play">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path v-if="playing" d="M3 2h3v12H3zM10 2h3v12h-3z" />
        <path v-else d="M4 2l10 6-10 6z" />
      </svg>
      {{ playing ? '暂停' : step === count - 1 ? '重播' : '自动演示' }}
    </button>
    <button type="button" @click="move(step === count - 1 ? 0 : step + 1)">
      {{ step === count - 1 ? '回到起点' : '下一步' }}
    </button>
  </div>
</template>
