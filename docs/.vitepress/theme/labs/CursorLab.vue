<script setup lang="ts">
import { ref } from 'vue'
import LabFrame from './LabFrame.vue'

const after = ref(7)
const high = ref(0)
const note = ref('从修订 7 开始。先让增量 9 抢在 8 前面到达。')
const log = ref<string[]>([])
function reset() {
  after.value = 7
  high.value = 0
  log.value = []
  note.value = '从修订 7 开始。先让增量 9 抢在 8 前面到达。'
}
function receive(seq: number, full = false) {
  const item = (full ? '快照 ' : '增量 ') + seq
  log.value = [...log.value.slice(-4), item]
  if (seq <= after.value) note.value = item + ' 已经过期或重复，忽略。'
  else if (after.value === 11) note.value = '任务已经终结，报告协议冲突。'
  else if (full && seq < high.value) note.value = '快照没有覆盖已见过的最高修订，继续等待。'
  else if (!full && (high.value || seq !== after.value + 1)) {
    high.value = Math.max(high.value, seq)
    note.value = '进入补读模式。暂不应用增量，请取至少覆盖修订 ' + high.value + ' 的权威快照。'
  } else {
    after.value = seq
    high.value = 0
    note.value = item + ' 已应用。' + (seq === 11 ? '工单编号已确认。' : '从此位置续传。')
  }
}
</script>

<template>
  <LabFrame
    title="修订 9 比 8 先到"
    class="cursor-lab"
    note="这里采用保守策略，发现跳号就暂停增量，直到快照覆盖缺口。序号只在同一个任务内比较。"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <div class="sequence" aria-hidden="true">
      <div
        v-for="seq in [7, 8, 9, 10, 11]"
        :key="seq"
        :class="{ received: seq <= after, pending: seq === high, gap: seq > after && seq < high }"
      >
        {{ seq }}
      </div>
    </div>
    <div class="lab-metrics">
      <span
        ><b>{{ after }}</b
        >已提交游标</span
      >
      <span
        ><b>{{ high || '—' }}</b
        >缺口期最高修订</span
      >
    </div>
    <div class="cursor-buttons">
      <button
        v-for="i in [9, 8, 10, 13]"
        :key="i"
        type="button"
        :disabled="i === 13 && after !== 11"
        @click="receive(i)"
      >
        增量 {{ i }}
      </button>
    </div>
    <div class="cursor-buttons">
      <button v-for="i in [8, 9, 11]" :key="i" type="button" @click="receive(i, true)">
        快照 {{ i }}
      </button>
    </div>
    <div class="lab-feedback" role="status">
      {{ note }}
      <div v-if="log.length">{{ log.join(' → ') }}</div>
    </div>
  </LabFrame>
</template>

<style lang="scss" scoped>
.cursor-lab {
  .sequence {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
    > div {
      display: grid;
      place-items: center;
      height: 50px;
      border: 1px solid var(--rim);
      border-radius: 8px;
      color: var(--dim);
      transition: background-color 0.3s;
      &.received {
        color: var(--bg);
        background-color: var(--blue);
      }
      &.pending {
        color: var(--caution);
        border-color: currentColor;
      }
      &.gap {
        background: repeating-linear-gradient(125deg, var(--wash) 0 5px, transparent 5px 10px);
      }
    }
  }
  .cursor-buttons {
    margin-top: 14px;
    gap: 5px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    button {
      color: var(--blue);
      background: var(--panel);
      border: 1px solid var(--rim);
      padding-inline: 2px;
      font-size: 13px;
    }
    & + .cursor-buttons {
      margin-top: 6px;
      grid-template-columns: repeat(3, 1fr);
    }
  }
  .lab-feedback div {
    font-size: 12px;
    color: var(--dim);
  }
}
</style>
