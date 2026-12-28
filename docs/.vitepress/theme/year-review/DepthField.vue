<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { conversations, pct } from './data'

const props = defineProps<{ count: number, minimum: number, paused: boolean }>()
const field = ref<HTMLDivElement>()
const value = ref(props.count)
const visible = ref(false)
let observer: IntersectionObserver | undefined
let frame = 0
let first = true

// Index lights in a spiral from the center. The fill and counter share one value.
let index = 0
const rings = Array.from({ length: 10 }, (_, j) => {
  const n = 40 + 3 * j - (j < 2 ? 1 : 0)
  const r = 93 + j * 8.5
  return Array.from({ length: n }, (_, i) => ({
    id: ++index,
    x: 180 + r * Math.sin(Math.PI * 2 * (i + 0.5 * j) / n),
    y: 180 - r * Math.cos(Math.PI * 2 * (i + 0.5 * j) / n),
  }))
})
function illuminate() {
  cancelAnimationFrame(frame)
  if (props.paused || !visible.value) {
    value.value = props.count
    return
  }
  const start = performance.now()
  const from = value.value
  const duration = from ? 850 : 1450
  function step(now: number) {
    const t = Math.min(1, Math.max(0, now - start) / duration)
    const progress = 0.5 - 0.5 * Math.cos(Math.PI * t)
    value.value = Math.round(from + progress * (props.count - from))
    if (t < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}
onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    visible.value = entry.intersectionRatio >= 0.2
    if (visible.value && first) {
      first = false
      value.value = 0
      illuminate()
    } else if (!visible.value) illuminate()
  }, { threshold: 0.2 })
  observer.observe(field.value!)
})
watch([() => props.count, () => props.paused], illuminate)
onUnmounted(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div ref="field" class="radial" :class="{ lit: visible && !paused }">
    <svg viewBox="0 0 360 360" aria-hidden="true">
      <defs>
        <linearGradient id="depth-ink" x1="50" y1="30" x2="300" y2="300" gradientUnits="userSpaceOnUse">
          <stop stop-color="#96f6ff" /><stop offset="1" stop-color="#9474ff" />
        </linearGradient>
      </defs>
      <g v-for="(ring, j) in rings" :key="j" :style="{ animationDuration: 60 + j * 11 + 's' }">
        <circle v-for="pt in ring" :key="pt.id" :cx="pt.x" :cy="pt.y" r="2.65"
          :class="{ on: pt.id <= value, front: pt.id <= value && pt.id > value - 9 }" />
      </g>
    </svg>
    <div aria-hidden="true">
      <strong>{{ pct(value, conversations) }}</strong>
      <span>{{ value }} 段对话</span>
      <small>至少 {{ minimum }} 条发言</small>
    </div>
    <span class="announced" aria-live="polite">至少 {{ minimum }} 条发言的对话有 {{ count }} 段，占 {{ pct(count, conversations) }}</span>
  </div>
</template>

<style scoped>
g {
  transform-origin: 180px 180px;
  animation: orbit-lights linear infinite paused;
}
g:nth-child(2n) { animation-direction: reverse; }
.lit g { animation-play-state: running; }
circle { fill: #292a42; r: 2.3px; transition: r .4s, opacity .4s; }
.on { fill: url(#depth-ink); r: 2.65px; }
.lit .front { fill: #d5faff; r: 3.2px; }
strong { font-variant-numeric: tabular-nums; }
.announced { position: absolute; width: 1px; height: 1px; clip-path: inset(100%); overflow: hidden; }
@keyframes orbit-lights { to { transform: rotate(360deg); } }
</style>
