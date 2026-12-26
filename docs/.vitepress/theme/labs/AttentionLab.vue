<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'

const labels = ['主线程', '在等 L', '谁持有 L']
const position = ref(1)
const change = ref(false)
const keys = [
  [1, 0],
  [0, 1],
  [1, 1],
]
const values = computed(() => [[2, 0], [0, 4], change.value ? [10, 0] : [2, 4]])
const weights = computed(() => {
  const [x, y] = keys[position.value]
  const exp = keys.map(([a, b], i) =>
    i <= position.value ? Math.exp((x * a + y * b) / Math.sqrt(2)) : 0,
  )
  const sum = exp.reduce((a, b) => a + b)
  return exp.map((w) => w / sum)
})
const mixed = computed(() =>
  [0, 1].map((k) =>
    values.value.reduce((sum, v, i) => sum + weights.value[i] * v[k], 0).toFixed(4),
  ),
)
</script>

<template>
  <LabFrame
    class="attention"
    title="点一个位置，看它能读到谁"
    note="单个因果注意力头 · 位置标签是便于阅读的短语，向量为人工设定。只改 V₃，Q 与 K 保持固定。"
  >
    <div class="matrix" role="group" aria-label="查询位置">
      <button
        v-for="(label, i) in labels"
        :key="label"
        type="button"
        :aria-pressed="position === i"
        @click="position = i"
      >
        <span>{{ i + 1 }}</span>{{ label }}
      </button>
      <svg viewBox="0 0 300 54" preserveAspectRatio="none" aria-hidden="true">
        <path
          v-for="(w, i) in weights"
          :key="i"
          :d="
            'M' +
            (50 + position * 100) +
            ' 0 C' +
            (50 + position * 100) +
            ' 30 ' +
            (50 + i * 100) +
            ' 24 ' +
            (50 + i * 100) +
            ' 54'
          "
          :style="{ strokeWidth: w * 8 + 'px' }"
        />
      </svg>
      <div v-for="(w, i) in weights" :key="i" class="weight" :style="{ '--share': w * 42 + '%' }">
        <b>{{ w ? (w * 100).toFixed(1) + '%' : '不可见' }}</b>
        <span>V{{ i + 1 }} [{{ values[i].join(', ') }}]</span>
      </div>
    </div>
    <label class="lab-check"
      ><input type="checkbox" v-model="change" />把第三个位置的值改成 [10, 0]</label
    >
    <div class="lab-feedback" aria-live="polite">
      <b>第 {{ position + 1 }} 行输出 [{{ mixed.join(', ') }}]</b>
      <div>
        {{
          position === 2
            ? '三个位置都可见。改动第三个值，观察混合结果。'
            : '因果遮罩把未来位置的权重置零。改动第三个值，这一行不变。'
        }}
      </div>
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.attention {
  .matrix {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 9px;
    text-align: center;
    font-size: 14px;
    margin-bottom: 12px;
    button {
      background: var(--panel);
      border: 1px solid var(--rim);
      padding: 8px 0;
      &[aria-pressed='true'] {
        color: var(--bg);
        background: var(--blue);
      }
      span {
        display: block;
        opacity: 0.85;
        font-size: 12px;
      }
    }
    svg {
      width: 100%;
      height: 55px;
      grid-column: 1/-1;
      path {
        vector-effect: non-scaling-stroke;
        stroke: var(--blue);
        fill: none;
        opacity: 0.6;
        transition: stroke-width 0.3s;
      }
    }
    .weight {
      padding: 10px 0;
      background: color-mix(in srgb, var(--blue) var(--share), var(--panel));
      border-radius: 10px;
      b {
        display: block;
      }
      span {
        font-size: 12px;
      }
    }
  }
  @container lab (max-width: 420px) {
    .matrix {
      column-gap: 4px;
    }
    .matrix button {
      font-size: 13px;
    }
  }
}
</style>
