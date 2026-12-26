<script setup lang="ts">
import { onMounted, onBeforeUnmount, nextTick, ref } from 'vue'
const props = defineProps<{ article?: HTMLElement }>()
const dialog = ref<HTMLDialogElement>()
const stage = ref<HTMLDivElement>()
const current = ref(-1)
const zoom = ref(1)
const pictures: HTMLImageElement[] = []
let drag: { x: number; y: number } | undefined

function activate(event: Event) {
  if (!(event.target instanceof HTMLImageElement)) return
  const index = pictures.indexOf(event.target)
  if (index < 0) return
  if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return
  event.preventDefault()
  current.value = index
  zoom.value = 1
  dialog.value?.showModal()
}
async function resize(to: number) {
  const target = stage.value
  if (!target) return
  const x = (target.scrollLeft + target.clientWidth / 2) / target.scrollWidth
  const y = (target.scrollTop + target.clientHeight / 2) / target.scrollHeight
  zoom.value = Math.max(1, Math.min(5, to))
  await nextTick()
  target.scrollLeft = x * target.scrollWidth - target.clientWidth / 2
  target.scrollTop = y * target.scrollHeight - target.clientHeight / 2
}
function move(step: number) {
  current.value = (current.value + step + pictures.length) % pictures.length
  zoom.value = 1
  stage.value?.scrollTo(0, 0)
}
function startPan(event: PointerEvent) {
  if (zoom.value <= 1 || event.pointerType !== 'mouse' || !stage.value) return
  stage.value.setPointerCapture(event.pointerId)
  drag = { x: event.clientX + stage.value.scrollLeft, y: event.clientY + stage.value.scrollTop }
}
function pan(event: PointerEvent) {
  if (!drag || !stage.value) return
  stage.value.scrollLeft = drag.x - event.clientX
  stage.value.scrollTop = drag.y - event.clientY
}
onMounted(async () => {
  await nextTick()
  if (!props.article?.isConnected || !dialog.value?.showModal) return
  for (const img of props.article.querySelectorAll<HTMLImageElement>('.vp-doc img')) {
    if (img.closest('a, button, .ai-lab, .reader-figure')) continue
    pictures.push(img)
    img.tabIndex = 0
    img.role = 'button'
    img.setAttribute('aria-haspopup', 'dialog')
    img.setAttribute('aria-label', '放大查看' + (img.alt || '插图'))
    img.title = '放大查看'
  }
  props.article.addEventListener('click', activate)
  props.article.addEventListener('keydown', activate)
})
onBeforeUnmount(() => {
  props.article?.removeEventListener('click', activate)
  props.article?.removeEventListener('keydown', activate)
  dialog.value?.close()
})
</script>

<template>
  <dialog
    class="reader-lightbox"
    ref="dialog"
    aria-label="图片查看器"
    data-pagefind-ignore="all"
    @click.self="dialog?.close()"
    @close="current = -1"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
    @keydown.+.prevent="resize(zoom + 1)"
    @keydown.-.prevent="resize(zoom - 1)"
  >
    <div v-if="current >= 0" class="lightbox-inner">
      <div class="lightbox-tools">
        <button v-if="pictures.length > 1" aria-label="上一张" @click="move(-1)">←</button>
        <span v-if="pictures.length > 1">{{ current + 1 }} / {{ pictures.length }}</span>
        <button v-if="pictures.length > 1" aria-label="下一张" @click="move(1)">→</button>
        <button aria-label="缩小" :disabled="zoom <= 1" @click="resize(zoom - 1)">−</button>
        <button aria-label="适应窗口" @click="resize(1)">{{ zoom }}×</button>
        <button aria-label="放大" :disabled="zoom >= 5" @click="resize(zoom + 1)">+</button>
        <button aria-label="关闭图片" autofocus @click="dialog?.close()">×</button>
      </div>
      <div
        class="lightbox-stage"
        ref="stage"
        :class="{ zoomed: zoom > 1 }"
        @pointerdown="startPan"
        @pointermove="pan"
        @lostpointercapture="drag = undefined"
      >
        <img
          :src="pictures[current].src"
          :alt="pictures[current].alt"
          draggable="false"
          :style="{ width: zoom * 100 + '%', height: zoom * 100 + '%' }"
          @dblclick="resize(zoom === 1 ? 2 : 1)"
        />
      </div>
      <div class="lightbox-footer">
        <span aria-live="polite">{{ pictures[current].alt }}</span>
        <a :href="pictures[current].src" target="_blank" rel="noopener" class="vp-raw"
          >查看原图 ↗</a
        >
      </div>
    </div>
  </dialog>
</template>
