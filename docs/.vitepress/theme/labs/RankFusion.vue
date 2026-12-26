<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'

const names = ['旧复盘', '缺栈规程', '焦点规程']
const selected = ref(1)
const order = [0, 1, 2]
const columns = [order, [1, 0, 2], order]
const rank = computed(() => columns.map((column) => 1 + column.indexOf(selected.value)))
const score = computed(() => 1 / (60 + rank.value[0]) + 1 / (60 + rank.value[1]))
</script>

<template>
  <LabFrame
    class="ranking"
    title="跟踪 Q1 的一条资料"
    note="点任一条看它在三列里的位置。前两名融合分相同，脚本按来源标识破同分。"
  >
    <div class="rank-chart">
      <div v-for="(column, i) in columns" :key="i">
        <div class="rank-label">{{ ['BM25', '教学向量', '融合后'][i] }}</div>
        <button
          type="button"
          v-for="id in column"
          :key="id"
          :aria-pressed="id === selected"
          :aria-label="['BM25', '教学向量', '融合后'][i] + '，' + names[id]"
          @click="selected = id"
        >
          {{ names[id] }}
        </button>
      </div>
      <svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true">
        <g v-for="(start, i) in [24, 62]" :key="i">
          <path
            v-for="id in order"
            :key="id"
            :class="{ lit: selected === id }"
            :d="
              'M' +
              start +
              ' ' +
              (25 + 50 * columns[i].indexOf(id)) +
              'l14 ' +
              50 * (columns[i + 1].indexOf(id) - columns[i].indexOf(id))
            "
          />
        </g>
      </svg>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <b>{{ names[selected] }}</b
      >　1/{{ 60 + rank[0] }} + 1/{{ 60 + rank[1] }} ≈ {{ score.toFixed(5) }}
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.ranking {
  .rank-chart {
    display: grid;
    position: relative;
    grid-template-columns: repeat(3, 24%);
    justify-content: space-between;
    text-align: center;
    .rank-label {
      font-size: 13px;
      color: var(--dim);
      margin-bottom: 8px;
    }
    button {
      display: block;
      width: 100%;
      margin-block: 3px 6px;
      height: 44px;
      padding: 0 2px;
      font-size: clamp(12px, 3cqi, 14px);
      background: var(--panel);
      box-shadow: inset 0 0 0 1px var(--rim);
      &[aria-pressed='true'] {
        background: var(--blue);
        color: var(--bg);
      }
    }
    svg {
      position: absolute;
      bottom: 3px;
      height: 150px;
      width: 100%;
      pointer-events: none;
    }
    path {
      stroke: var(--rim);
      stroke-width: 1.5;
      vector-effect: non-scaling-stroke;
    }
    path.lit {
      stroke: var(--blue);
      stroke-width: 2.5;
      animation: ink 0.35s var(--ease-out);
    }
  }
}
@keyframes ink {
  from {
    opacity: 0.2;
  }
}
</style>
