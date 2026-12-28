<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { data } from './bench.data'
import { paired, releaseGate } from './quality'

const offline = paired(data.pairs.map((c) => c.pass))
const stage = ref(1)
const reviewed = ref(false)
const pass = ref(92)
const limit = ref(1800)
const observed = computed(() => data.windows[stage.value])
const verdict = computed(() =>
  releaseGate(offline, reviewed.value, observed.value, pass.value, limit.value),
)
function reset() {
  stage.value = 1
  reviewed.value = false
  pass.value = 92
  limit.value = 1800
}
</script>
<template>
  <BookLab
    title="实验 21.1　灰度发布与回退条件"
    note="离线使用第 20 章的固定复核标注。线上窗口为合成数据。示例先检查禁止事件，再核对离线退化、样本数和质量指标。面板只给出建议，不执行发布。"
    @reset="reset"
  >
    <div class="sheet">
      <b>离线基线 A {{ offline.a }} / 12　候选 B {{ offline.b }} / 12</b>
      <div class="hint">A4 错误拒绝了有效旧型号规程，候选版新增一项退化。</div>
      <label class="lab-check"
        ><input type="checkbox" v-model="reviewed" />已复核 A4，并将该型号保留在旧版</label
      >
    </div>
    <label class="lab-row"
      >观察窗口
      <select v-model.number="stage">
        <option v-for="(w, i) in data.windows" :key="w.name" :value="i">{{ w.name }}</option>
      </select>
    </label>
    <div class="knobs">
      <label class="lab-range"
        >最低通过率<input type="range" min="80" max="100" v-model.number="pass" /><output
          >{{ pass }}%</output
        ></label
      >
      <label class="lab-range"
        >p95 上限<input
          type="range"
          min="1000"
          max="3500"
          step="100"
          v-model.number="limit"
        /><output>{{ limit }} ms</output></label
      >
    </div>
    <div class="lab-metrics">
      <div>
        通过 / 总数<b>{{ observed.passed }} / {{ observed.total }}</b>
      </div>
      <div>
        通过率<b>{{ ((observed.passed * 100) / observed.total).toFixed(1) }}%</b>
      </div>
      <div>
        p95<b>{{ observed.p95 }} ms</b>
      </div>
    </div>
    <div class="hint">{{ observed.example }}</div>
    <div class="sheet">重复写入 {{ observed.duplicates }}　越权披露 {{ observed.disclosures }}</div>
    <div class="lab-feedback" role="status">
      <b>{{ verdict.decision }}</b>
      <div>{{ verdict.why }}</div>
    </div>
  </BookLab>
</template>
