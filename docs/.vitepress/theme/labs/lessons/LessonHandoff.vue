<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { createScene } from './scene'
import poster from '../../../../ai/android-dev-lessons.assets/handoff.webp'

const steps = [
  ['确认约定', '在 Codex 中确认阅读器的交互要求，收起工具栏后保留批注浮标。'],
  ['存入本机', '脚本将批注浮标的约定写入当前项目，另一工程的选区约定独立保存。'],
  ['换端找回', 'Cursor 查询当前项目，在改动前找回「保留批注浮标」。'],
]
const stage = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const mode = ref<'waiting' | 'live' | 'still'>('waiting')
const time = ref(0.49)
const playing = ref(false)
const current = computed(() => time.value < 0.32 ? 0 : time.value < 0.81 ? 1 : 2)
let scene: ReturnType<typeof createScene> | undefined
let observer: IntersectionObserver | undefined
let size: ResizeObserver | undefined
let motion: MediaQueryList | undefined
let onScreen = false, destroyed = false, started = false, loading = false
let frame = 0, last = 0, yaw = 0, aim = 0

function paint(now: number) {
  frame = 0
  if (!scene || !onScreen || document.hidden) return
  if (playing.value && last) {
    time.value = Math.min(1, time.value + Math.min(now - last, 120) / 7800)
    if (time.value >= 1) playing.value = false
  }
  last = now
  yaw += (aim - yaw) * 0.16
  scene.draw(time.value, yaw)
  if (playing.value || Math.abs(yaw - aim) > 0.002) requestDraw()
}

function requestDraw() {
  if (scene && onScreen && !document.hidden && !frame) frame = requestAnimationFrame(paint)
}
function seek(value: number) {
  started = true
  playing.value = false
  time.value = value
  requestDraw()
}
function toggle() {
  if (time.value >= 1) time.value = 0
  playing.value = !playing.value
  started = true
  last = 0
  requestDraw()
}
function tilt(e?: PointerEvent) {
  if (motion?.matches || !stage.value || (e && e.pointerType !== 'mouse')) return
  const rect = stage.value.getBoundingClientRect()
  aim = e ? 2 * (e.clientX - rect.left) / rect.width - 1 : 0
  requestDraw()
}
function fallback() {
  playing.value = false
  mode.value = 'still'
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  scene?.dispose()
  scene = undefined
}
async function open() {
  if (destroyed || !canvas.value || loading || mode.value !== 'waiting') return
  loading = true
  try {
    const gl = canvas.value.getContext('webgl2', { alpha: true, antialias: true })
    if (!gl) return fallback()
    const { createScene } = await import('./scene')
    if (destroyed || !canvas.value || mode.value !== 'waiting') return
    scene = createScene(canvas.value, gl)
    mode.value = 'live'
    if (!started && !motion?.matches) toggleFromStart()
    requestDraw()
  } catch {
    fallback()
  } finally {
    loading = false
  }
}
function toggleFromStart() {
  time.value = 0
  toggle()
}
function visibility() {
  last = 0
  if (!onScreen || document.hidden) {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
  } else {
    void open()
    requestDraw()
  }
}
function reduce() {
  if (!motion?.matches) return
  yaw = aim = 0
  seek(0.49)
}
onMounted(() => {
  if (!stage.value) return
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', reduce)
  document.addEventListener('visibilitychange', visibility)
  observer = new IntersectionObserver(entries => {
    onScreen = entries[0].isIntersecting
    visibility()
  }, { threshold: 0.08 })
  observer.observe(stage.value)
  size = new ResizeObserver(requestDraw)
  size.observe(stage.value)
})
onBeforeUnmount(() => {
  destroyed = true
  motion?.removeEventListener('change', reduce)
  document.removeEventListener('visibilitychange', visibility)
  observer?.disconnect()
  size?.disconnect()
  fallback()
})
</script>

<template>
  <figure class="relay" data-pagefind-ignore="all" aria-label="一次跨客户端交接" :data-renderer="mode">
    <header>
      <span><i aria-hidden="true" /> Android Dev Lessons</span>
      <span>{{ mode === 'live' ? '交接演示' : '交接示意' }}</span>
    </header>
    <div ref="stage" class="stage" @pointermove="tilt" @pointerleave="tilt()">
      <img v-if="mode !== 'live'" class="poster" :src="poster" width="1486" height="590"
        alt="Codex 和 Cursor 通过同一份本机经验库交接" decoding="async" loading="eager" />
      <canvas ref="canvas" aria-hidden="true" @webglcontextlost.prevent="fallback" />
    </div>
    <div class="transport" v-if="mode === 'live'">
      <button type="button" @click="toggle" :aria-label="playing ? '暂停交接演示' : '播放交接演示'">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path v-if="playing" d="M6 5h4v14H6zm8 0h4v14h-4z" />
          <path v-else-if="time >= 1" d="M5 7a9 9 0 1 1-1 9" fill="none" stroke="currentColor" stroke-width="2" />
          <path v-else d="M6 4l14 8-14 8z" />
          <path v-if="time >= 1" d="M3 3v7h7z" />
        </svg>
      </button>
      <input type="range" min="0" max="1000" step="1" :value="Math.round(time * 1000)"
        aria-label="交接进度" :aria-valuetext="steps[current][0]"
        @input="seek(($event.target as HTMLInputElement).valueAsNumber / 1000)" />
      <span>0{{ current + 1 }} / 03</span>
    </div>
    <div class="points" role="group" aria-label="选择交接阶段">
      <button type="button" v-for="([label], i) in steps" :key="label"
        :aria-pressed="current === i" @click="seek([0.1, 0.5, 1][i])">
        <span>0{{ i + 1 }}</span>{{ label }}
      </button>
    </div>
    <figcaption role="status" aria-atomic="true">{{ steps[current][1] }}</figcaption>
  </figure>
</template>

<style scoped lang="scss">
.relay {
  color-scheme: dark;
  container-type: inline-size;
  background: radial-gradient(ellipse at 50% 36%, #233f73 0, #132a50 48%, #0a1732 95%);
  border-radius: 20px;
  margin: 1.65em 0;
  color: #f7fbff;
  padding: clamp(12px, 2.6vw, 23px);
  font-size: 15px;
  letter-spacing: normal;
  line-height: 1.6;
  overflow: hidden;
  header, header span, .transport {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  header {
    font-size: 13px;
    justify-content: space-between;
    color: #c0d8fc;
    span:first-child { color: white; font-weight: 650; font-size: 15px; }
    i {
      width: 12px; height: 15px;
      background: #ffc06a;
      clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 75%, 0 100%);
    }
  }
  .stage {
    position: relative;
    aspect-ratio: 2.52;
    margin: 3px -2% 0;
    background-image: radial-gradient(#abcdfa21 0.8px, transparent 1px);
    background-size: 17px 17px;
    mask-image: linear-gradient(to bottom, transparent, black 10%, black 95%, transparent);
    canvas, .poster { position: absolute; inset: 0; width: 100%; height: 100%; }
    .poster { object-fit: contain; pointer-events: none; }
  }
  button {
    cursor: pointer;
    min-height: 44px;
    color: inherit;
    border-radius: 10px;
    background: transparent;
  }
  button:focus-visible, input:focus-visible { outline: 2px solid #7ce6fb; outline-offset: 2px; }
  .transport {
    margin-block: -6px 5px;
    button { display: grid; place-items: center; min-width: 44px; }
    button:hover { background: #ffffff1b; }
    svg { fill: #e5edff; }
    span { font-variant-numeric: tabular-nums; font-size: 13px; color: #c0d8fc; }
    input { flex: 1; min-width: 0; height: 44px; cursor: pointer; accent-color: #ffc06a; }
  }
  .points {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    button {
      font-weight: 550;
      font-size: clamp(13px, 2.5cqi, 15px);
      border: 1px solid #adc6ff36;
      line-height: 1.5;
      padding: 7px 3px;
      color: #c7d7f3;
      span { margin-right: 8px; font-size: 12px; color: #b5c6eb; }
      &:hover { background: #ffffff10; }
      &[aria-pressed='true'] {
        background: #dae8ff;
        color: #132e57;
        span { color: #2b5082; }
      }
    }
  }
  figcaption { margin: 13px 2px 0; color: #e0edff; font-size: 14px; min-height: 3.2em; }
  @container (max-width: 460px) {
    .points button span { display: none; }
    header span:first-child { font-size: 14px; }
    .stage { aspect-ratio: 2.12; }
  }
}
</style>
