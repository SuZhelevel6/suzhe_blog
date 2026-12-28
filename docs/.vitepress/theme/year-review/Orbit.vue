<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { createFlow, pose } from './particles'

const props = defineProps<{ paused: boolean }>()
const shape = defineModel<number>({ required: true })
const art = ref<HTMLCanvasElement>()
const glow = ref<HTMLCanvasElement>()
const wrap = ref<HTMLDivElement>()
const automatic = ref(true)
const modes = ['星环', '双生', '星云']
let observer: IntersectionObserver | undefined
let frame = 0
let visible = false
let elapsed = 0
let last = 0
let render: ReturnType<typeof createFlow>
let weights = pose(shape.value)
let start = weights
let end = weights
let transitionAt = 0
let duration = 0
let changeAt = 7

function select(index: number, auto = false) {
  automatic.value = auto
  shape.value = index
  start = weights
  end = pose(index)
  transitionAt = elapsed
  duration = props.paused ? 0 : auto ? 5 : 2.8
  changeAt = transitionAt + duration + 7
  if (props.paused) {
    weights = end
    render(elapsed, weights)
  }
}

function toggleAuto() {
  automatic.value = !automatic.value
  if (automatic.value) changeAt = Math.max(elapsed + 1, transitionAt + duration + 1)
}

function step(now: number) {
  frame = requestAnimationFrame(step)
  if (now - last < 30) return
  elapsed += Math.min(80, now - last) / 1000
  last = now
  if (automatic.value && elapsed >= changeAt) select((shape.value + 1) % modes.length, true)
  if (duration) {
    const p = Math.min(1, (elapsed - transitionAt) / duration)
    const ease = p * p * (3 - 2 * p)
    weights = start.map((n, i) => n + (end[i] - n) * ease)
    if (p === 1) duration = 0
  }
  render(elapsed, weights)
}
function play() {
  cancelAnimationFrame(frame)
  if (visible && !props.paused && !document.hidden) {
    last = performance.now()
    frame = requestAnimationFrame(step)
  }
}
function follow(event?: PointerEvent) {
  const el = wrap.value!
  const rect = el.getBoundingClientRect()
  const x = event && !props.paused ? (event.clientX - rect.left) / rect.width - 0.5 : 0
  const y = event && !props.paused ? (event.clientY - rect.top) / rect.height - 0.5 : 0
  el.style.transform = 'perspective(700px) rotateX(' + -20 * y + 'deg) rotateY(' + 24 * x + 'deg) translate(' + x * 26 + 'px,' + y * 26 + 'px)'
}
onMounted(() => {
  const canvas = art.value!
  canvas.width = canvas.height = wrap.value!.clientWidth < 470 ? 720 : 1080
  render = createFlow(canvas, glow.value)
  render(elapsed, weights)
  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    play()
  })
  observer.observe(wrap.value!)
  document.addEventListener('visibilitychange', play)
})
watch(() => props.paused, () => { follow(); play() })
onUnmounted(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  document.removeEventListener('visibilitychange', play)
})
</script>

<template>
  <div class="orbit">
    <div class="orbit-scene" aria-hidden="true" @pointermove="follow" @pointerleave="follow()">
      <div ref="wrap" class="orbit-tilt">
        <div class="orbit-spin">
          <canvas ref="art"></canvas>
          <canvas ref="glow" class="bloom" width="192" height="192"></canvas>
        </div>
      </div>
    </div>
    <div class="switches shapes" role="group" aria-label="切换粒子形态">
      <button v-for="(mode, i) in modes" :key="mode" :aria-pressed="shape === i" @click="select(i)">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <template v-if="i === 0">
            <ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-38 12 12)" />
            <ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-68 12 12)" />
          </template>
          <path v-else-if="i === 1" d="M12 12C7 4 2 7 2 12s5 8 10 0 10-5 10 0-5 8-10 0Z" />
          <template v-else>
            <ellipse v-for="n in 3" :key="n" cx="12" cy="12" rx="10" ry="4.2" :transform="'rotate(' + n * 60 + ' 12 12)'" />
          </template>
        </svg>{{ mode }}
      </button>
      <button class="cycle" :aria-pressed="automatic" aria-label="自动切换形态"
        :title="automatic ? '固定当前形态' : '自动切换形态'" @click="toggleAuto">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 3 3 3-3 3M18 6H8a5 5 0 0 0-5 5m6 10-3-3 3-3m-3 3h10a5 5 0 0 0 5-5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.orbit-spin { mix-blend-mode: plus-lighter; }
.bloom { mix-blend-mode: plus-lighter; filter: blur(7px) brightness(1.25); opacity: .87; }
.ai-year .shapes button.cycle { padding-inline: 9px; margin-left: 3px; }
.ai-year .shapes button.cycle[aria-pressed=true] svg { color: #85eaff; }
@media (max-width: 370px) {
  .ai-year .shapes button { padding-inline: 10px; }
}
</style>
