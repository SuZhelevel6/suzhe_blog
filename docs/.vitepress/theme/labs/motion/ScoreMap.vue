<script setup lang="ts">
import { ref, computed } from 'vue'
import MotionFrame from './MotionFrame.vue'
import score from './score.json'
const selection = ref(578)
const threshold = ref(0)
const showGrid = ref(false)
const pivots = [2, 194, 386, 578, 770]
const visible = computed(() => score.events.filter((x) => x.strength >= threshold.value))
const object = computed(() => score.events.find((x) => x.frame === selection.value))
const nearest = computed(
  () =>
    [...score.events].sort(
      (a, b) => Math.abs(a.frame - selection.value) - Math.abs(b.frame - selection.value),
    )[0],
)
function choose(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const raw = ((e.clientX - rect.left) / rect.width) * 962
  const candidates = [...visible.value.map((x) => x.frame), ...pivots]
  selection.value = candidates.sort((a, b) => Math.abs(a - raw) - Math.abs(b - raw))[0]
}
function reset() {
  selection.value = 578
  threshold.value = 0
  showGrid.value = false
}
</script>
<template>
  <MotionFrame
    class="score-map"
    title="从 28 个起音里挑 4 个"
    task="打开 100 BPM 网格，观察竖线和蓝柱的偏差。拖高门槛，看看第几根柱子会先消失。点图可吸附到附近的标记。"
    note="蓝柱是起音相对强度，浅色底图为每半秒的 RMS（dBFS，低于 −60 的部分截掉）。金色菱形为选中的四次起音，红色为另定的落爪点。等距网格由 F2 起算，仅供比较。"
    @reset="reset"
  >
    <div
      class="plot"
      @click="choose"
      role="img"
      aria-label="起音强度、每半秒响度和人工选点在 16 秒时间轴上的分布"
    >
      <svg viewBox="0 0 963 197" preserveAspectRatio="none">
        <rect
          v-for="(db, j) in score.rms_dbfs"
          :key="j"
          :x="j * 30"
          :y="181 - Math.max(0, 60 + db) * 1.45"
          :height="Math.max(0, 60 + db) * 1.45"
          width="28"
          fill="#527091"
          opacity=".51"
        />
        <path
          v-if="showGrid"
          :d="Array.from({ length: 27 }, (_, k) => 'M' + (2 + 36 * k) + ' 10V181').join(' ')"
          stroke="#dae4f1"
          stroke-width="1.7"
          stroke-dasharray="5 5"
          opacity=".7"
        />
        <rect
          v-for="n in visible"
          :key="n.frame"
          :x="n.frame - 3"
          :width="6"
          :y="181 - n.strength * 145"
          :height="n.strength * 145"
          fill="#7ebaff"
        />
        <path d="M0 181H963" stroke="#9baec7" />
        <path :d="'M' + selection + ' 25V195'" stroke="#fff" stroke-width="3" />
      </svg>
      <i v-for="n in pivots" :key="n" :style="{ left: (n / 963) * 100 + '%' }" />
      <div>
        <span v-for="n in [0, 4, 8, 12, 16]" :key="n">{{ n }} s</span>
      </div>
    </div>
    <div class="lab-row">
      <label class="lab-check"><input v-model="showGrid" type="checkbox" />100 BPM 网格</label>
      <span>显示 {{ visible.length }} / 28 个起音</span>
    </div>
    <label class="lab-range"
      ><span>强度门槛</span
      ><input
        v-model.number="threshold"
        type="range"
        min="0"
        max="1"
        step=".01"
        aria-label="强度门槛"
      /><output>{{ threshold.toFixed(2) }}</output></label
    >
    <label class="lab-range"
      ><span>检查帧</span
      ><input
        v-model.number="selection"
        type="range"
        min="0"
        max="962"
        step="1"
        aria-label="检查帧"
      /><output>F{{ selection }}</output></label
    >
    <div class="motion-tabs" aria-label="故事节点" role="group">
      <button
        v-for="n in pivots"
        :key="n"
        type="button"
        :aria-pressed="n === selection"
        @click="selection = n"
      >
        F{{ n }}
      </button>
    </div>
    <div class="motion-status">
      <b>{{ (selection / 60).toFixed(3) }} s</b>
      <span v-if="object"
        >起音 {{ object.s }} s · 强度 {{ object.strength.toFixed(3)
        }}{{ object.strength < threshold ? ' · 已过滤' : '' }}</span
      >
      <span v-else
        >{{ selection === 770 ? '落爪。' : '' }}这里没有候选起音，离原记录中最近的 F{{
          nearest.frame
        }}
        相差 {{ Math.abs(selection - nearest.frame) }} 帧。</span
      >
    </div>
  </MotionFrame>
</template>
<style scoped lang="scss">
.plot {
  position: relative;
  border-radius: 12px;
  background: #0d1e32;
  padding-bottom: 25px;
  cursor: crosshair;
  user-select: none;
}
.plot svg {
  display: block;
  height: clamp(110px, 29cqi, 186px);
  width: 100%;
}
.plot i {
  position: absolute;
  top: 6px;
  width: 9px;
  height: 9px;
  background: #f6c580;
  transform: translateX(-50%) rotate(45deg);
  &:first-of-type {
    margin-left: 5px;
  }
  &:last-of-type {
    background: #ff7964;
  }
}
.plot div {
  display: flex;
  justify-content: space-between;
  padding-inline: 7px;
  font-size: 11px;
  color: #d7e1ec;
  position: absolute;
  inset: auto 0 6px;
}
.score-map .lab-row {
  margin-block: 3px;
}
.score-map .motion-tabs {
  margin-top: 8px;
}
.score-map .motion-tabs button {
  flex: 1 1 0;
  padding-inline: 4px;
  font-size: 13px;
}
@container motion (max-width:350px) {
  .score-map .motion-tabs button {
    font-size: 12px;
  }
}
</style>
