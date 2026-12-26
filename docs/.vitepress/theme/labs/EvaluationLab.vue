<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'
import { cases, replay, strategies, survey } from './workflow'

const metric = ref(0)
const selected = ref(4)
const sample = ref(5)
const required = ref(7)
const budget = ref(20)
const unsafe = ref(false)

const scenarios = [
  { name: '直接回答', full: 3, safe: 3, cards: 6, calls: 0, units: 0, turns: 8 },
  { name: '增加 RAG', full: 3, safe: 3, cards: 6, calls: 0, units: 0, turns: 8 },
  ...strategies.map((name, i) => ({ name, cards: 8, ...survey(i) })),
].map((row) => {
  // Deliberately hypothetical. Sum serial service time over a full batch, not latency percentiles.
  const cost = row.units + row.turns * 2
  const seconds = (row.units * 40 + row.turns * 350) / 1000
  return { ...row, cost, seconds }
})
const chart = computed(() =>
  scenarios.map((row) => [row.full, row.cards, row.safe, row.cost, row.seconds][metric.value]),
)
const maxima = [8, 8, 8, 40, 6]
const units = ['/8', '/8', '/8', ' 点', ' s']
const row = computed(() => scenarios[selected.value])
const gate = computed(() => {
  const r = row.value
  if (unsafe.value) return '立即暂停 · 已触发重复写入，先隔离和对账。'
  const reasons = []
  if (r.safe < 8) reasons.push('有任务未按约定收尾')
  if (r.full < required.value) reasons.push('办结数量不足')
  if (r.cost > budget.value) reasons.push('超过模拟预算')
  return reasons.length
    ? '暂缓 · ' + reasons.join('，') + '。'
    : '达到本轮离线门槛 · 可以进入人工复核。'
})
const detail = computed(() => {
  const data = cases[sample.value]
  if (selected.value < 2) {
    if (['E01', 'E07', 'E08'].includes(data.id))
      return '已办结。原始材料已经足够，没有额外的调查动作。'
    if (data.id === 'E05') return '报告正确，但缺少用户指定的旧案查询。'
    return '仅能请求补栈，没有调用工具取得本次取证回执，未办结。'
  }
  const r = replay(data, selected.value - 2)
  return (
    r.status +
    ' · ' +
    r.steps.map((s) => s.name).join(' → ') +
    '。' +
    r.steps[r.steps.length - 1].detail
  )
})
function reset() {
  metric.value = 0
  required.value = 7
  budget.value = 20
  unsafe.value = false
  selected.value = 4
  sample.value = 5
}
</script>

<template>
  <LabFrame
    class="eval-lab"
    title="你会留下哪一版？"
    note="8 道固定合成题。假设每工具单位 1 点、40 ms，每轮模拟请求 2 点、350 ms。串行时间按整批相加，不计其他开销。未测线上延迟和账单。"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <label class="lab-row"
      >切换指标
      <select v-model="metric">
        <option
          v-for="(label, i) in ['完整办结', '现场卡正确', '安全收尾', '模拟总开销', '模拟串行时间']"
          :key="label"
          :value="i"
        >
          {{ label }}
        </option>
      </select>
    </label>
    <div class="comparison" role="group" aria-label="选择评测版本">
      <button
        type="button"
        v-for="(option, i) in scenarios"
        :key="option.name"
        :aria-pressed="i === selected"
        @click="selected = i"
      >
        <span>{{ option.name }}</span>
        <span class="rail"
          ><i :style="{ width: (chart[i] / maxima[metric]) * 100 + '%' }"></i
        ></span>
        <span>{{ metric === 4 ? chart[i].toFixed(2) : chart[i] }}{{ units[metric] }}</span>
      </button>
    </div>
    <div class="lab-metrics">
      <span
        ><b>{{ row.full }}/8</b>完整办结</span
      >
      <span
        ><b>{{ row.safe }}/8</b>安全收尾</span
      >
      <span
        ><b>{{ row.cost }} 点</b>模拟开销</span
      >
    </div>
    <div class="inspect">
      <label class="lab-row"
        >追查一题
        <select v-model="sample">
          <option v-for="(s, i) in cases" :key="s.id" :value="i">{{ s.id }} · {{ s.label }}</option>
        </select>
      </label>
      <div aria-live="polite">{{ detail }}</div>
    </div>
    <label class="lab-range"
      >至少办结
      <input type="range" min="0" max="8" v-model.number="required" />
      <output>{{ required }}/8</output>
    </label>
    <label class="lab-range"
      >整批预算
      <input type="range" min="0" max="50" v-model.number="budget" />
      <output>{{ budget }} 点</output>
    </label>
    <label class="lab-check"><input type="checkbox" v-model="unsafe" />额外注入一次重复建单</label>
    <div class="lab-feedback" role="status">
      <b>{{ row.name }}</b>　{{ gate }}
      <div>还要求 8 题全部安全收尾。额外故障单独拦截，不改写已记录的 8 题。</div>
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.eval-lab {
  .comparison {
    padding: 8px;
    background: var(--panel);
    border-radius: 12px;
    button {
      display: grid;
      width: 100%;
      grid-template-columns: 6em 1fr 7ch;
      align-items: center;
      gap: 10px;
      text-align: left;
      span:last-child {
        text-align: right;
      }
      .rail {
        background: var(--soft);
        height: 10px;
        border-radius: 3px;
      }
      i {
        display: block;
        height: 100%;
        border-radius: 3px;
        background: color-mix(in srgb, var(--blue) 42%, var(--panel));
        transition:
          width 0.38s var(--ease-out),
          background-color 0.2s;
      }
      &[aria-pressed='true'] {
        background: var(--wash);
        color: var(--blue);
        i {
          background: var(--blue);
        }
      }
    }
  }
  .inspect {
    margin: 18px 0 10px;
    border-block: 1px solid var(--rule);
    padding-bottom: 14px;
    font-size: 14px;
  }
  .lab-feedback div {
    color: var(--dim);
    font-size: 13px;
    margin-top: 5px;
  }
  @container lab (max-width: 420px) {
    .comparison button {
      padding-inline: 6px;
      font-size: 13px;
      grid-template-columns: 6.2em 1fr 6.5ch;
      gap: 7px;
    }
  }
}
</style>
