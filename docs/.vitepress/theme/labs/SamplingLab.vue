<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabFrame from './LabFrame.vue'
import ChoiceStrip from './ChoiceStrip.vue'

const examples = [
  { prompt: '主线程长时间阻塞，系统可能报告…', words: ['ANR', '卡顿', '崩溃'], weights: [6, 3, 1] },
  {
    prompt: '只看到超时和后台慢 SQL，下一步…',
    words: ['归因 SQL', '请求栈', '查旧案'],
    weights: [6, 3, 1],
  },
  {
    prompt: '补入同一时窗的持锁关系，下一步…',
    words: ['查持锁者', '请求栈', '归因 SQL'],
    weights: [8, 1.5, 0.5],
  },
]
const selected = ref(1)
const example = computed(() => examples[selected.value])
const temperature = ref(1)
const topP = ref(1)
const counts = ref([0, 0, 0])
const last = ref(-1)
const total = computed(() => counts.value.reduce((x, y) => x + y, 0))
const probabilities = computed(() => {
  // Presets are already sorted by descending score.
  const logs = example.value.weights.map((w) => Math.log(w))
  const mass =
    temperature.value === 0
      ? [1, 0, 0]
      : logs.map((x) => Math.exp((x - logs[0]) / temperature.value))
  const sum = mass.reduce((x, y) => x + y, 0)
  let kept = 0
  const distribution = mass.map((value) => {
    const p = value / sum
    const take = kept < topP.value - 1e-12
    if (take) kept += p
    return { p, take }
  })
  return distribution.map(({ p, take }) => ({ p, scaled: take ? p / kept : 0 }))
})
function clear() {
  counts.value = [0, 0, 0]
  last.value = -1
}
function sample(count: number) {
  for (let i = 0; i < count; i++) {
    let u = Math.random()
    const index = probabilities.value.findIndex(({ scaled }) => (u -= scaled) < 0)
    last.value = index < 0 ? 0 : index
    counts.value[last.value]++
  }
}
watch([selected, temperature, topP], clear)
function reset() {
  selected.value = 1
  temperature.value = topP.value = 1
  clear()
}
</script>

<template>
  <LabFrame
    title="给同一个问题抽一百次"
    note="单步教学模拟 · 三个标签代表候选，分数人工设定。浅色表示筛选前，深色表示最终概率。改条件会清空计数。"
    class="sampling"
  >
    <template #actions><button type="button" @click="reset()">重置</button></template>
    <ChoiceStrip
      v-model="selected"
      label="输入案例"
      :items="['补全句子', '证据不足', '补入证据']"
    />
    <div class="question">{{ example.prompt }}</div>
    <label class="lab-range"
      >温度 T
      <input type="range" min="0" max="2" step="0.05" v-model.number="temperature" />
      <output>{{ temperature.toFixed(2) }}</output>
    </label>
    <label class="lab-range"
      >Top-p
      <input type="range" min="0.05" max="1" step="0.05" v-model.number="topP" />
      <output>{{ topP.toFixed(2) }}</output>
    </label>
    <div class="bars">
      <div class="prob-row cap">
        <span>候选</span><span>分布</span><span>抽中率</span><span>次数</span>
      </div>
      <div
        v-for="({ p, scaled }, i) in probabilities"
        :key="i"
        :class="['prob-row', { chosen: last === i }]"
      >
        <span>{{ example.words[i] }}</span>
        <div class="track" :aria-label="'筛选前 ' + (p * 100).toFixed(1) + '%'" role="img">
          <i :style="{ width: p * 100 + '%' }"></i><i :style="{ width: scaled * 100 + '%' }"></i>
        </div>
        <span>{{ scaled ? (scaled * 100).toFixed(1) + '%' : '排除' }}</span>
        <span>{{ counts[i] }}</span>
      </div>
    </div>
    <div class="lab-buttons">
      <button type="button" @click="sample(1)">抽 1 次</button>
      <button type="button" class="lab-main" @click="sample(100)">抽 100 次</button>
      <button type="button" :disabled="!total" @click="clear">清空计数</button>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <b v-if="total">共 {{ total }} 次，最后抽到「{{ example.words[last] }}」。</b>
      <template v-if="selected === 1"
        >把温度拉到 0。最高分的「归因 SQL」缺少主线程依赖证据，重复多少次都补不上。</template
      >
      <template v-else-if="selected === 0"
        >保持温度为 1，把 Top-p 调到 0.90。最后一项被排除，前两项重新分配概率。</template
      >
      <template v-else
        >换了输入，这次用 8、1.5 和 0.5 作为初始权重。能追查持锁者，仍需核对等待时长。</template
      >
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.sampling {
  .question {
    margin: 18px 0 8px;
    font-weight: 570;
  }
  .bars {
    padding: 14px;
    background: var(--panel);
    border-radius: 12px;
    margin-top: 10px;
  }
  .prob-row {
    display: grid;
    gap: 12px;
    grid-template-columns: 5em 1fr 6.5ch minmax(4ch, auto);
    align-items: center;
    min-height: 38px;
    font-size: 14px;
    &.cap {
      font-size: 13px;
      color: var(--dim);
      min-height: 24px;
    }
    &.chosen {
      color: var(--blue);
      font-weight: 650;
    }
    span:nth-last-child(-n + 2) {
      text-align: right;
    }
  }
  .track {
    display: grid;
    background: var(--soft);
    gap: 1px;
    border-radius: 4px;
    overflow: hidden;
    i {
      height: 6px;
      transition: width 0.22s var(--ease-out);
      background: color-mix(in srgb, var(--blue) 32%, var(--panel));
      &:last-child {
        background: var(--blue);
        height: 10px;
      }
    }
  }
  @container lab (max-width: 420px) {
    .bars {
      padding: 10px;
    }
    .prob-row {
      font-size: 12px;
      gap: 6px;
      grid-template-columns: 4.8em 1fr 6.3ch 4ch;
    }
  }
}
</style>
