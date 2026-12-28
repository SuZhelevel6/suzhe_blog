<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BookLab from './BookLab.vue'
import { decode, sampleIndex } from './foundation'

const temperature = ref(1)
const top = ref(1)
const counts = ref([0, 0, 0])
const total = computed(() => counts.value.reduce((a, b) => a + b, 0))
const logits = [6, 3, 1].map(Math.log)
const distribution = computed(() => decode(logits, temperature.value, top.value))
function clear() {
  counts.value = [0, 0, 0]
}
watch([temperature, top], clear)
function reset() {
  temperature.value = 1
  top.value = 1
  clear()
}
function sample(count: number) {
  const probs = distribution.value.map((x) => x.prob)
  const temp = counts.value.slice()
  for (let i = 0; i < count; i++) temp[sampleIndex(probs, Math.random())]++
  counts.value = temp
}
</script>
<template>
  <BookLab
    class="decode-lab"
    title="实验 6.1　理论分布与抽样频率"
    note="单次解码的三个候选分数固定为 ln 6、ln 3、0。先调温度再做 Top-p 截断，T = 0 按贪心处理。修改参数会清空样本。"
    @reset="reset"
  >
    <div class="knobs">
      <label class="lab-range"
        >温度 T<input
          type="range"
          min="0"
          max="2"
          step="0.05"
          v-model.number="temperature"
        /><output>{{ temperature.toFixed(2) }}</output></label
      >
      <label class="lab-range"
        >Top-p<input type="range" min="0.05" max="1" step="0.05" v-model.number="top" /><output>{{
          top.toFixed(2)
        }}</output></label
      >
    </div>
    <div class="sheet">
      <div v-for="({ raw, prob }, i) in distribution" :key="i" class="candidate">
        <div class="summary">
          <b>候选 {{ 'ABC'[i] }}</b
          ><span>截断前 {{ (raw * 100).toFixed(2) }}%</span><span>{{ counts[i] }} 次</span>
        </div>
        <div class="measure">
          <span>理论</span>
          <div class="meter"><i :style="{ width: prob * 100 + '%' }" /></div>
          <span>{{ (prob * 100).toFixed(2) }}%</span>
        </div>
        <div class="measure">
          <span>观察</span>
          <div class="meter">
            <i class="positive" :style="{ width: (counts[i] / (total || 1)) * 100 + '%' }" />
          </div>
          <span>{{ total ? ((counts[i] / total) * 100).toFixed(2) + '%' : '—' }}</span>
        </div>
      </div>
    </div>
    <div class="lab-buttons">
      <button type="button" @click="sample(1)">抽 1 次</button>
      <button type="button" class="lab-main" @click="sample(100)">抽 100 次</button>
      <button type="button" @click="sample(10000)">抽 1 万次</button>
      <button type="button" :disabled="!total" @click="clear">清空</button>
    </div>
    <div class="lab-feedback" role="status">
      <b>保留 {{ distribution.filter((x) => x.prob > 0).length }} 个候选 · 共抽样 {{ total }} 次</b>
      <div v-if="total">
        最大绝对频率偏差
        {{
          (
            100 * Math.max(...distribution.map(({ prob }, i) => Math.abs(prob - counts[i] / total)))
          ).toFixed(2)
        }}
        个百分点。
      </div>
      <div v-else>先观察截断后的理论概率，再抽样比较。候选字母没有预设的事实真值。</div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.candidate + .candidate {
  margin-top: 14px;
  border-top: 1px solid var(--rule);
  padding-top: 12px;
}
.candidate {
  .summary {
    display: flex;
    align-items: center;
    gap: 4px 8px;
    flex-wrap: wrap;
    justify-content: space-between;
    margin: 0 0 5px;
    font-size: 13px;
  }
  .measure {
    display: grid;
    grid-template-columns: auto 1fr 5em;
    gap: 10px;
    font-size: 13px;
    align-items: center;
    text-align: right;
  }
}
</style>
