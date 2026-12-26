<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { withBase } from 'vitepress'
import MotionFrame from './MotionFrame.vue'
import Transport from './Transport.vue'
import { clamp, evaluateLanding, frameAt, stride } from './model'
import { usePlayhead, useStage } from './playhead'

const uid = useId()
const area = ref<HTMLElement>()
const track = ref<HTMLElement>()
const { active } = useStage(area)
const seen = ref(false)
watch(active, (visible) => {
  if (visible) seen.value = true
})
const fps = ref(60)
const { frame, count, elapsed, playing, pause, seek, toggle } = usePlayhead(active, ref(2), fps, 60)
const hitTime = ref(1),
  peakTime = ref(1.25)
const hit = computed(() => frameAt(hitTime.value, fps.value, count.value))
const peak = computed(() => frameAt(peakTime.value, fps.value, count.value))
const shot = computed(() =>
  evaluateLanding(elapsed.value, hit.value / fps.value, peak.value / fps.value),
)
const markers = computed(() => [
  {
    name: '落爪',
    f: hit.value,
    min: Math.round(fps.value * 0.5),
    max: peak.value - Math.ceil(0.16 * fps.value),
  },
  {
    name: '冲到最远',
    f: peak.value,
    min: hit.value + Math.ceil(0.16 * fps.value),
    max: Math.round(1.8 * fps.value),
  },
])
const pos = (n: number) => (100 * n) / (count.value - 1) + '%'
const offset = computed(() => Math.round(1000 * (hit.value / fps.value - 1)))
const pose = computed(() => stride(elapsed.value, hit.value / fps.value))
const crop = computed(() =>
  [(pose.value % 6) * 300, Math.floor(pose.value / 6) * 240, 300, 240].join(' '),
)
const tail = computed(() => {
  const { x, tip, sway: h } = shot.value
  return `M ${tip} ${414 + h} Q ${tip + 68} ${412 - h} ${tip + 180} 414 C ${x - 260} 416 ${x - 222} ${295 + h} ${x - 118} 312`
})
const drawcode = computed(
  () => `fps = ${fps.value}    f = ${frame.value}    t = ${elapsed.value.toFixed(3)} s
hit = ${hit.value}    peak = ${peak.value}    pinned = ${shot.value.pinned}
tail.x = ${shot.value.tip.toFixed(1)}    body.x = ${shot.value.x.toFixed(1)}
pose = ${pose.value}    ${pose.value === 23 ? '脚步停住' : pose.value >= 16 ? '脚步减慢' : '脚步循环'}`,
)
function key(i: number, value: number) {
  const { min, max } = markers.value[i]
  const tick = clamp(Math.round(value), min, max)
  if (i === 0) hitTime.value = tick / fps.value
  else peakTime.value = tick / fps.value
  seek(tick)
}
let drag: number | undefined
function down(e: PointerEvent, i: number) {
  if (!e.isPrimary || e.button !== 0) return
  pause()
  drag = i
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  if (i < 0) move(e)
  else seek(markers.value[i].f)
}
function move(e: PointerEvent) {
  if (drag == null || !track.value) return
  const bounds = track.value.getBoundingClientRect()
  const f = ((e.clientX - bounds.left) / bounds.width) * (count.value - 1)
  if (drag < 0) seek(f)
  else key(drag, f)
}
watch(active, () => (drag = undefined))
onBeforeUnmount(() => (drag = undefined))
function reset() {
  fps.value = 60
  hitTime.value = 1
  peakTime.value = 1.25
  seek(60)
}
</script>
<template>
  <MotionFrame
    class="landing-lab"
    title="时间轴 · 谁先停住？"
    task="把蓝色菱形拖过白色拍点。停在落爪那一帧，再前进几帧，对照尾尖和身体的横坐标。"
    note="用原模型另渲染的前爪和发条鼠，重建 2 秒的教学时间轴。白线固定在第 1 秒，不随关键帧移动。时间从 0 开始，和正片的帧号分开计算。"
    @reset="reset"
  >
    <div ref="area">
      <div class="motion-stage">
        <svg
          viewBox="0 0 960 540"
          role="img"
          aria-label="猫爪落下后，发条鼠向前，红尾巴末端留在原地"
        >
          <defs>
            <radialGradient :id="uid + '-room'" cx="32%" cy="38%" r="85%">
              <stop stop-color="#81502b" />
              <stop offset=".63" stop-color="#251c23" />
              <stop offset="1" stop-color="#0c1323" />
            </radialGradient>
            <linearGradient :id="uid + '-floor'" x2="0" y2="1">
              <stop stop-color="#513426" />
              <stop offset="1" stop-color="#161320" />
            </linearGradient>
          </defs>
          <rect width="960" height="540" :fill="'url(#' + uid + '-room)'" />
          <g fill="#ffdb8a">
            <circle
              v-for="n in 17"
              :key="n"
              :cx="(n * 197) % 960"
              :cy="(n * 37) % 331"
              :r="3 + (n % 4) * 2"
              :opacity="0.06 + (n % 3) * 0.07"
            />
          </g>
          <path d="M0 366H960V540H0Z" :fill="'url(#' + uid + '-floor)'" />
          <path d="M0 415H960" stroke="#e3a966" stroke-opacity=".34" />
          <ellipse :cx="shot.x" cy="418" rx="160" ry="18" fill="#080613" opacity=".61" />
          <path :d="tail" stroke="#ff443e" stroke-width="13" fill="none" stroke-linecap="round" />
          <circle
            :cx="shot.tip"
            :cy="414 + shot.sway"
            r="12"
            fill="#efbf6f"
            stroke="#a64925"
            stroke-width="4"
          />
          <svg
            v-if="seen"
            :viewBox="crop"
            :x="shot.x - 161"
            y="156"
            width="330"
            height="264"
            overflow="hidden"
          >
            <image :href="withBase('/ai-video/stride.webp')" width="1800" height="960" />
          </svg>
          <g
            v-if="seen"
            :transform="
              'translate(315 ' +
              shot.toe +
              ') scale(' +
              (1 + shot.squash) +
              ' ' +
              (1 - shot.squash) +
              ')'
            "
          >
            <image
              :href="withBase('/ai-video/claw.webp')"
              x="-192"
              y="-460"
              width="384"
              height="460"
            />
          </g>
          <g v-if="shot.pinned" stroke-width="2" stroke-dasharray="7 5" stroke="#f5cd87">
            <path v-for="x in [shot.tip, shot.x]" :key="x" :d="'M' + x + ' 424V462'" />
          </g>
          <g v-if="shot.pinned" text-anchor="middle" fill="#fff2d7" font-size="31">
            <text :x="shot.tip" y="499">尾尖</text>
            <text :x="shot.x" y="499">身体</text>
          </g>
          <text x="920" y="64" fill="#ffe2ae" text-anchor="end" font-size="34">
            {{ shot.phase }}
          </text>
        </svg>
      </div>
      <div class="lab-row">
        <label class="rate"
          >帧率<select v-model.number="fps" aria-label="帧率">
            <option v-for="n of [24, 30, 60]" :key="n" :value="n">{{ n }} fps</option>
          </select></label
        >
        <span
          >共 {{ count }} 帧 ·
          {{
            offset === 0 ? '正好踩点' : (offset > 0 ? '晚 ' : '早 ') + Math.abs(offset) + ' ms'
          }}</span
        >
      </div>
      <div
        class="rail"
        @pointermove="move"
        @pointerup="drag = undefined"
        @pointercancel="drag = undefined"
        @lostpointercapture="drag = undefined"
      >
        <div ref="track" class="inside" @pointerdown="down($event, -1)">
          <div class="ruler"><span>0 s</span><span>1 s</span><span>2 s</span></div>
          <i class="beat" :style="{ left: pos(fps) }" />
          <i class="needle" :style="{ left: pos(frame) }" />
          <div v-for="(marker, i) in markers" :key="marker.name" class="line">
            <button
              type="button"
              role="slider"
              :aria-label="marker.name + '关键帧'"
              :aria-valuenow="marker.f"
              :aria-valuemin="marker.min"
              :aria-valuemax="marker.max"
              :aria-valuetext="'第 ' + marker.f + ' 帧'"
              :style="{ left: pos(marker.f) }"
              @pointerdown.stop="down($event, i)"
              @keydown.left.prevent="key(i, marker.f - 1)"
              @keydown.right.prevent="key(i, marker.f + 1)"
              @keydown.down.prevent="key(i, marker.f - 1)"
              @keydown.up.prevent="key(i, marker.f + 1)"
              @keydown.home.prevent="key(i, marker.min)"
              @keydown.end.prevent="key(i, marker.max)"
              @click.stop="seek(marker.f)"
            >
              <i />
            </button>
          </div>
        </div>
      </div>
      <div class="legend">
        <span>◆ 落爪 F{{ hit }}</span
        ><span>◆ 冲到最远 F{{ peak }}</span>
      </div>
      <Transport
        :frame="frame"
        :fps="fps"
        :count="count"
        :playing="playing"
        @seek="seek"
        @toggle="toggle"
      />
    </div>
    <div class="motion-code">{{ drawcode }}</div>
  </MotionFrame>
</template>
<style scoped lang="scss">
.rate,
.legend {
  display: flex;
  gap: 10px;
  align-items: center;
}
.rate select {
  flex: none !important;
}
.rail {
  padding: 0 23px 4px;
  border-radius: 11px;
  color: #e0edff;
  background: #162337;
  user-select: none;
}
.inside {
  position: relative;
  touch-action: pan-y;
  cursor: ew-resize;
  padding: 32px 0 5px;
  background: repeating-linear-gradient(to right, #c6d8fb27 0 1px, transparent 1px 5%);
}
.ruler {
  display: flex;
  justify-content: space-between;
  position: absolute;
  inset: 4px -8px auto;
  font-size: 12px;
}
.needle,
.beat {
  position: absolute;
  top: 27px;
  bottom: 4px;
  width: 2px;
  background: #ff9e61;
  pointer-events: none;
}
.needle {
  z-index: 1;
}
.beat {
  width: 1px;
  background: #fff;
}
.line {
  height: 39px;
  background: #528fe331;
  position: relative;
}
.line + .line {
  margin-top: 3px;
  background: #30c68124;
}
.landing-lab .rail .line button {
  position: absolute;
  transform: translateX(-50%);
  width: 44px;
  padding: 0;
  top: -2px;
  display: grid;
  place-items: center;
  z-index: 2;
  touch-action: none;
  cursor: ew-resize;
  transition: none;
  &:enabled:active {
    transform: translateX(-50%);
  }
  i {
    width: 16px;
    height: 16px;
    transform: rotate(45deg);
    background: #81bcff;
    border: 1.5px solid #fbfaff;
    box-shadow: 0 0 0 3px #10203088;
  }
}
.line + .line button i {
  background: #5ee0bd;
}
.legend {
  font-size: 12px;
  color: var(--blue);
  justify-content: space-between;
  margin-top: 7px;
  flex-wrap: wrap;
}
.legend span + span {
  color: var(--good);
}
</style>
