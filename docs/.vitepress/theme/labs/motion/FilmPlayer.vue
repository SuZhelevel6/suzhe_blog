<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { useStage } from './playhead'

const video = ref<HTMLVideoElement>()
const expandButton = ref<HTMLButtonElement>()
const leaveButton = ref<HTMLButtonElement>()
const theatre = ref(false)
let live = true
const { active } = useStage(video)
const frame = ref(0)
const failed = ref(false)
const cover = ref(false)
const poster = withBase('/ai-video/cover.webp')
const source = withBase('/ai-video/almost.mp4')
const landmarks = [
  [0, '发条'],
  [146, '圆号'],
  [242, '齿轮'],
  [386, '星环'],
  [578, '瞳孔'],
  [770, '落爪'],
  [919, '句点'],
] as const
const current = computed(() => landmarks.filter(([n]) => n <= frame.value).length - 1)
let requested: number | undefined
function jump(n: number) {
  const v = video.value
  if (!v) return
  cover.value = false
  v.pause()
  if (v.readyState < 1) {
    // With preload=none a pending seek alone need not initiate a fetch.
    if (requested === undefined) v.load()
    requested = n
  } else v.currentTime = (n + 0.25) / 60
  frame.value = n
}
function loaded() {
  if (video.value && requested !== undefined) {
    video.value.currentTime = (requested + 0.25) / 60
    requested = undefined
  }
}
async function start() {
  const v = video.value
  if (!v) return
  cover.value = false
  v.focus({ preventScroll: true })
  try {
    await v.play()
  } catch (error) {
    if ((error as DOMException).name === 'NotSupportedError') failed.value = true
  }
}
// Some embedders expose the Fullscreen API and still decline a user request.
// Keep the same video (including the selected frame) in a viewport-sized player.
function fallback() {
  if (!live || theatre.value) return
  theatre.value = true
}
function leave() {
  if (!theatre.value) return
  theatre.value = false
  expandButton.value?.focus({ preventScroll: true })
}
function keyboard(e: KeyboardEvent) {
  if (!theatre.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    leave()
  }
  if (e.key === 'Tab' && document.activeElement === leaveButton.value && !e.shiftKey) {
    e.preventDefault()
    video.value?.focus({ preventScroll: true })
  }
}
function keepFocus(e: FocusEvent) {
  if (theatre.value && e.target !== video.value && e.target !== leaveButton.value) {
    leaveButton.value?.focus({ preventScroll: true })
  }
}
async function expand() {
  const v = video.value as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | undefined
  if (!v) return
  if (cover.value) void start()
  try {
    if (document.fullscreenEnabled && v.requestFullscreen) await v.requestFullscreen()
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen()
    else fallback()
  } catch {
    fallback()
  }
}
watch(
  theatre,
  (on) => {
    if (on) {
      document.addEventListener('focusin', keepFocus)
      leaveButton.value?.focus({ preventScroll: true })
    } else document.removeEventListener('focusin', keepFocus)
  },
  { flush: 'post' },
)
function update() {
  const v = video.value
  if (v && !v.seeking && requested === undefined)
    frame.value = Math.min(962, Math.floor(v.currentTime * 60))
}
watch(active, (visible) => {
  if (
    !visible &&
    !document.fullscreenElement &&
    !document.pictureInPictureElement &&
    !theatre.value
  )
    video.value?.pause()
})
onMounted(() => {
  cover.value = !!video.value?.paused && !video.value.currentTime
  document.addEventListener('keydown', keyboard)
})
onBeforeUnmount(() => {
  live = false
  document.removeEventListener('keydown', keyboard)
  document.removeEventListener('focusin', keepFocus)
  const v = video.value
  if (v) {
    v.pause()
    v.removeAttribute('src')
    v.load()
  }
})
</script>
<template>
  <figure class="film" data-pagefind-ignore="all">
    <div
      class="player"
      :class="{ theatre }"
      :role="theatre ? 'dialog' : undefined"
      :aria-modal="theatre || undefined"
      :aria-label="theatre ? '网页全屏播放' : undefined"
    >
      <video
        ref="video"
        controls
        playsinline
        preload="none"
        width="1280"
        height="720"
        :poster="poster"
        :src="source"
        :tabindex="cover ? -1 : 0"
        aria-label="《差一点点》全片，公开拟音版"
        @play="cover = false"
        @error="failed = true"
        @fullscreenerror="fallback"
        @loadedmetadata="loaded"
        @timeupdate="update"
        @seeked="update"
      >
        <track
          kind="captions"
          label="中文拟音提示"
          srclang="zh"
          :src="withBase('/ai-video/almost.vtt')"
        />
      </video>
      <button v-if="theatre" type="button" ref="leaveButton" class="exit" @click="leave">
        退出全屏
      </button>
      <button
        v-if="cover && !failed"
        class="start"
        type="button"
        aria-label="播放《差一点点》"
        :style="{ backgroundImage: 'url(' + poster + ')' }"
        @click="start"
      >
        <span
          ><svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 3 17 10 5 17Z" fill="currentColor" /></svg
          >播放全片</span
        >
      </button>
    </div>
    <figcaption>
      <div class="caption-line">
        <strong>差一点点 · Almost.</strong>
        <span>16.05 秒 · 60 fps · 仅拟音</span>
        <button
          ref="expandButton"
          v-if="!failed"
          type="button"
          class="expand"
          aria-label="全屏观看"
          title="全屏观看"
          @click="expand"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
      <div v-if="!failed" role="group" aria-label="暂停在指定画面">
        <button
          v-for="([n, name], i) in landmarks"
          type="button"
          :key="name"
          :aria-pressed="!cover && i === current"
          @click="jump(n)"
        >
          {{ name }}<small>F{{ String(n).padStart(3, '0') }}</small>
        </button>
      </div>
      <span v-else>当前浏览器未能播放，<a :href="source" download>下载公开版 MP4</a></span>
    </figcaption>
  </figure>
</template>
<style scoped lang="scss">
.film {
  margin: 0 0 18px;
  background: var(--paper);
  border: 1px solid var(--rim);
  border-radius: 16px;
  overflow: hidden;
}
.player {
  position: relative;
}
:global(html:has(.film .theatre)) {
  overflow: hidden;
}
.player.theatre {
  position: fixed;
  inset: 0;
  z-index: 1100;
  background: black;
  display: grid;
  place-items: center;
  video {
    width: 100%;
    height: 100dvh;
    object-fit: contain;
  }
  .exit {
    position: absolute;
    top: max(12px, env(safe-area-inset-top));
    right: 14px;
    min-height: 44px;
    padding: 6px 14px;
    background: #07131fbd;
    border-radius: 9px;
    font-size: 14px;
    color: white;
    cursor: pointer;
    border: 1px solid #fff7;
  }
}
.expand {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -8px -5px -8px -3px;
  &:focus-visible {
    outline-offset: -3px;
  }
  background: transparent;
  color: var(--dim);
  border-radius: 8px;
  cursor: pointer;
  &:hover {
    color: var(--blue);
  }
  svg {
    display: block;
    width: 17px;
    height: 17px;
  }
}
.start {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: end;
  justify-content: flex-start;
  cursor: pointer;
  width: 100%;
  padding: clamp(11px, 1.6vw, 20px);
  color: #fff;
  touch-action: manipulation;
  span {
    display: flex;
    align-items: center;
    gap: 6px;
    font: 550 14px/1.3 var(--sz-font);
    background: #0b162cc9;
    border: 1px solid #ffffff7a;
    backdrop-filter: blur(10px);
    padding: 10px 17px 10px 12px;
    border-radius: 28px;
    min-height: 44px;
  }
  svg {
    width: 19px;
    height: 19px;
  }
  &:is(:hover, :focus-visible) span {
    background: #fff;
    color: #142236;
  }
  &:focus-visible {
    outline-offset: -4px;
  }
}
video {
  background: #07131f;
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16/9;
}
figcaption {
  padding: 12px 16px 10px;
  display: grid;
  gap: 9px;
  color: var(--dim);
  font: 13px/1.6 var(--sz-font);
}
.caption-line {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 10px;
  justify-content: space-between;
  align-items: center;
  strong {
    font-size: 15px;
    margin-right: auto;
  }
}
[role='group'] {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}
[role='group'] button {
  color: var(--dim);
  background: var(--panel);
  border: 1px solid var(--edge);
  border-radius: 8px;
  padding: 5px;
  line-height: 1.35;
  touch-action: manipulation;
  min-height: 46px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  small {
    display: block;
    font-size: 11px;
    font-weight: 400;
  }
  &:hover,
  &[aria-pressed='true'] {
    background: var(--wash);
    color: var(--blue);
    border-color: var(--blue);
  }
}
@media (max-width: 600px) {
  .caption-line {
    display: grid;
    grid-template-columns: 1fr auto;
    .expand {
      grid-column: 2;
      grid-row: 1/3;
    }
  }
  figcaption {
    padding-inline: 10px;
  }
  [role='group'] {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    button {
      grid-column: span 3;
      &:nth-child(n + 5) {
        grid-column: span 4;
      }
    }
  }
  .start span {
    font-size: 12px;
    min-height: 36px;
    padding: 5px 11px 5px 8px;
  }
}
</style>
