<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { clamp } from './model'
import { createFallback } from './fallback'
import type { Display, SceneState } from './space'

const props = defineProps<{ state: SceneState; active: boolean; label: string }>()
const emit = defineEmits<{ orbit: [number, number]; zoom: [number]; pick: [number] }>()
const mount = ref<HTMLElement>()
const mode = ref<'standby' | '2d' | '3d'>('standby')
let display: Display | undefined,
  canvas: HTMLCanvasElement | undefined,
  observer: ResizeObserver | undefined
let handle = 0,
  opening = false,
  alive = true
let drag: { x: number; y: number; yaw: number; pitch: number; id: number } | undefined
function clear() {
  if (handle) cancelAnimationFrame(handle)
  handle = 0
  drag = undefined
}
function release() {
  clear()
  canvas?.removeEventListener('webglcontextlost', lost)
  display?.dispose()
  display = undefined
  canvas?.remove()
  canvas = undefined
}
function attach() {
  canvas = document.createElement('canvas')
  mount.value!.prepend(canvas)
  return canvas
}
function flat() {
  release()
  mode.value = '2d'
  display = createFallback(attach(), invalidate)
  invalidate()
}
function lost(e: Event) {
  e.preventDefault()
  if (alive) flat()
}
async function init() {
  if (!alive || !mount.value || display || opening) return
  opening = true
  try {
    const el = attach()
    const gl = el.getContext('webgl2', { alpha: false, antialias: true })
    if (!gl) {
      flat()
      return
    }
    const { createRenderer } = await import('./renderer')
    if (!alive || !props.active || !mount.value) {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      release()
      return
    }
    display = createRenderer(el, gl)
    mode.value = '3d'
    el.addEventListener('webglcontextlost', lost)
    invalidate()
  } catch {
    if (alive) flat()
  } finally {
    opening = false
  }
}
function invalidate() {
  if (!alive || !props.active || handle || !display) return
  handle = requestAnimationFrame(() => {
    handle = 0
    const el = mount.value
    if (!el || !props.active) return
    try {
      display?.draw(props.state, el.clientWidth, el.clientHeight)
    } catch (e) {
      if (mode.value === '3d') flat()
      else throw e
    }
  })
}
watch(
  () => props.active,
  (active) => {
    if (!active) clear()
    else if (!display) void init()
    else invalidate()
  },
)
watch(() => props.state, invalidate, { deep: true })
onMounted(() => {
  if (mount.value) {
    observer = new ResizeObserver(invalidate)
    observer.observe(mount.value)
  }
  if (props.active) void init()
})
onBeforeUnmount(() => {
  alive = false
  observer?.disconnect()
  release()
})
function begin(e: PointerEvent) {
  if (!props.state.observer || !e.isPrimary || e.button !== 0) return
  drag = {
    x: e.clientX,
    y: e.clientY,
    yaw: props.state.yaw,
    pitch: props.state.pitch,
    id: e.pointerId,
  }
  mount.value?.setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  const dx = drag.x - e.clientX,
    dy = e.clientY - drag.y
  if (Math.hypot(dx, dy) < 4) return
  emit(
    'orbit',
    ((Math.round(drag.yaw + dx * 0.5) + 540) % 360) - 180,
    clamp(Math.round(drag.pitch + dy * 0.4), -56, 66),
  )
}
function end(e: PointerEvent) {
  if (!drag || !mount.value || drag.id !== e.pointerId) return
  if (Math.hypot(drag.x - e.clientX, drag.y - e.clientY) < 4) {
    const rect = mount.value.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height
    if (x < 0.67 || y > 0.37) {
      const i = display?.pick?.(x, y) ?? -1
      if (i >= 0) emit('pick', i)
    }
  }
  drag = undefined
}
function zoom(e: WheelEvent) {
  if (!props.state.observer || !e.shiftKey) return
  e.preventDefault()
  emit('zoom', clamp(props.state.zoom * Math.exp(-0.002 * (e.deltaY || e.deltaX)), 0.6, 1.9))
}
</script>
<template>
  <div
    class="motion-stage viewport"
    ref="mount"
    :data-renderer="mode"
    :class="{ orbiting: state.observer }"
    role="img"
    :aria-label="label"
    @pointerdown="begin"
    @pointermove="move"
    @pointerup="end"
    @lostpointercapture="drag = undefined"
    @pointercancel="drag = undefined"
    @wheel="zoom"
  >
    <slot />
    <span v-if="mode === 'standby'" class="caption">准备场景…</span>
  </div>
  <div v-if="mode === '2d'" class="motion-hint" role="status">
    WebGL 不可用，已切到二维示意图。仍可调节下方参数，透视与模糊为近似效果。
  </div>
</template>
<style scoped>
.viewport {
  user-select: none;
}
.orbiting {
  cursor: grab;
  touch-action: none;
}
.orbiting:active {
  cursor: grabbing;
}
.caption {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #c2d6ef;
  font-size: 14px;
}
</style>
