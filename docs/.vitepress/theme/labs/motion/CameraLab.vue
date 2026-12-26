<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MotionFrame from './MotionFrame.vue'
import ChoiceStrip from '../ChoiceStrip.vue'
import Param from './Param.vue'
import Viewport from './Viewport.vue'
import Transport from './Transport.vue'
import {
  cameraAt,
  defaultLens,
  defaultLayers,
  frameHeight,
  moveLens,
  moves,
  type SceneState,
} from './space'
import { usePlayhead, useStage } from './playhead'

const area = ref<HTMLElement>()
const { active } = useStage(area)
const { frame, count, playing, seek, toggle } = usePlayhead(active, ref(3), ref(30))
const kind = ref(0),
  thirds = ref(true),
  safe = ref(false),
  compensate = ref(false)
const lens = ref(defaultLens()),
  layers = ref(defaultLayers())
const mouse = computed(() => layers.value[2])
const actual = computed(() => {
  const l = moveLens(lens.value, kind.value, frame.value / (count.value - 1))
  if (kind.value < 2 && compensate.value) {
    const oldHeight = frameHeight(Math.hypot(lens.value.distance, lens.value.y), lens.value.fov)
    l.fov = (360 / Math.PI) * Math.atan(oldHeight / 2 / Math.hypot(l.distance, l.y))
  }
  return l
})
const camera = computed(() => cameraAt(actual.value))
const coords = computed(() =>
  [camera.value.x, camera.value.y, camera.value.z].map((v) => v.toFixed(1)).join(', '),
)
const height = computed(() =>
  frameHeight(Math.hypot(actual.value.distance, actual.value.y), actual.value.fov),
)
const state = computed<SceneState>(() => ({
  layers: layers.value,
  lens: actual.value,
  observer: false,
  selected: 2,
  spread: 0,
  yaw: 0,
  pitch: 0,
  zoom: 1,
  progress: 0,
  moving: false,
}))
const descriptions = [
  '看琴键边缘，机位往前，近处放大得更快。',
  '机位往后，周围环境占据更多画面。',
  '相机和目标点一起左右平移，近处横移得更快。',
  '机位绕目标点旋转，看看鼠身侧面的齿轮何时被挡住。',
]
function rack() {
  const c = camera.value,
    l = actual.value,
    p = mouse.value
  const depth =
    ((c.x - l.x) * (c.x - p.x) + c.y * (c.y - p.y - 0.72 * l.scale) + c.z * (c.z - p.z)) /
    Math.hypot(l.distance, l.y)
  lens.value.focus = Math.round(Math.max(1, Math.min(depth, 18)) * 10) / 10
  lens.value.aperture = 8
}
watch(kind, () => seek(0))
function reset() {
  kind.value = 0
  thirds.value = true
  safe.value = false
  compensate.value = false
  lens.value = defaultLens()
  layers.value = defaultLayers()
  seek(0)
}
</script>
<template>
  <MotionFrame
    class="camera-lab"
    title="靠近它，还是放大它？"
    task="先播放一次推镜，再勾选「维持取景高度」重播。观察背景钟面与鼠身的大小关系，也可以停在同一帧来回切换。"
    note="视场角取垂直方向。取景高度量的是穿过目标点、垂直于光轴的平面。橙框内各留 10% 是本例自定的安全范围。景深用深度图近似，光圈为演示强度。滑块设置起始机位。"
    @reset="reset"
  >
    <div class="shot-selector">
      <ChoiceStrip :items="moves" v-model="kind" label="运镜方式" />
    </div>
    <div class="capture hold-shot" ref="area">
      <Viewport :active="active" :state="state" label="从摄影机看向琴键上的发条鼠">
        <svg viewBox="0 0 960 540" aria-hidden="true">
          <path
            v-if="thirds"
            d="M320 0V540 M640 0V540 M0 180H960 M0 360H960"
            fill="none"
            stroke="#fff"
            opacity=".67"
            vector-effect="non-scaling-stroke"
          />
          <rect
            v-if="safe"
            x="96"
            y="54"
            width="768"
            height="432"
            stroke="#ffbb48"
            stroke-dasharray="10 6"
            stroke-width="2"
            fill="none"
          />
        </svg>
      </Viewport>
    </div>
    <div>
      <Transport
        :frame="frame"
        :fps="30"
        :count="count"
        :playing="playing"
        @seek="seek"
        @toggle="toggle"
      />
    </div>
    <div class="motion-status">
      <span
        >机位 <b>({{ coords }})</b></span
      >
      <span
        >视场角 <b>{{ actual.fov.toFixed(1) }}°</b></span
      >
      <span
        >取景高度 <b>{{ height.toFixed(2) }}</b></span
      >
    </div>
    <div class="motion-hint">{{ descriptions[kind] }}</div>
    <div class="motion-checks">
      <label class="lab-check"><input v-model="thirds" type="checkbox" />三分线</label>
      <label class="lab-check"><input v-model="safe" type="checkbox" />安全区</label>
      <label v-if="kind < 2" class="lab-check"
        ><input v-model="compensate" type="checkbox" />维持取景高度</label
      >
    </div>
    <div class="motion-group">
      <Param name="机位横移" v-model="lens.x" :min="-2.8" :max="2.8" />
      <Param name="机位高度" v-model="lens.y" :min="-0.5" :max="5" />
      <Param name="水平距离" v-model="lens.distance" :min="4" :max="14" :step="0.1" :digits="1" />
      <Param name="视场角" v-model="lens.fov" :min="16" :max="74" :step="1" :digits="0" unit="°" />
      <Param
        name="起始方位"
        v-model="lens.angle"
        :min="-65"
        :max="65"
        :step="1"
        :digits="0"
        unit="°"
      />
      <Param name="主体大小" v-model="lens.scale" :min="0.5" :max="2.6" unit="×" />
      <Param name="主体 X" v-model="mouse.x" :min="-3.5" :max="3.5" />
      <Param name="主体 Y" v-model="mouse.y" :min="-2" :max="2" />
      <Param name="主体 Z" v-model="mouse.z" :min="-2" :max="2" />
    </div>
    <div class="motion-tabs">
      <button type="button" @click="rack">对焦到当前鼠身</button>
      <button type="button" @click="lens.aperture = 0">关闭景深</button>
    </div>
    <div class="motion-group">
      <Param name="对焦距离" v-model="lens.focus" :min="1" :max="18" :step="0.1" :digits="1" />
      <Param name="光圈强度" v-model="lens.aperture" :min="0" :max="10" :step="0.1" :digits="1" />
    </div>
  </MotionFrame>
</template>
<style scoped>
.capture {
  margin-top: 12px;
}
.capture svg {
  pointer-events: none;
  position: absolute;
  inset: 0;
}
.motion-tabs {
  margin: 12px 0 0;
}
</style>
