<script setup lang="ts">
import { computed, ref } from 'vue'
import MotionFrame from './MotionFrame.vue'
import Transport from './Transport.vue'
import { clamp, defaultHandles, easeLabels, eased } from './model'
import { usePlayhead, useStage } from './playhead'
const surface = ref<HTMLElement>(),
  plot = ref<SVGSVGElement>()
const { active } = useStage(surface)
const frames = 121
const { frame, playing, seek, toggle } = usePlayhead(active, ref(frames / 60), ref(60), 36)
const fraction = computed(() => frame.value / (frames - 1))
const handles = ref(defaultHandles()),
  damping = ref(5)
const colors = ['#bbd2f6', '#75afff', '#5be7c9', '#ffd384', '#fda1ed', '#ff836e']
const curves = computed(() =>
  easeLabels.map((_, i) =>
    Array.from({ length: 121 }, (_, j) => eased(i, j / 120, handles.value, damping.value)),
  ),
)
const distance = (i: number) => curves.value[i][frame.value]
const X = (t: number) => 40 + 300 * t,
  Y = (v: number) => 220 - 120 * v
const paths = computed(() =>
  curves.value.map((values) => values.map((v, j) => X(j / 120) + ',' + Y(v)).join(' ')),
)
const target = ref(5)
const val = (n: number) => Number(n.toFixed(2))
let drag = -1
function grab(e: PointerEvent, i: number) {
  if (!e.isPrimary || e.button !== 0) return
  drag = i
  target.value = 5
  ;(e.currentTarget as SVGCircleElement).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  const m = plot.value?.getScreenCTM()
  if (drag < 0 || !m) return
  const pos = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
  handles.value[drag] = {
    x: val(clamp((pos.x - 40) / 300)),
    y: val(clamp((220 - pos.y) / 120, -0.25, 1.35)),
  }
}
function reset() {
  target.value = 5
  handles.value = defaultHandles()
  damping.value = 5
  seek(36)
}
</script>
<template>
  <MotionFrame
    class="ease-lab"
    title="同一秒，谁先到？"
    task="拖动橙色控制点，比较六条轨道。点任意一行可以高亮它的曲线，看哪个红点会冲过终点。"
    note="六条轨道共用 120 个时间间隔，两端都保留，所以共 121 帧。弹簧使用欠阻尼阶跃响应，截到 2 秒时未必静止。可用下方滑块精调控制点。"
    @reset="reset"
  >
    <div ref="surface">
      <div class="race">
        <svg
          ref="plot"
          viewBox="0 0 372 278"
          aria-label="横轴时间，纵轴进度。拖动橙点编辑贝塞尔曲线"
          role="img"
          @pointermove="move"
          @pointerup="drag = -1"
          @pointercancel="drag = -1"
          @lostpointercapture="drag = -1"
        >
          <path
            v-for="x in [0, 0.25, 0.5, 0.75, 1]"
            :key="x"
            :d="'M' + X(x) + ' 16V255 M40 ' + Y(x) + 'H340'"
            fill="none"
            stroke="#acc2de"
            :opacity="x === 0 || x === 1 ? 0.39 : 0.16"
          />
          <g fill="#c7d4e9" font-size="14">
            <text x="15" y="224">0</text>
            <text x="14" y="104">1</text>
            <text x="38" y="271">0 s</text>
            <text x="311" y="271">2 s</text>
            <text x="39" y="15">进度</text>
          </g>
          <polyline
            v-for="(line, i) in paths"
            :key="i"
            :points="line"
            fill="none"
            :stroke="colors[i]"
            :stroke-width="i === target ? 3.6 : 1.6"
            :opacity="i === target ? 1 : 0.43"
          />
          <path
            :d="'M' + X(fraction) + ' 20V249'"
            stroke="#f6eada"
            opacity=".68"
            stroke-dasharray="4 4"
          />
          <circle :cx="X(fraction)" :cy="Y(distance(target))" r="5" fill="#fff" />
          <g v-for="(k, i) in handles" :key="i">
            <line
              :x1="X(i)"
              :y1="Y(i)"
              :x2="X(k.x)"
              :y2="Y(k.y)"
              stroke="#ff9279"
              stroke-width="1.5"
            />
            <circle
              :cx="X(k.x)"
              :cy="Y(k.y)"
              r="7"
              fill="#ff7958"
              stroke="#fff"
              stroke-width="1.6"
            />
            <circle
              class="handle"
              :data-handle="i"
              :cx="X(k.x)"
              :cy="Y(k.y)"
              r="23"
              fill="transparent"
              @pointerdown="grab($event, i)"
            />
          </g>
        </svg>
        <div class="lanes">
          <button
            v-for="(name, i) in easeLabels"
            :key="name"
            type="button"
            :aria-pressed="target === i"
            :style="{ '--tone': colors[i] }"
            @click="target = i"
          >
            <b>{{ name }}</b
            ><span><i :style="{ left: 9 + distance(i) * 52 + '%' }" /></span
            ><output>{{ Math.round(distance(i) * 100) }}%</output>
          </button>
        </div>
      </div>
      <Transport
        :frame="frame"
        :playing="playing"
        :count="frames"
        :fps="60"
        @seek="seek"
        @toggle="toggle"
      />
    </div>
    <div class="motion-status">
      已用 {{ Math.round(100 * fraction) }}% 的时间
      <b>{{ easeLabels[target] }} 走了 {{ Math.round(distance(target) * 100) }}%</b>
    </div>
    <div class="motion-group">
      <template v-for="(point, i) in handles" :key="i">
        <label v-for="coord of ['x', 'y'] as const" :key="coord" class="lab-range">
          <span>点 {{ i + 1 }} · {{ coord }}</span>
          <input
            type="range"
            v-model.number="point[coord]"
            step=".01"
            :min="coord === 'x' ? 0 : -0.25"
            :max="coord === 'x' ? 1 : 1.35"
            :aria-label="'控制点 ' + (i + 1) + ' ' + coord"
            @input="target = 5"
          />
          <output>{{ point[coord].toFixed(2) }}</output>
        </label>
      </template>
    </div>
    <label class="lab-range"
      ><span>弹簧阻尼</span
      ><input
        v-model.number="damping"
        aria-label="弹簧阻尼"
        type="range"
        min="2"
        max="12"
        step=".1"
        @input="target = 4"
      /><output>{{ damping.toFixed(1) }}</output></label
    >
    <div class="motion-code">
      cubic-bezier({{ handles.map((h) => h.x + ', ' + h.y).join(', ') }})
    </div>
  </MotionFrame>
</template>
<style scoped lang="scss">
.race {
  background: #111e30;
  border-radius: 13px;
  display: grid;
  grid-template-columns: 1.12fr 1fr;
  align-items: center;
  padding: 11px 12px;
  gap: 10px;
  color: #f0f6ff;
}
.race svg {
  touch-action: none;
  width: 100%;
  display: block;
  overflow: visible;
}
.handle {
  cursor: grab;
  touch-action: none;
}
.lanes {
  min-width: 0;
}
.race .lanes button {
  width: 100%;
  display: grid;
  grid-template-columns: 5em 1fr 3.1em;
  gap: 2px;
  align-items: center;
  font-size: 12px;
  padding: 0 7px;
  color: #e1e9f4;
  &:hover {
    color: white;
  }
  b {
    font-weight: 550;
    text-align: left;
  }
  output {
    text-align: right;
    color: var(--tone);
  }
  &[aria-pressed='true'] {
    background: #ffffff13;
    color: white;
  }
  span {
    height: 2px;
    background: #b6d9ff42;
    position: relative;
    &:after,
    &:before {
      content: '';
      position: absolute;
      left: 61%;
      background: #cee1fa87;
      top: -9px;
      height: 20px;
      width: 1px;
    }
    &:before {
      left: 9%;
    }
    i {
      width: 12px;
      height: 12px;
      position: absolute;
      top: 50%;
      background: var(--tone);
      transform: translate(-50%, -50%);
      border-radius: 50%;
      box-shadow: 0 0 10px color-mix(in srgb, var(--tone) 36%, transparent);
      z-index: 1;
    }
  }
}
@container motion (max-width:580px) {
  .race {
    grid-template-columns: 1fr;
    padding: 9px;
    gap: 4px;
  }
  .race svg {
    max-width: 376px;
    margin: auto;
  }
}
</style>
