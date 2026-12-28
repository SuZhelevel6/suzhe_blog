<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { conversations, fmt, pct, total, words, type Term } from '../year-review/data'
import { seeded } from './sky'

const props = defineProps<{ paused: boolean }>()
const term = defineModel<Term>({ required: true })
const rows = computed(() => [
  { name: '开场', n: term.value[2], base: conversations },
  { name: '后续', n: term.value[1] - term.value[2], base: total - conversations },
])
const canvas = ref<HTMLCanvasElement>()
const n = 14500
let dots = new Float32Array(n * 2)
let target = dots
let raf = 0, origin = dots, started = 0
let observer: IntersectionObserver | undefined
let visible = false, initialized = false

// Sample ink on a local font mask. Each grain flies to a stroke of the next word.
function ink(text: string) {
  const el = document.createElement('canvas')
  el.width = 700
  el.height = 260
  const ctx = el.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 ' + (text.length > 2 ? 186 : 210) + 'px "Songti SC","STSong",serif'
  ctx.fillText(text, 350, 136, 620)
  const mask = ctx.getImageData(0, 0, 700, 260).data
  const pixels: number[] = []
  for (let i = 3; i < mask.length; i += 4) if (mask[i] > 127) pixels.push(i >> 2)
  const rand = seeded()
  const layout = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const k = pixels[Math.floor(rand() * pixels.length)]
    const spread = i % 12 === 0 ? 45 : 2
    layout[2*i] = k % 700 + (rand() - .5) * spread
    layout[2*i+1] = Math.floor(k/700) + (rand() - .5) * spread
  }
  return layout
}
function draw(now: number) {
  const ctx = canvas.value!.getContext('2d')!
  const progress = props.paused ? 1 : Math.min(1, (now - started) / 1150)
  ctx.clearRect(0, 0, 700, 260)
  ctx.globalCompositeOperation = 'lighter'
  const gradient = ctx.createLinearGradient(85, 50, 570, 220)
  gradient.addColorStop(0, '#54ceee')
  gradient.addColorStop(.52, '#aaa3ff')
  gradient.addColorStop(1, '#d990f5')
  ctx.fillStyle = gradient
  ctx.globalAlpha = .74
  for (let i = 0; i < n; i++) {
    const p = Math.max(0, Math.min(1, progress * 1.33 - (i % 34) * .01))
    const u = p * p * (3 - 2 * p)
    const arc = 4 * u * (1-u)
    const j = 2*i
    dots[j] = origin[j]*(1-u) + u*target[j] + arc*((i % 130) - 65)
    dots[j+1] = origin[j+1]*(1-u) + u*target[j+1] - arc*((i % 168) - 84)
    ctx.fillRect(dots[j], dots[j+1], 2, 2)
  }
  if (progress < 1) raf = requestAnimationFrame(draw)
}
function write() {
  if (!visible || !canvas.value) return
  cancelAnimationFrame(raf)
  origin = dots.slice()
  target = ink(term.value[0])
  if (!initialized) {
    const rand = seeded()
    for (let j = 0; j < n; j++) {
      const theta = j * .061, r = rand() * 70
      origin[2*j] = 350 + (230+r) * Math.cos(theta)
      origin[2*j+1] = 130 + (55+r) * Math.sin(theta)
    }
    initialized = true
  }
  started = performance.now()
  draw(started)
}
watch([() => term.value[0], () => props.paused], write)
onMounted(() => {
  observer = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) write()
    else cancelAnimationFrame(raf)
  }, { threshold: .1 })
  observer.observe(canvas.value!)
})
onUnmounted(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
})
</script>

<template>
  <div class="language">
    <div class="constellation" role="group" aria-label="选择词语">
      <button v-for="([word, count], i) in words" :key="word" :aria-pressed="word === term[0]"
        :style="{ fontSize: (2.35 + Math.sqrt(count) * .197) + 'cqw' }" @click="term = words[i]">{{ word }}</button>
    </div>
    <div class="reading" aria-live="polite">
      <canvas ref="canvas" width="700" height="260" aria-hidden="true"></canvas>
      <p>「{{ term[0] }}」出现在 <b>{{ fmt(term[1]) }}</b> 条发言里，占 {{ pct(term[1], total) }}。</p>
      <div class="mentions" v-for="row in rows" :key="row.name">
        <div>{{ row.name }} <small>{{ fmt(row.n) }} / {{ fmt(row.base) }} 条</small><b>{{ pct(row.n, row.base) }}</b></div>
        <span><i :style="{ width: pct(row.n, row.base) }"></i></span>
      </div>
    </div>
  </div>
  <small>点一个词，看它在第一条和后续发言中的占比。字越大，提到它的消息越多。</small>
</template>

<style scoped lang="scss">
.language {
  display: grid; grid-template-columns: 54% 37%; gap: 9%; align-items: center; margin: 54px 0 34px;
}
.constellation {
  display: flex; align-items: center; justify-content: center; flex-wrap: wrap;
  gap: 2.5cqw 3.3cqw; container-type: inline-size; padding: 15px 0;
  button { font-weight: 600; color: #aca4fa; letter-spacing: .02em; line-height: 1.12; min-height: 30px; }
  button:nth-child(3n+1) { color: #95e4f8; }
  button:nth-child(4n) { color: #e3a8ef; }
  button:nth-child(5n) { color: #97ecd5; }
  button[aria-pressed=true], button:hover { color: white; text-shadow: 0 0 20px #70b2ffbb; transform: scale(1.08); }
}
.reading {
  canvas { width: 100%; aspect-ratio: 70 / 26; display: block; filter: drop-shadow(0 0 13px #9a83ff44); }
  p { font-size: 15px; text-align: center; line-height: 1.7; color: var(--dim); margin: 15px 0 26px; }
  b { font-weight: 550; color: var(--ink); }
}
.mentions {
  margin-block: 14px;
  div { display: flex; gap: 16px; align-items: baseline; font-size: 15px; color: var(--dim); }
  b { margin-left: auto; }
  span, i { display: block; height: 5px; background: #ced9ff22; border-radius: 20px; }
  span { margin-top: 8px; }
  i { background: var(--cyan); transition: width .4s; }
  + .mentions i { background: var(--violet); }
}
@media(max-width: 800px) {
  .language { display: block; margin: 30px 0 0; }
  .constellation { gap: 11px 18px; }
  .reading { max-width: 380px; margin: 24px auto 0; }
  .reading canvas { max-height: 128px; object-fit: contain; }
}
</style>
