<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { seeded, sky } from './sky'

const props = defineProps<{ stage: number, paused: boolean }>()
const starfield = ref<HTMLCanvasElement>()
const surface = ref<HTMLCanvasElement>()
const bloom = ref<HTMLCanvasElement>()
const shape = ref(0)
const automatic = ref(true)
let mix = [1, 0, 0]
let origin = mix
let elapsed = 0, last = 0, start = 0, duration = 0, next = 7
let dx = 0, dy = 0, px = 0, py = 0
let render: ReturnType<typeof sky> | undefined
let frame = 0
let resizeTimer = 0
function select(index: number, auto = false) {
  automatic.value = auto
  origin = mix
  shape.value = index
  start = elapsed
  duration = props.paused ? 0 : auto ? 5 : 2.8
  next = start + duration + 7
  if (props.paused) { mix = mix.map((_, i) => +(i === index)); paint() }
}
function toggle() {
  automatic.value = !automatic.value
  if (automatic.value) next = Math.max(elapsed + 1, start + duration + 1)
}
defineExpose({ select, toggle, automatic, shape })

function resize() {
  const canvas = surface.value!, halo = bloom.value!, stars = starfield.value!
  const { clientWidth: width, clientHeight: height } = canvas
  const scale = Math.min(2, Math.sqrt(1920000 / (width * height)))
  stars.width = canvas.width = Math.max(1, Math.round(width * scale))
  stars.height = canvas.height = Math.max(1, Math.round(height * scale))
  halo.width = canvas.width / 5
  halo.height = canvas.height / 5
  const ctx = stars.getContext('2d')!
  const rand = seeded()
  ctx.scale(scale, scale)
  for (let i = 0; i < width * height / 730; i++) {
    const x = rand() * width, y = rand() * height
    const f = rand()
    ctx.globalAlpha = .17 + .72 * rand()
    ctx.fillStyle = ['#ffffff', '#e2f4ff', '#9795ff', '#cdc6f3'][i % 4]
    const size = .34 + f ** 6 * 1.12
    ctx.beginPath()
    ctx.arc(x, y, size / 1.6, 0, Math.PI * 2)
    ctx.fill()
    if (f < .991) continue
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 11)
    glow.addColorStop(0, '#dceaff')
    glow.addColorStop(.21, '#a3cfff66')
    glow.addColorStop(1, '#6992ff00')
    ctx.fillStyle = glow
    ctx.fillRect(x - 11, y - 11, 22, 22)
    ctx.fillRect(x - .34, y - 9, .68, 18)
    ctx.fillRect(x - 7, y - .34, 14, .68)
  }
  render = sky(canvas, halo)
  paint()
}
function paint() {
  const weights = Array(15).fill(0)
  const scene = Math.floor(props.stage)
  const progress = props.stage - scene
  if (scene === 2) mix.forEach((v, i) => { weights[i] = v * (1 - progress) })
  else weights[scene] = 1 - progress
  if (progress) weights[scene + 1] = progress
  const opacity = [1, 1, 1, .34, .56, .48, .22, .63, .5, .4, .52, .33, .15, .22, .95]
  const alpha = opacity[scene] + ((opacity[scene + 1] ?? 1) - opacity[scene]) * progress
  if (surface.value && bloom.value && surface.value.style.opacity !== String(alpha)) {
    surface.value.style.opacity = bloom.value.style.opacity = String(alpha)
  }
  render?.(elapsed, weights, px, py)
}
function step(now: number) {
  frame = requestAnimationFrame(step)
  if (now - last < 31) return
  elapsed += Math.min(90, now - last) / 1000
  last = now
  if (props.stage === 2 && automatic.value && elapsed >= next) select((shape.value + 1) % 3, true)
  if (duration) {
    const p = Math.min(1, (elapsed - start) / duration)
    const smooth = p * p * (3 - 2 * p)
    mix = origin.map((v, i) => v * (1 - smooth) + +(shape.value === i) * smooth)
    if (p === 1) duration = 0
  }
  px += (dx - px) * .09
  py += (dy - py) * .09
  paint()
}
function play() {
  cancelAnimationFrame(frame)
  if (document.hidden || props.paused) return
  last = performance.now()
  frame = requestAnimationFrame(step)
}
function move(e: PointerEvent) {
  dx = e.clientX / window.innerWidth - .5
  dy = e.clientY / window.innerHeight - .5
}
function queueResize() {
  window.clearTimeout(resizeTimer)
  resizeTimer = window.setTimeout(resize, 130)
}
watch(() => props.paused, play)
watch(() => props.stage, () => { if (props.paused) paint() })
onMounted(() => {
  resize()
  play()
  window.addEventListener('resize', queueResize)
  window.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('visibilitychange', play)
})
onUnmounted(() => {
  cancelAnimationFrame(frame)
  window.clearTimeout(resizeTimer)
  window.removeEventListener('resize', queueResize)
  window.removeEventListener('pointermove', move)
  document.removeEventListener('visibilitychange', play)
})
</script>

<template>
  <div class="universe" aria-hidden="true" :style="{ '--evening': Math.min(1, Math.max(0, stage - 10)) }">
    <canvas ref="starfield"></canvas>
    <canvas ref="surface"></canvas>
    <canvas class="bloom" ref="bloom"></canvas>
  </div>
</template>

<style scoped>
.universe {
  position: fixed; z-index: -1; inset: 0; background: radial-gradient(ellipse at 24% 53%, #09274373, transparent 52%),
    radial-gradient(ellipse at 77% 48%, #27165577, transparent 50%), #030510;
  pointer-events: none;
}
.universe::before {
  content: ''; position: absolute; inset: 0; opacity: var(--evening);
  background: radial-gradient(ellipse at 50% 76%, #58241280, transparent 59%), #0f0712;
}
canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.bloom { filter: blur(12px) brightness(1.4); mix-blend-mode: plus-lighter; }
</style>
