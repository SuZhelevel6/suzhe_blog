<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { conversations, fmt, sum, total } from '../year-review/data'
import { hours } from './facts'
import { active, createPlanet, exportPlanet, families, homeView } from './planet'
import Glyph from '../year-review/Glyph.vue'

const props = defineProps<{ paused: boolean }>()
const canvas = ref<HTMLCanvasElement>()
const frozen = ref(false)
const zoom = ref(1)
const dragging = ref(false)
const busy = ref(false)
const status = ref('')
const stopped = computed(() => frozen.value || props.paused)
const view = { ...homeView }
let scene: ReturnType<typeof createPlanet> | undefined
let paint: ReturnType<ReturnType<typeof createPlanet>> | undefined
let visibility: IntersectionObserver
let size: ResizeObserver
let frame = 0
let then = 0
let visible = false
let dirty = true

function tick(now: number) {
  frame = 0
  if (!visible || document.hidden) return
  const live = !stopped.value && !dragging.value && !busy.value
  if (dirty || (live && now - then >= 32)) {
    if (live && then) view.time += Math.min(now - then, 72) / 1000
    then = now
    paint?.(view)
    dirty = false
  }
  if (live) frame = requestAnimationFrame(tick)
}
function refresh() {
  dirty = true
  if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick)
}
function resize() {
  const el = canvas.value!
  if (!el.clientWidth || !visible) return
  const ratio = Math.min(devicePixelRatio, 1450 / el.clientWidth, 2.2)
  const width = Math.round(el.clientWidth * ratio), height = Math.round(el.clientHeight * ratio)
  if (paint && el.width === width && el.height === height) return
  el.width = width
  el.height = height
  scene ??= createPlanet()
  paint = scene(el)
  refresh()
}
function play() {
  then = 0
  refresh()
}

const points = new Map<number, [number, number]>()
function down(e: PointerEvent) {
  if (e.button !== 0 || points.size >= 2) return
  canvas.value!.setPointerCapture(e.pointerId)
  points.set(e.pointerId, [e.clientX, e.clientY])
  dragging.value = true
}
function move(e: PointerEvent) {
  const last = points.get(e.pointerId)
  if (!last) return
  points.set(e.pointerId, [e.clientX, e.clientY])
  if (points.size === 2) {
    const other = Array.from(points.keys()).find(i => i !== e.pointerId)!
    const [x, y] = points.get(other)!
    scale(Math.hypot(e.clientX - x, e.clientY - y) / Math.max(1, Math.hypot(last[0] - x, last[1] - y)))
  } else {
    const rate = 3.7 / canvas.value!.clientHeight / view.zoom
    rotate((last[0] - e.clientX) * rate, (e.clientY - last[1]) * rate)
  }
}
function up(e: PointerEvent) {
  points.delete(e.pointerId)
  dragging.value = points.size > 0
  play()
}
function rotate(dx: number, dy: number) {
  view.yaw += dx
  view.pitch = Math.max(-1.4, Math.min(1.4, view.pitch + dy))
  refresh()
}
function scale(factor: number) {
  zoom.value = view.zoom = Math.max(0.68, Math.min(1.85, view.zoom * factor))
  refresh()
}
function wheel(e: WheelEvent) {
  if (e.ctrlKey || e.metaKey) return
  const factor = Math.exp(-Math.sign(e.deltaY) * Math.min(0.17, Math.abs(e.deltaY) * 0.002))
  if ((factor > 1 && view.zoom >= 1.85) || (factor < 1 && view.zoom <= 0.68)) return
  e.preventDefault()
  scale(factor)
}
function reset() {
  Object.assign(view, homeView)
  zoom.value = 1
  play()
}
async function download(portrait: boolean) {
  if (!scene || busy.value) return
  busy.value = true
  status.value = '正在生成高清图片…'
  const snapshot = { ...view }
  try {
    await new Promise(resolve => setTimeout(resolve, 50))
    const blob = await exportPlanet(scene, snapshot, portrait)
    const link = document.createElement('a')
    link.download = portrait ? 'year-in-ai-planet-poster.png' : 'year-in-ai-planet-4k.png'
    link.href = URL.createObjectURL(blob)
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    status.value = portrait ? '已生成 1800 × 2400 海报' : '已生成 3840 × 2160 壁纸'
  } catch {
    status.value = '生成失败，请稍后重试。'
  } finally {
    busy.value = false
    play()
  }
}
onMounted(() => {
  visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) { resize(); play() }
  }, { rootMargin: '60px' })
  size = new ResizeObserver(resize)
  visibility.observe(canvas.value!)
  size.observe(canvas.value!)
  document.addEventListener('visibilitychange', play)
})
watch(stopped, play)
onUnmounted(() => {
  cancelAnimationFrame(frame)
  visibility.disconnect()
  size.disconnect()
  document.removeEventListener('visibilitychange', play)
})
</script>

<template>
  <div class="planet">
    <div class="viewport">
      <canvas ref="canvas" role="img" tabindex="0" :class="{ dragging }"
        aria-label="年度星球，方向键旋转，也可拖动、滚轮缩放或双指缩放。"
        @pointerdown="down" @pointermove="move" @lostpointercapture="up"
        @pointerup="up" @pointercancel="up" @wheel="wheel"
        @keydown.left.prevent="rotate(.12, 0)" @keydown.right.prevent="rotate(-.12, 0)"
        @keydown.up.prevent="rotate(0, -.1)" @keydown.down.prevent="rotate(0, .1)"
        @dblclick="reset"></canvas>
      <span class="tip">拖动旋转 · <span>滚轮</span><i>双指</i>缩放</span>
      <div class="controls">
        <button :aria-label="stopped ? '旋转星球' : '暂停星球'" :disabled="paused"
          :title="paused ? '全局动效已暂停' : stopped ? '旋转星球' : '暂停星球'" @click="frozen = !frozen">
          <Glyph :icon="stopped ? 'play' : 'pause'" />
        </button>
        <button title="缩小" aria-label="缩小" :disabled="zoom <= .68" @click="scale(1 / 1.15)">−</button>
        <span>{{ Math.round(zoom * 100) }}%</span>
        <button title="放大" aria-label="放大" :disabled="zoom >= 1.85" @click="scale(1.15)">+</button>
        <button title="复位" aria-label="复位" @click="reset">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7">
            <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" />
          </svg>
        </button>
      </div>
    </div>
    <div class="planet-actions">
      <button :disabled="busy" @click="download(false)"><Glyph icon="save" />4K 壁纸 <span>16:9</span></button>
      <button :disabled="busy" @click="download(true)"><Glyph icon="save" />星球海报 <span>3:4</span></button>
      <span aria-live="polite">{{ status }}</span>
    </div>
    <details>
      <summary>这些数据怎样变成一颗星球？</summary>
      <p>星球表面的 {{ conversations }} 个光簇对应 {{ conversations }} 段对话，{{ fmt(total) }} 颗亮点对应我的发言。按每段 1 条、2 至 4 条、5 至 9 条、10 至 19 条、20 条及以上分成五档。各档使用实际总量，档内均分亮点，位置是艺术编排。</p>
      <p>内环分为 24 个时段，用可定位到小时的 {{ fmt(sum(hours)) }} 条发言塑造宽度。发言越多，环带越宽。最外层 {{ active }} 颗光点对应 {{ active }} 个活跃日。</p>
      <p>中环的 {{ fmt(sum(families.map(([, n]) => n))) }} 颗彩色粒子，只取能通过工具调用核验模型的 Cursor 发言，按模型家族分色。星尘和日光是装饰。</p>
      <div class="palette">
        <span v-for="[label, n, color] in families" :key="label"><i :style="{ background: color }"></i>{{ label }} {{ fmt(n) }}</span>
      </div>
    </details>
  </div>
</template>

<style scoped>
.planet { margin-block: 36px 18px; }
.viewport { position: relative; overflow: hidden; border-radius: 24px; background: #040612; border: 1px solid #cfd6ff25; }
canvas { display: block; width: 100%; height: clamp(360px, 47vw, 650px); cursor: grab; touch-action: none; }
canvas:focus-visible { outline: 2px solid var(--cyan); outline-offset: -5px; }
canvas.dragging { cursor: grabbing; }
.tip { position: absolute; left: 28px; bottom: 26px; pointer-events: none; font-size: 13px; color: var(--dim); }
.tip i { display: none; font-style: normal; }
.controls { position: absolute; right: 20px; bottom: 16px; padding: 4px; display: flex; align-items: center; border-radius: 30px; background: #111526cc; border: 1px solid #cdd0ff33; backdrop-filter: blur(12px); }
.controls span { min-width: 44px; text-align: center; font-size: 13px; font-variant-numeric: tabular-nums; }
.planet .controls button { border-radius: 50%; font-size: 19px; width: 35px; height: 35px; color: var(--ink); }
.planet button { display: inline-flex; align-items: center; justify-content: center; }
.planet button:hover { background: #a5b3ff26; }
.planet button:disabled { opacity: .42; cursor: default; }
.planet button :deep(svg) { width: 17px; height: 17px; }
.planet-actions { display: flex; gap: 12px; align-items: center; margin: 22px 0; flex-wrap: wrap; }
.planet-actions button { gap: 8px; border: 1px solid #a2b3f435; background: #a4b7fe0a; padding: 10px 17px; border-radius: 30px; font-size: 14px; }
.planet-actions span { font-size: 12px; color: var(--dim); }
.planet-actions span:empty { display: none; }
summary { cursor: pointer; color: var(--cyan); font-size: 14px; }
.planet details p { font-size: 14px; margin-top: 14px; line-height: 1.85; color: var(--dim); }
.palette { display: flex; flex-wrap: wrap; gap: 7px 18px; margin-top: 16px; font-size: 13px; }
.palette i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 7px; }
@media (pointer: coarse) {
  .tip span { display: none; }
  .tip i { display: inline; }
}
@media (max-width: 680px) {
  .viewport { border-radius: 18px; }
  canvas { height: clamp(340px, 90vw, 480px); }
  .tip { left: 16px; top: 14px; bottom: auto; font-size: 12px; }
  .controls { right: 50%; transform: translateX(50%); bottom: 10px; }
  .planet-actions { gap: 9px; }
  .planet-actions button { gap: 6px; padding: 10px 12px; font-size: 13px; }
}
@media (max-width: 380px) { .planet-actions button span { display: none; } }
</style>
