<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { fmt, pct, sources, sum } from '../year-review/data'
import { modelSeries } from './facts'
import { colors, createOrbits, hitOrbit } from './modelOrbits'

const props = defineProps<{ paused: boolean }>()
const periods = ['全年', ...modelSeries[0].counts.map((_, i) => i + 5 + '月')]
const period = ref(0)
const selection = ref(-1)
const counts = computed(() => modelSeries.map(s => period.value ? s.counts[period.value - 1] : sum(s.counts)))
const unknown = modelSeries.length - 1
const identified = modelSeries.slice(0, unknown)
const total = computed(() => sum(counts.value))
const known = computed(() => total.value - counts.value[unknown])
const insight = computed(() => {
  const i = selection.value
  if (i === -1) return '每个光点代表一条发言，点选轨道或名称可聚焦。'
  if (i === unknown) return '外环包含自动选择、未指定和无法确认的配置。'
  return modelSeries[i].name + ' · ' + fmt(counts.value[i]) + ' 条，占全部发言的 ' + pct(counts.value[i], total.value)
})
function select(i: number) {
  selection.value = selection.value === i ? -1 : i
}

const buttons = ref<HTMLButtonElement[]>([])
function change(i: number, focus = false) {
  period.value = Math.max(0, Math.min(i, periods.length - 1))
  if (!counts.value[selection.value]) selection.value = -1
  if (focus) buttons.value[period.value]?.focus({ preventScroll: true })
}
function scrub(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  if (e.type === 'pointerdown' && e.button === 0) el.setPointerCapture(e.pointerId)
  if (!el.hasPointerCapture(e.pointerId)) return
  const { left, width } = el.getBoundingClientRect()
  change(Math.floor((e.clientX - left) / width * periods.length))
}

const canvas = ref<HTMLCanvasElement>()
const reduced = ref(false)
let frame = 0, last = 0, time = 0
let paint: ReturnType<typeof createOrbits> | undefined
let visible = false
let observer: IntersectionObserver
let resize: ResizeObserver
let media: MediaQueryList
function tick(now: number) {
  frame = 0
  if (!visible || document.hidden || props.paused || reduced.value) return
  if (now - last >= 33) {
    if (last) time += Math.min(85, now - last) / 1000
    last = now
    paint?.(time)
  }
  frame = requestAnimationFrame(tick)
}
function refresh() {
  cancelAnimationFrame(frame)
  last = 0
  const el = canvas.value
  if (!el || !visible || !el.clientWidth || document.hidden) return
  const scale = Math.min(window.devicePixelRatio, 2, 1450 / el.clientWidth)
  el.width = Math.round(el.clientWidth * scale)
  el.height = Math.round(el.clientHeight * scale)
  paint = createOrbits(el, counts.value, selection.value)
  paint(time)
  if (!props.paused && !reduced.value) frame = requestAnimationFrame(tick)
}
function motion() { reduced.value = media.matches }
function hit(e: MouseEvent) {
  const rect = canvas.value!.getBoundingClientRect()
  return hitOrbit((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, counts.value)
}
function point(e: PointerEvent) {
  canvas.value!.style.cursor = hit(e) === -1 ? 'default' : 'pointer'
}
onMounted(() => {
  media = window.matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', motion)
  motion()
  observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh() })
  observer.observe(canvas.value!)
  resize = new ResizeObserver(refresh)
  resize.observe(canvas.value!)
  document.addEventListener('visibilitychange', refresh)
})
watch([counts, selection, reduced, () => props.paused], refresh, { flush: 'post' })
onUnmounted(() => {
  cancelAnimationFrame(frame)
  observer.disconnect()
  resize.disconnect()
  media.removeEventListener('change', motion)
  document.removeEventListener('visibilitychange', refresh)
})

// Same annual aggregates as year-review/Usage.vue. The execution view can
// include the same message as the configuration view. Never add those two.
const rankings = [
  {
    name: 'Cursor 执行', source: 0,
    rows: [['Grok 4.5', 1393], ['Composer 2.5', 851], ['Grok 4.6', 677], ['Grok 4.7', 226],
      ['GPT-5 系列', 94], ['Kimi K3', 49], ['其他', 50]],
    note: '只计能完整关联工具调用且执行模型唯一的发言。每条最多计一次，与配置排名有重合。',
  },
  {
    name: 'Cursor 配置', source: 0,
    rows: [['Grok 4.6', 483], ['Kimi K3', 243], ['GPT-5.6 系列', 162], ['Gemini 4 系列', 68],
      ['Grok 4.5', 29], ['Grok 4.7', 22], ['Claude 系列', 21], ['Composer 2.5', 11]],
    note: '取发言时记录的配置。未指定、自动选择和无法确认的标签不参与排名。',
  },
  {
    name: 'Codex 配置', source: 1,
    rows: [['GPT-6 系列', 314], ['GPT-5 系列', 34]],
    note: '取发言所在轮次的配置，按可辨认的模型系列归类。另有 11 条无法确认。',
  },
] as const
const rankingIndex = ref(0)
const ranking = computed(() => rankings[rankingIndex.value])
const population = computed(() => sum(sources[ranking.value.source].messages))
const covered = computed(() => sum(ranking.value.rows.map(row => row[1])))
</script>

<template>
  <div class="model-orbits" :class="{ still: paused || reduced }">
    <div class="orbit-grid">
      <div class="orbit-image">
        <canvas ref="canvas" aria-hidden="true" @click="select(hit($event))" @pointermove="point"></canvas>
        <div class="explain" aria-live="polite">{{ insight }}</div>
      </div>
      <div class="orbit-readout">
        <div class="months" role="group" aria-label="选择模型配置的统计月份"
          @pointerdown="scrub" @pointermove="scrub"
          @keydown.left.prevent="change(period - 1, true)" @keydown.right.prevent="change(period + 1, true)"
          @keydown.home.prevent="change(0, true)" @keydown.end.prevent="change(periods.length - 1, true)">
          <button v-for="(label, i) in periods" :key="label" type="button" ref="buttons"
            :aria-pressed="period === i" :tabindex="period === i ? 0 : -1"
            @click="e => { if (!e.detail) change(i) }">{{ label }}</button>
        </div>
        <div class="share" aria-live="polite">
          <strong>{{ pct(known, total) }}</strong>
          <div><b>{{ periods[period] }}可识别配置</b><span>{{ fmt(known) }} / {{ fmt(total) }} 条发言</span></div>
        </div>
        <div class="legend">
          <div class="col-head"><span>模型家族</span><span>发言条数</span><span>占已识别</span></div>
          <button v-for="(family, i) in identified" :key="family.name" type="button"
            :aria-pressed="selection === i" :disabled="!counts[i]" @click="select(i)"
            :style="{ '--tone': colors[i] }">
            <span><i></i>{{ family.name }}</span>
            <span class="track"><i :style="{ width: pct(counts[i], known) }"></i></span>
            <b>{{ fmt(counts[i]) }}</b>
            <span>{{ counts[i] ? pct(counts[i], known) : '—' }}</span>
          </button>
          <button type="button" class="unmatched" :aria-pressed="selection === unknown" @click="select(unknown)"
            :style="{ '--tone': colors[unknown] }">
            <span><i></i>未识别</span><b>{{ fmt(counts[unknown]) }} 条</b><span>不计入排名</span>
          </button>
        </div>
      </div>
    </div>
    <details>
      <summary>查看全年模型排名</summary>
      <div class="rank-grid">
        <div>
          <div class="switches" role="group" aria-label="查看不同来源的全年模型排名">
            <button v-for="(item, i) in rankings" :key="item.name" type="button"
              :aria-pressed="rankingIndex === i" @click="rankingIndex = i">{{ item.name }}</button>
          </div>
          <div class="coverage" aria-live="polite">可识别 {{ fmt(covered) }} / {{ fmt(population) }} 条 · {{ pct(covered, population) }}</div>
          <div class="rule">{{ ranking.note }}</div>
        </div>
        <div>
          <div v-for="[name, n] in ranking.rows" :key="name" class="ranking">
            <span>{{ name }}</span>
            <span class="track"><i :style="{ width: pct(n, ranking.rows[0][1]) }"></i></span>
            <b>{{ fmt(n) }}</b>
          </div>
        </div>
      </div>
    </details>
  </div>
</template>

<style scoped>
.model-orbits { margin-block: 32px 24px; font-variant-numeric: tabular-nums; color: var(--ink); }
.orbit-grid, .rank-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.34fr) minmax(368px, 1fr);
  align-items: center;
  gap: clamp(30px, 4vw, 64px);
}
.orbit-image { min-width: 0; text-align: center; }
.orbit-image canvas {
  width: 100%;
  aspect-ratio: 640 / 500;
  display: block;
  background: radial-gradient(ellipse at center, #27257942, transparent 70%);
}
.explain, .rule { color: var(--muted); font-size: 13px; line-height: 1.8; }
.explain { min-height: 1.8em; margin-top: 5px; text-wrap: balance; }
.model-orbits button { cursor: pointer; }
.model-orbits button:focus-visible, summary:focus-visible { outline: 2px solid var(--cyan); outline-offset: 3px; }
.months {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  position: relative;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  border-bottom: 1px solid var(--hair);
}
.months button, .legend button {
  padding: 0;
  border: none;
  background: none;
  color: var(--dim);
  font: inherit;
  font-size: 14px;
}
.months button {
  line-height: 42px;
  margin-bottom: -1px;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
}
.months button:hover, .months button[aria-pressed=true] { color: var(--cyan); }
.months button[aria-pressed=true] { border-color: currentColor; text-shadow: 0 0 16px #7af8ff60; }
.share { display: flex; align-items: center; gap: 20px; margin: 26px 0; }
.share strong {
  font-size: clamp(46px, 5vw, 70px);
  font-weight: 500;
  letter-spacing: -.06em;
  line-height: 1.08;
  background: linear-gradient(118deg, #9cf7ff, #ac9aff);
  color: transparent;
  background-clip: text;
}
.share b { font-weight: 500; font-size: 15px; }
.share span { display: block; margin-top: 3px; font-size: 13px; color: var(--dim); }
.legend button, .col-head, .ranking {
  display: grid;
  grid-template-columns: 93px 1fr 56px 64px;
  align-items: center;
  column-gap: 10px;
  text-align: right;
}
.col-head { font-size: 12px; color: var(--muted); margin-bottom: 6px; }
.col-head span:first-child { grid-column: 1 / 3; text-align: left; }
.legend button { width: 100%; min-height: 39px; transition: color .24s; }
.legend button:disabled { cursor: default; opacity: .53; }
.legend button:is(:hover:not(:disabled), [aria-pressed=true]) { color: var(--tone); }
.legend button span:first-child { display: flex; align-items: center; gap: 10px; }
.legend button span:first-child i {
  display: block; height: 7px; width: 7px; border-radius: 50%;
  background: var(--tone); box-shadow: 0 0 12px var(--tone);
}
.legend button[aria-pressed=true] span:first-child i { outline: 1px solid var(--tone); outline-offset: 3px; }
.track { display: block; height: 4px; border-radius: 12px; background: #a3baff17; }
.track i {
  display: block;
  border-radius: 12px;
  background: var(--tone);
  box-shadow: 0 0 12px color-mix(in srgb, var(--tone) 52%, transparent);
  height: 100%;
  transition: width .34s;
}
.legend b, .ranking b { font-weight: 500; color: var(--ink); }
.legend .unmatched {
  border-top: 1px solid var(--hair);
  margin-top: 8px;
  padding-top: 11px;
  grid-template-columns: 1fr auto auto;
  column-gap: 16px;
}
.unmatched span:last-child { font-size: 12px; color: var(--muted); }
.model-orbits details { margin-top: 26px; }
.model-orbits summary { color: var(--cyan); font-size: 14px; cursor: pointer; width: fit-content; }
.rank-grid { margin-top: 24px; align-items: start; }
.coverage { margin: 20px 0 8px; font-size: 15px; }
.rule { max-width: 32em; }
.ranking {
  grid-template-columns: 112px 1fr 48px;
  min-height: 33px;
  --tone: var(--violet);
  color: var(--dim);
  font-size: 14px;
}
.ranking:first-child { --tone: var(--cyan); color: var(--cyan); }
.ranking span:first-child { text-align: left; }
.still .legend button, .still .track i { transition: none; }
@media (max-width: 830px) {
  .orbit-grid, .rank-grid { grid-template-columns: minmax(0, 1fr); gap: 26px; }
  .orbit-image { width: min(100%, 540px); justify-self: center; }
  .orbit-readout { width: min(100%, 540px); justify-self: center; }
  .model-orbits { margin-top: 12px; }
  .model-orbits details { width: min(100%, 540px); margin-inline: auto; }
}
@media (max-width: 480px) {
  .months button { font-size: 12px; }
  .share { gap: 14px; margin: 22px 0; }
  .share strong { font-size: 43px; }
  .share b { font-size: 14px; }
  .share span, .explain { font-size: 12px; }
  .legend button:not(.unmatched), .col-head {
    grid-template-columns: 86px 1fr 50px 53px;
    column-gap: 6px;
  }
  .legend button { font-size: 13px; }
  .legend button span:first-child { gap: 8px; }
  .model-orbits .switches button { padding-inline: 8px; font-size: 12px; }
}
</style>
