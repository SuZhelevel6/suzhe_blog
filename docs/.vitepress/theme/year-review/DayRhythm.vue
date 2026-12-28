<script setup lang="ts">
import { computed, ref } from 'vue'
import { fmt, pct, sum } from './data'
import Glyph from './Glyph.vue'

// Hourly histogram only. No dates or session-level timestamps.
const weekdays = [0, 0, 0, 0, 0, 0, 0, 0, 0, 34, 344, 587, 168, 10, 552, 689, 628, 515, 185, 269, 516, 510, 134, 1]
const weekend = [3, 0, 0, 0, 0, 0, 0, 0, 0, 1, 12, 28, 33, 25, 39, 45, 30, 9, 13, 19, 5, 0, 0, 2]
const series = [weekdays.map((n, i) => n + weekend[i]), weekdays, weekend]
const period = ref(0)
const counts = computed(() => series[period.value])
const peak = computed(() => Math.max(...counts.value))
const selected = ref(15)
const hour = (h: number) => String(h).padStart(2, '0')
const x = (i: number) => i * 40 + 20
const y = (i: number) => 210 - 187 * counts.value[i] / peak.value
const path = computed(() => counts.value.map((_, i) => {
  if (!i) return 'M20 ' + y(0)
  const mid = i * 40
  return ['C', mid, y(i - 1), mid, y(i), x(i), y(i)].join(' ')
}).join(' '))
function choose(i: number) {
  period.value = i
  selected.value = counts.value.indexOf(peak.value)
}
function scrub(e: PointerEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  selected.value = Math.max(0, Math.min(23, Math.floor((e.clientX - rect.left) / rect.width * 24)))
}
function move(n: number) { selected.value = (selected.value + n + 24) % 24 }
</script>

<template>
  <section id="hours" class="bound chapter" tabindex="-1">
    <div class="eyebrow">03 <i>/</i> A DAY IN MESSAGES</div>
    <h2>下午三点，我最常开口。</h2>
    <p>把有时间记录的 5,406 条发言折进同一天，最高的一波出现在下午三点到四点，共 734 条。<br class="wide-only" />还有一波在晚上。八点到十点，我又发了 1,031 条，差不多占了五分之一。</p>
    <div class="panel hours-panel">
      <div class="chart-head">
        <strong>24 小时分布</strong>
        <div class="switches" role="group" aria-label="选择星期范围">
          <button v-for="(label, i) in ['全部', '周一至周五', '周末']" :key="label" :aria-pressed="period === i" @click="choose(i)">{{ label }}</button>
        </div>
      </div>
      <div class="hour-summary" aria-live="polite">
        <div class="hour-arrows">
          <button class="circle" aria-label="前一个小时" @click="move(-1)"><Glyph icon="left" /></button>
          <strong>{{ hour(selected) }}:00 – {{ hour(selected + 1) }}:00</strong>
          <button class="circle" aria-label="后一个小时" @click="move(1)"><Glyph icon="right" /></button>
        </div>
        <div><b>{{ counts[selected] }}</b> 条发言 <span>占所选范围 {{ pct(counts[selected], sum(counts)) }}</span></div>
      </div>
      <div class="hours-graph" role="slider" tabindex="0" aria-label="查看每个小时的发言量"
        :aria-valuenow="selected" aria-valuemin="0" aria-valuemax="23" :aria-valuetext="selected + ' 点，' + counts[selected] + ' 条'"
        @pointerdown="scrub" @pointermove="e => { if (e.pointerType === 'mouse' || e.buttons) scrub(e) }"
        @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)"
        @keydown.up.prevent="move(1)" @keydown.down.prevent="move(-1)"
        @keydown.home.prevent="selected = 0" @keydown.end.prevent="selected = 23">
        <svg viewBox="0 0 960 224" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="day-sky">
              <stop stop-color="#8273ff" /><stop offset=".34" stop-color="#81b2ff" />
              <stop offset=".5" stop-color="#7ff4ff" /><stop offset=".67" stop-color="#88acff" />
              <stop offset=".86" stop-color="#d78aff" /><stop offset="1" stop-color="#a383ff" />
            </linearGradient>
            <linearGradient id="sky-alpha" x2="0" y2="1">
              <stop stop-color="white" stop-opacity=".45" /><stop offset="1" stop-color="white" stop-opacity=".03" />
            </linearGradient>
            <mask id="day-fade"><rect width="960" height="224" fill="url(#sky-alpha)" /></mask>
          </defs>
          <path v-for="h in [23, 85, 147, 210]" :key="h" :d="'M0 ' + h + 'h960'" stroke="#a3abde23" />
          <path :d="path + ' L940 210 H20 Z'" mask="url(#day-fade)" fill="url(#day-sky)" />
          <path :d="path" stroke="url(#day-sky)" fill="none" stroke-width="2.6" vector-effect="non-scaling-stroke" />
          <line v-for="(_, i) in counts" :key="i" :x1="x(i)" :x2="x(i)" y1="0" y2="210"
            :stroke="selected === i ? '#c2caffbb' : '#d4cff910'" stroke-dasharray="3 4" />
        </svg>
        <div v-for="(n, i) in counts" :key="i" :class="{ picked: selected === i }"
          :style="{ left: x(i) / 9.6 + '%', top: y(i) / 2.24 + '%' }"></div>
        <span v-for="i in [0, 3, 6, 9, 12, 15, 18, 21, 23]" :key="i" :style="{ left: x(i) / 9.6 + '%' }">{{ hour(i) }}</span>
      </div>
      <small>沿曲线滑动查看每小时的发言量。当前共 {{ fmt(sum(counts)) }} 条，按本地时间统计，不代表在线时长。</small>
    </div>
  </section>
</template>

<style scoped lang="scss">
.hours-panel { background: radial-gradient(ellipse at 65% 60%, #1d265644, transparent 60%), #101124aa; }
.hour-summary, .hour-arrows { display: flex; align-items: center; gap: 18px; }
.hour-summary {
  margin-top: 30px;
  justify-content: space-between;
  font-size: 15px;
  color: var(--dim);
  font-variant-numeric: tabular-nums;
  strong { font-size: 26px; font-weight: 500; color: var(--ink); }
  b { font-size: 26px; color: var(--cyan); font-weight: 500; }
  span { margin-left: 14px; }
}
.hours-graph {
  touch-action: pan-y;
  cursor: crosshair;
  height: clamp(180px, 20vw, 260px);
  position: relative;
  outline-offset: 8px;
  margin: 30px 0 52px;
  &:focus-visible { outline: 2px solid var(--violet); }
  svg { width: 100%; height: 100%; }
  div, span { position: absolute; transform: translate(-50%, -50%); pointer-events: none; }
  div { background: #abaeff; width: 5px; height: 5px; border-radius: 50%; }
  .picked { width: 12px; height: 12px; background: white; box-shadow: 0 0 0 6px #878dff49, 0 0 22px 4px #95aeff; }
  span { top: calc(100% + 12px); color: var(--muted); font: 13px var(--mono); }
}
@media (max-width: 760px) {
  .hour-summary { flex-direction: column; gap: 6px; font-size: 13px; margin-top: 20px; }
  .hour-summary b, .hour-summary strong { font-size: 21px; }
  .hours-graph span { font-size: 11px; }
  .hours-graph div:not(.picked) { width: 3px; height: 3px; }
  .hours-panel .chart-head button { padding-inline: 9px; }
}
@media (max-width: 390px) {
  .hours-panel .chart-head { flex-direction: column; align-items: start; gap: 14px; }
}
</style>
