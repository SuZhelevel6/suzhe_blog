<script setup lang="ts">
import { computed, ref } from 'vue'
import { radar, radarBases } from './facts'

defineProps<{ paused: boolean }>()
const periods = ['5–8 月', '9–12 月']
const labels = ref<HTMLButtonElement[]>([])
const axes = radar.map(({ name, rule, values }) => {
  const percentages = values.map((n, i) => 100 * n / radarBases[i])
  return { name, rule, values, percentages, change: percentages[1] - percentages[0] }
})
const chosen = ref(axes.reduce((best, d, i) =>
  Math.abs(d.change) > Math.abs(axes[best].change) ? i : best, 0))
const current = computed(() => axes[chosen.value])
const delta = computed(() => {
  const n = Number(current.value.change.toFixed(1))
  return (n > 0 ? '+' : '') + n.toFixed(1)
})

const radius = 200
function point(axis: number, distance: number) {
  const angle = Math.PI / 3 * axis
  return {
    x: +(distance * Math.sin(angle)).toFixed(2),
    y: +(-distance * Math.cos(angle)).toFixed(2),
  }
}
function outline(points: ReturnType<typeof point>[]) {
  return points.map(({ x, y }) => x + ',' + y).join(' ')
}
const rings = [20, 40, 60, 80, 100].map(pct =>
  outline(axes.map((_, i) => point(i, radius * pct / 100))),
)
const polygons = periods.map((_, i) =>
  axes.map(({ percentages }, j) => point(j, radius * percentages[i] / 100)),
)
function labelPosition(i: number) {
  return {
    left: 50 + point(i, 280).x / 6.4 + '%',
    top: 50 + point(i, 235).y / 5.2 + '%',
  }
}
function choose(index: number) {
  chosen.value = (axes.length + index) % axes.length
  labels.value[chosen.value].focus({ preventScroll: true })
}
</script>

<template>
  <div v-if="axes.length" class="radar" :class="{ still: paused }">
    <div class="radar-plot" role="group" aria-label="选择对比维度"
      @keydown.left.prevent="choose(chosen - 1)" @keydown.right.prevent="choose(chosen + 1)"
      @keydown.up.prevent="choose(chosen - 1)" @keydown.down.prevent="choose(chosen + 1)">
      <svg viewBox="-320 -260 640 520" aria-hidden="true">
        <defs>
          <radialGradient id="radar-glow">
            <stop stop-color="#6872ff" stop-opacity=".24" />
            <stop offset=".7" stop-color="#6e67ff" stop-opacity=".09" />
            <stop offset="1" stop-color="#5959ff" stop-opacity="0" />
          </radialGradient>
          <linearGradient v-for="(_, i) in periods" :key="i" :id="'radar-fill-' + i"
            x1=".12" y1="0" x2=".76" y2="1">
            <stop :stop-color="i ? 'var(--cyan)' : 'var(--violet)'" stop-opacity=".35" />
            <stop offset="1" :stop-color="i ? '#447aff' : '#c967ff'" stop-opacity=".07" />
          </linearGradient>
        </defs>
        <circle r="252" fill="url(#radar-glow)" />
        <g fill="none" stroke="#abaeff">
          <circle r="209" stroke-opacity=".12" />
          <circle r="215" opacity=".5" stroke-dasharray="1 6.5" stroke-width="4" />
          <polygon v-for="(r, i) in rings" :key="i" :points="r" :opacity="i === 4 ? .49 : .25" />
          <path v-for="(_, i) in axes" :key="i" :transform="'rotate(' + i * 60 + ')'"
            d="M0 0V-200" stroke-opacity=".4" stroke-dasharray="3 4" />
        </g>
        <g :transform="'rotate(' + chosen * 60 + ')'">
          <path d="M0 0 -52 -189 A196 196 0 0 1 52 -189Z" fill="#c7dfff" opacity=".04" />
          <path d="M0 0V-211" stroke="white" stroke-width="1.3" opacity=".8" />
          <path d="M-23 -208 Q0 -210 23 -208" class="radar-tip" stroke="var(--cyan)"
            stroke-width="3" stroke-linecap="round" fill="none" />
        </g>
        <g v-for="(points, i) in polygons" :key="i" :class="i ? 'late' : 'early'">
          <polygon :points="outline(points)" :fill="'url(#radar-fill-' + i + ')'" stroke="currentColor"
            :stroke-dasharray="i ? 'none' : '7 6'" stroke-width="3" stroke-linejoin="round" />
          <g v-for="(pt, j) in points" :key="j" :transform="'translate(' + pt.x + ' ' + pt.y + ')'">
            <circle v-if="chosen === j" r="15" fill="currentColor" opacity=".25" />
            <circle :r="i ? 4.5 : 6.5" stroke="currentColor" :stroke-width="i ? 1 : 2.5"
              :fill="i ? 'currentColor' : '#14132c'" />
          </g>
        </g>
        <!-- Each plotted point and its whole angular sector are clickable. -->
        <path v-for="(_, i) in axes" :key="i" fill="transparent" class="radar-sector"
          d="M0 0 -110 -191 A220 220 0 0 1 110 -191Z" :transform="'rotate(' + i * 60 + ')'"
          @click="chosen = i" />
      </svg>
      <button v-for="(item, i) in axes" :key="item.name" type="button" ref="labels"
        :style="labelPosition(i)" :aria-pressed="chosen === i"
        :tabindex="chosen === i ? 0 : -1" @click="chosen = i">
        {{ item.name }}
      </button>
    </div>

    <div class="radar-readout" aria-live="polite">
      <div class="radar-title">
        <strong>{{ current.name }}</strong>
        <div><b>{{ delta }}</b> 个百分点</div>
      </div>
      <p>{{ current.rule }}</p>
      <div v-for="(period, i) in periods" :key="i" class="radar-row" :class="i ? 'late' : 'early'">
        <div>
          <span>{{ period }}</span>
          <small>{{ current.values[i] }} / {{ radarBases[i] }} 段</small>
          <b>{{ current.percentages[i].toFixed(1) }}%</b>
        </div>
        <div class="radar-meter"><i :style="{ width: current.percentages[i] + '%' }" /></div>
      </div>
      <small class="radar-note">点选维度查看占比。每格 20%，最外层为 100%。一段对话可计入多项。</small>
    </div>
  </div>
</template>

<style scoped>
.radar {
  display: grid;
  grid-template-columns: 55% 39%;
  align-items: center;
  justify-content: space-between;
  margin-top: 36px;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.radar-plot {
  position: relative;
  width: 100%;
  aspect-ratio: 640 / 520;
  user-select: none;
  -webkit-user-select: none;
}
.radar-plot svg { width: 100%; height: 100%; display: block; overflow: visible; }
.radar-tip { filter: drop-shadow(0 0 6px var(--cyan)); }
.radar-sector { cursor: pointer; }
.radar-sector:hover { fill: #ccd7ff08; }
.early { color: var(--violet); }
.late { color: var(--cyan); }
.radar-plot button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding-inline: 4px;
  position: absolute;
  transform: translate(-50%, -50%);
  white-space: nowrap;
  cursor: pointer;
  color: var(--dim);
  font: inherit;
  font-size: clamp(13px, 1.25vw, 16px);
  font-weight: 500;
  background: none;
  border: 0;
  transition: color .25s;
}
.radar-plot button:hover, .radar-plot [aria-pressed=true] {
  color: var(--cyan);
  text-shadow: 0 0 18px #97faff72;
}
.radar-plot button:focus-visible { outline: 2px solid var(--cyan); border-radius: 5px; }
.radar-title, .radar-row > div:first-child {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.radar-title strong { font-size: clamp(24px, 2.2vw, 32px); font-weight: 600; }
.radar-title div { font-size: 13px; color: var(--dim); }
.radar-title b { font-size: clamp(19px, 1.8vw, 26px); color: var(--ink); font-weight: 500; }
.radar-readout p { margin: 10px 0 28px; font-size: 15px; line-height: 1.75; color: var(--dim); text-wrap: pretty; }
.radar-row { margin-block: 18px; }
.radar-row span { display: flex; gap: 9px; align-items: center; font-size: 15px; }
.radar-row span::before { content: ''; width: 20px; border-top: 2px solid currentColor; }
.radar-row.early span::before { border-top-style: dashed; }
.radar-row small { font-size: 13px; color: var(--dim); }
.radar-row b { font-size: 20px; font-weight: 550; }
.radar-meter { height: 6px; margin-top: 9px; border-radius: 5px; background: #ced3ff19; }
.radar-meter i {
  height: 100%;
  display: block;
  background: currentColor;
  box-shadow: 0 0 17px color-mix(in srgb, currentColor 40%, transparent);
  border-radius: inherit;
  transition: width .35s;
}
.radar-note { display: block; margin-top: 28px; font-size: 13px; line-height: 1.8; color: var(--muted); }
.radar.still * { transition: none; }
@media (max-width: 1140px) {
  .radar-readout p { min-height: 3.5em; }
}
@media (max-width: 840px) {
  .radar { display: flex; flex-direction: column; gap: 32px; }
  .radar-plot, .radar-readout { max-width: 510px; width: 100%; }
  .radar-plot button { font-size: 14px; }
  .radar-readout p { margin-bottom: 18px; }
  .radar-note { margin-top: 20px; }
}
@media (max-width: 440px) {
  .radar-plot button { font-size: clamp(11px, 3.1vw, 13px); min-height: 30px; }
  .radar-row span { font-size: 13px; }
  .radar-row b { font-size: 18px; }
}
</style>
