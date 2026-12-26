<script setup lang="ts">
import { computed, ref } from 'vue'
import ChoiceStrip from '../ChoiceStrip.vue'
import MotionFrame from './MotionFrame.vue'
import Param from './Param.vue'
import Transport from './Transport.vue'
import Viewport from './Viewport.vue'
import { defaultLayers, defaultLens, scenePose, type SceneState } from './space'
import { usePlayhead, useStage } from './playhead'

const area = ref<HTMLElement>()
const { active } = useStage(area)
const { frame, count, playing, seek, toggle } = usePlayhead(active, ref(3), ref(30), 44)
const view = ref(0),
  zoom = ref(0.98),
  yaw = ref(51),
  pitch = ref(19),
  spread = ref(0.83)
const layers = ref(defaultLayers()),
  selected = ref(2)
const layer = computed(() => layers.value[selected.value])
const state = computed<SceneState>(() => ({
  layers: layers.value,
  lens: defaultLens(),
  observer: view.value === 0,
  selected: selected.value,
  zoom: zoom.value,
  yaw: yaw.value,
  pitch: pitch.value,
  spread: spread.value,
  progress: frame.value / (count.value - 1),
  moving: true,
}))
const current = computed(() => scenePose(state.value, selected.value))
const pose = computed(() =>
  [current.value.x, current.value.y, current.value.z].map((c) => c.toFixed(2)).join(', '),
)
function orbit(a: number, b: number) {
  yaw.value = a
  pitch.value = b
}
function reset() {
  view.value = 0
  zoom.value = 0.98
  orbit(51, 19)
  spread.value = 0.83
  layers.value = defaultLayers()
  selected.value = 2
  seek(44)
}
</script>
<template>
  <MotionFrame
    class="layers-lab"
    title="拆开一个镜头"
    task="拖动画面转动舞台。选中发条鼠，拉低不透明度，留意右上角的成像。试试只隐藏琴键，谁还在运动？"
    note="这是用 Three.js 重搭的教学舞台。蓝色线框画出相机的取景范围，金色框标出所选层。拆层只改变观察图，右上角保留原位投影。按住 Shift 滚动或拖滑块可以缩放。"
    @reset="reset"
  >
    <div class="shot-selector">
      <ChoiceStrip v-model="view" label="查看方式" :items="['观察者', '摄像机']" />
    </div>
    <div class="projection hold-shot" ref="area">
      <Viewport
        :active="active"
        :state="state"
        :label="view === 0 ? '场外观察相机、投影范围和分离的四层物体' : '摄像机得到的合成画面'"
        @orbit="orbit"
        @zoom="zoom = $event"
        @pick="selected = $event"
      />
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
    <div v-if="view === 0" class="motion-group">
      <Param name="拆层距离" v-model="spread" :min="0" :max="1.5" :step="0.01" />
      <Param name="观察缩放" v-model="zoom" :min="0.6" :max="1.9" :step="0.01" unit="×" />
      <Param name="水平旋转" v-model="yaw" :min="-180" :max="180" :step="1" :digits="0" unit="°" />
      <Param name="俯仰角" v-model="pitch" :min="-56" :max="66" :step="1" :digits="0" unit="°" />
    </div>
    <div class="motion-tabs" aria-label="选择图层" role="group">
      <button
        v-for="(item, index) in layers"
        :key="item.name"
        type="button"
        :aria-pressed="selected === index"
        @click="selected = index"
      >
        {{ item.name }}{{ item.visible ? '' : ' · 隐' }}
      </button>
    </div>
    <div class="motion-status">
      <label class="lab-check"
        ><input v-model="layer.visible" type="checkbox" :aria-label="'显示' + layer.name" />显示{{
          layer.name
        }}</label
      >
      <span
        >当前坐标 <b>({{ pose }})</b></span
      >
    </div>
    <div class="motion-group">
      <Param name="水平 X" v-model="layer.x" :min="-4" :max="4" />
      <Param name="高度 Y" v-model="layer.y" :min="-2.8" :max="2.8" />
      <Param name="纵深 Z" v-model="layer.z" :min="-4" :max="3" />
      <Param name="不透明度" v-model="layer.opacity" :min="0" :max="1" :step="0.01" />
    </div>
    <div class="motion-code">
      position.set({{ pose }}){{ '\n' }}visible = {{ layer.visible }} · opacity =
      {{ layer.opacity.toFixed(2) }}
    </div>
  </MotionFrame>
</template>
<style scoped>
.projection,
.motion-tabs {
  margin-top: 12px;
}
</style>
