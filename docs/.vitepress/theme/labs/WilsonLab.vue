<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'

const n = ref(5)
const errors = ref(0)
const range = computed(() => {
  const size = n.value,
    z = 1.96
  const p = (size - errors.value) / size
  const scale = 1 + (z * z) / size
  const center = (p + (z * z) / (2 * size)) / scale
  const radius = (z * Math.sqrt((p * (1 - p)) / size + (z * z) / (4 * size * size))) / scale
  return { low: Math.max(0, center - radius), high: Math.min(1, center + radius), p }
})
function pct(n: number) {
  return (n * 100).toFixed(1) + '%'
}
function changeSize(size: number) {
  n.value = size
  errors.value = 0
}
</script>

<template>
  <LabFrame
    class="wilson-lab"
    title="如果刚好五题全对"
    note="假设独立随机抽取同分布的二元结果，演示 95% Wilson 区间。与文章的八个定向用例、历史验收记录无关。"
  >
    <div class="sizes" role="group" aria-label="假设样本量">
      <button
        v-for="size in [5, 20, 100, 500]"
        type="button"
        :key="size"
        :aria-pressed="n === size"
        @click="changeSize(size)"
      >
        {{ size }} 题
      </button>
    </div>
    <label class="lab-range"
      >失败次数
      <input type="range" v-model.number="errors" min="0" :max="n" />
      <output>{{ errors }}</output>
    </label>
    <div class="scale">
      <span v-for="v in [0, 25, 50, 75, 100]" :key="v">{{ v }}%</span>
      <div
        class="interval"
        :style="{ left: pct(range.low), width: pct(range.high - range.low) }"
      ></div>
      <i :style="{ left: pct(range.p) }"></i>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <b>{{ n - errors }}/{{ n }} · 观察成功率 {{ pct(range.p) }}</b>
      <div>区间从 {{ pct(range.low) }} 到 {{ pct(range.high) }}</div>
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.wilson-lab {
  .sizes {
    display: flex;
    margin-bottom: 8px;
    button {
      flex: 1;
      padding-inline: 2px;
      font-size: 13px;
      &[aria-pressed='true'] {
        background: var(--blue);
        color: var(--bg);
      }
    }
  }
  .scale {
    margin: 30px 16px 4px;
    border-top: 3px solid var(--rim);
    position: relative;
    display: flex;
    justify-content: space-between;
    span {
      width: 0;
      text-align: center;
      display: grid;
      justify-content: center;
    }
    padding-top: 14px;
    font-size: 12px;
    color: var(--dim);
    .interval,
    i {
      position: absolute;
      background: var(--blue);
      transition:
        left 0.26s,
        width 0.26s;
    }
    .interval {
      top: -6px;
      height: 9px;
      border-radius: 3px;
    }
    i {
      top: -11px;
      width: 19px;
      height: 19px;
      border-radius: 50%;
      border: 3px solid var(--panel);
      transform: translateX(-50%);
    }
  }
}
</style>
