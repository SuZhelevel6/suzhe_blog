<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { river } from './facts'

const props = defineProps<{ paused: boolean }>()
const month = ref(3)
const selected = ref(-1)
const playing = ref(false)
const months = Array.from({ length: 8 }, (_, i) => i + 5)
const totals = months.map((_, i) => river.reduce((n, row) => n + row.values[i], 0))
const monthButtons = ref<HTMLButtonElement[]>([])
const chart = ref<HTMLElement>()
const ink = [
  ['#85f7ed', '#36abc9', '#408bed'],
  ['#7bafff', '#3472eb', '#364acc'],
  ['#c3a4ff', '#9464ef', '#6c45c9'],
  ['#ffadeb', '#e465c5', '#ad4aa9'],
  ['#9aa7e3', '#4b548d', '#31345e'],
]
const fmt = (n: number) => n.toLocaleString('en-US')
const detail = computed(() => river.map(({ values }) => {
  const n = values[month.value]
  return { n, share: (n * 100 / totals[month.value]).toFixed(1) + '%' }
}))

// An equal thickness represents 100% at each month. Only the baseline moves.
// Every boundary uses the same Bézier handles so adjacent bands meet exactly.
const baseline = [76, 26, 66, 41, 97, 55, 24, 79]
const bands = [baseline]
const height = 210
for (const { values } of river) {
  const previous = bands.at(-1)!
  bands.push(values.map((n, i) => previous[i] + n * height / totals[i]))
}
function curve(values: number[], reverse = false) {
  const y = reverse ? [...values].reverse() : values
  const sign = reverse ? -1 : 1
  let x = reverse ? 1000 : 0
  let path = (reverse ? 'L' : 'M') + x + ' ' + y[0]
  x += sign * 62.5
  path += ' H' + x
  for (let i = 1; i < y.length; i++) {
    const mid = x + sign * 62.5
    x += sign * 125
    path += ' C' + [mid, y[i - 1], mid, y[i], x, y[i]].join(' ')
  }
  return path + ' H' + (reverse ? 0 : 1000)
}
const layers = river.map((_, i) => ({
  area: curve(bands[i]) + curve(bands[i + 1], true) + 'Z',
  // Fine strands follow the same proportions as their ribbon.
  lines: Array.from({ length: 11 }, (_, k) =>
    curve(bands[i].map((y, j) =>
      +(y + (bands[i + 1][j] - y) * (1 - Math.cos(Math.PI * k / 11)) / 2).toFixed(2),
    )),
  ),
}))

let timer: number | undefined
function stop() {
  playing.value = false
  window.clearInterval(timer)
}
function toggle() {
  if (playing.value) return stop()
  playing.value = true
  timer = window.setInterval(() => {
    if (document.hidden) return
    const rect = chart.value?.getBoundingClientRect()
    if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) return stop()
    month.value = (month.value + 1) % months.length
  }, 1800)
}
watch(() => props.paused, stop)
onUnmounted(stop)

function select(i: number) {
  stop()
  month.value = i
}
function scrub(event: PointerEvent) {
  if (!(event.buttons & 1) || !chart.value) return
  const { left, width } = chart.value.getBoundingClientRect()
  select(Math.min(7, Math.max(0, Math.floor((event.clientX - left) * 8 / width))))
}
function move(index: number) {
  select((index + months.length) % months.length)
  monthButtons.value[month.value].focus({ preventScroll: true })
}
</script>

<template>
  <div v-if="river.length" class="river" :class="{ flowing: playing && !paused, still: paused }">
    <div class="river-head">
      <div :aria-live="playing ? 'off' : 'polite'">
        <strong>{{ months[month] }} 月</strong>
        <span>{{ fmt(totals[month]) }} 条发言</span>
      </div>
      <button type="button" class="river-play" @click="toggle">
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
          <path v-if="playing" d="M3 2h3.4v12H3zm6.6 0H13v12H9.6z"/>
          <path v-else d="M4 2 14 8 4 14z"/>
        </svg>
        {{ playing ? '暂停播放' : '逐月播放' }}
      </button>
    </div>
    <div class="river-chart" ref="chart" role="group" aria-label="按月查看发言构成"
      @pointerdown="scrub" @pointermove="scrub"
      @keydown.left.prevent="move(month - 1)" @keydown.right.prevent="move(month + 1)"
      @keydown.home.prevent="move(0)" @keydown.end.prevent="move(7)">
      <svg viewBox="0 0 1000 330" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient v-for="(palette, i) in ink" :key="i" :id="'river-band-' + i"
            x1="0" y1="0" x2=".25" y2="1">
            <stop :stop-color="palette[0]" />
            <stop offset=".42" :stop-color="palette[1]" />
            <stop offset="1" :stop-color="palette[2]" />
          </linearGradient>
          <linearGradient id="river-strand">
            <stop stop-color="white" />
            <stop offset=".25" stop-color="#ffffff" stop-opacity=".3" />
            <stop offset=".6" stop-color="white" />
            <stop offset="1" stop-color="white" stop-opacity=".45" />
          </linearGradient>
        </defs>
        <g v-for="(layer, i) in layers" :key="i" :class="{ low: selected >= 0 && selected !== i }">
          <path :d="layer.area" :fill="'url(#river-band-' + i + ')'" />
          <path v-for="(line, k) in layer.lines" :key="k" :d="line" fill="none"
            stroke="url(#river-strand)" :stroke-width="k ? 0.72 : 1.35"
            :opacity="k === 0 ? .9 : k % 3 ? .26 : .51" />
          <path class="thread" :d="layer.lines[i + 2]" fill="none" stroke="white" stroke-width="1.3"
            :style="{ animationDuration: (8 + i * 1.2) + 's' }" opacity=".8" />
        </g>
      </svg>
      <div class="cursor" aria-hidden="true" :style="{ left: (month + .5) * 12.5 + '%' }">
        <i v-for="(_, i) in layers" :key="i"
          :style="{ top: (bands[i][month] + bands[i + 1][month]) / 6.6 + '%', background: ink[i][0] }"
          :class="{ low: selected >= 0 && selected !== i }" />
      </div>
      <button v-for="(n, i) in months" :key="n" type="button" ref="monthButtons"
        :aria-pressed="month === i" :aria-label="n + ' 月，' + totals[i] + ' 条发言'"
        :tabindex="month === i ? 0 : -1" @click="e => { if (!e.detail) select(i) }">
        <span>{{ n }} 月</span>
      </button>
    </div>
    <div class="river-legend" role="group" aria-label="聚焦发言类别">
      <button v-for="(item, i) in river" :key="item.name" type="button"
        :style="{ '--tone': ink[i][0] }" :aria-pressed="selected === i"
        @click="selected = selected === i ? -1 : i">
        <span>{{ item.name }}</span>
        <strong>{{ detail[i].share }}</strong>
        <small>{{ fmt(detail[i].n) }} 条</small>
      </button>
    </div>
    <p class="river-note" aria-live="polite">
      {{ selected === -1 ? '色带厚度代表当月占比。按图例顺序，每条发言只归入首个匹配类别。拖动切换月份，点选图例看规则。' : river[selected].name + ' · ' + river[selected].rule }}
    </p>
  </div>
</template>

<style scoped>
.river {
  margin-top: 36px;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}
.river button { cursor: pointer; padding: 0; border: none; background: none; color: inherit; font: inherit; }
.river button:focus-visible { outline: 2px solid var(--cyan); outline-offset: 3px; }
.river-head, .river-head > div, .river .river-play { display: flex; align-items: center; }
.river-head { justify-content: space-between; }
.river-head strong { font-size: clamp(20px, 2vw, 28px); font-weight: 550; }
.river-head span { color: var(--dim); font-size: 15px; margin-left: 20px; }
.river .river-play {
  gap: 8px;
  font-size: 14px;
  border: 1px solid #b4caff44;
  border-radius: 40px;
  min-height: 38px;
  padding-inline: 16px;
}
.river-play svg { height: 16px; width: 16px; color: var(--cyan); }
.river .river-play:hover { background: #c5d4ff10; border-color: #b4caff88; }
.river-chart {
  position: relative;
  display: flex;
  margin: 18px 0 32px;
  height: clamp(235px, 31vw, 434px);
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  background: radial-gradient(ellipse, #1a1e5266, transparent 69%);
}
.river-chart svg, .cursor {
  position: absolute;
  pointer-events: none;
  width: 100%;
  height: calc(100% - 40px);
}
.river-chart g, .cursor i { transition: opacity .35s; }
.river-chart .low { opacity: .22; }
.thread { stroke-dasharray: 7 113 2 33 52 198; }
.flowing .thread { animation: glide 8s linear infinite; }
@keyframes glide { to { stroke-dashoffset: -810; } }
.cursor {
  width: 1px;
  background: linear-gradient(transparent, #ffffffee 14%, white 90%, #adf9ff);
  box-shadow: 0 0 12px #fff6;
  transition: left .38s;
}
.cursor i {
  position: absolute;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 8px;
  border-radius: 100%;
  border: 1.5px solid white;
  box-shadow: 0 0 4px #0a0e5370, 0 0 12px #fffc;
  transition: top .38s, opacity .35s;
}
.river-chart button {
  display: flex;
  width: 12.5%;
  flex-direction: column;
  justify-content: end;
  align-items: center;
  font-size: 14px;
  line-height: 26px;
  color: var(--muted);
}
.river-chart button span { white-space: nowrap; }
.river-chart button:hover { color: white; }
.river-chart button[aria-pressed=true] { color: var(--cyan); font-weight: 600; }
.river-legend {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  border-block: 1px solid #c0caff24;
}
.river-legend button {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 10px;
  padding: 20px 4px 20px 2vw;
  align-items: baseline;
  text-align: left;
  position: relative;
  border-bottom: 2px solid transparent;
}
.river-legend button:is(:hover, [aria-pressed=true]) {
  background: linear-gradient(transparent, #bfc0ff0d);
  border-color: var(--tone);
}
.river-legend span {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  color: var(--dim);
  gap: 9px;
  font-size: 14px;
}
.river-legend span::before {
  content: '';
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--tone);
  box-shadow: 0 0 14px color-mix(in srgb, var(--tone) 60%, transparent);
}
.river-legend strong { font-size: clamp(20px, 2vw, 29px); font-weight: 500; line-height: 1.3; }
.river-legend small { color: var(--muted); font-size: 13px; }
.river .river-note { margin: 18px 0 0; min-height: 2em; font-size: 13px; line-height: 1.75; color: var(--muted); text-wrap: pretty; }
@media (min-width: 641px) and (max-width: 900px) {
  .river-legend button { grid-template-columns: 1fr; gap: 4px; }
  .river .river-note { min-height: 3.5em; }
}
@media (max-width: 640px) {
  .river-head span { font-size: 13px; margin-left: 12px; }
  .river .river-play { font-size: 13px; padding-inline: 12px; min-height: 36px; }
  .river-chart { margin-block: 10px 18px; }
  .river-chart button { font-size: 12px; }
  .cursor i { height: 6px; width: 6px; }
  .river-legend { grid-template-columns: 1fr; }
  .river-legend button {
    grid-template-columns: 1fr auto 70px;
    padding: 11px 6px;
    gap: 8px;
    align-items: center;
    text-align: right;
  }
  .river-legend span { grid-column: auto; }
  .river-legend strong { font-size: 17px; }
  .river .river-note { min-height: 3.5em; }
}
@media (max-width: 370px) {
  .river .river-note { min-height: 5.25em; }
}
.river:not(.flowing) .thread { opacity: 0; }
.river.still * { transition: none !important; }
@media (prefers-reduced-motion: reduce) {
  .river * { transition: none !important; }
}
</style>
