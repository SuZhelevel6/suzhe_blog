<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { data } from './bench.data'
import { paired, type Grade } from './quality'
const cases = data.pairs
const copy = (initial = false) =>
  cases.map((item) => [...(initial ? item.initial || item.pass : item.pass)] as Grade)
const grades = ref<Grade[]>(copy())
const chosen = ref(3)
const selected = computed(() => cases[chosen.value])
const pair = computed(() => grades.value[chosen.value])
const score = computed(() => paired(grades.value))
const changes = computed(
  () => cases.filter((item, i) => item.pass.some((flag, k) => flag !== grades.value[i][k])).length,
)
function reset() {
  grades.value = copy()
  chosen.value = 3
}
</script>
<template>
  <BookLab
    title="实验 20.1　同题配对与判分复核"
    class="paired-lab"
    note="12 组人工构造的固定输出。初评有两组分歧，允许修改判分并即时重算。精确检验仅使用胜负不同的配对，教学样本不代表线上总体。"
    @reset="reset"
  >
    <div class="lab-buttons">
      <button type="button" @click="grades = copy(true)">载入初评</button>
      <button type="button" class="lab-main" @click="grades = copy()">载入复核标注</button>
    </div>
    <div class="hint">每格依次表示 A 和 B。✓ 通过，× 未通过，星号表示与复核标注有分歧。</div>
    <div class="pairs">
      <button
        v-for="(item, i) in cases"
        type="button"
        :key="item.id"
        :aria-pressed="chosen === i"
        @click="chosen = i"
      >
        <b>{{ item.id }}{{ item.pass.some((flag, k) => flag !== grades[i][k]) ? ' *' : '' }}</b>
        <span v-for="(flag, k) in grades[i]" :key="k" :class="flag ? 'ok' : 'warn'">{{
          flag ? '✓' : '×'
        }}</span>
      </button>
    </div>
    <div class="sheet">
      <b>{{ selected.id }}　{{ selected.name }}</b>
      <div class="hint">验收要求　{{ selected.expected }}</div>
      <div v-for="(answer, i) in [selected.a, selected.b]" :key="i" class="logline">
        <b>{{ i === 0 ? 'A' : 'B' }}</b>
        <div>
          {{ answer
          }}<label class="lab-check"
            ><input type="checkbox" v-model="pair[i]" />{{ 'AB'[i] }} 通过</label
          >
        </div>
      </div>
    </div>
    <div class="lab-metrics">
      <div>
        A 通过<b>{{ score.a }} / {{ cases.length }}</b>
      </div>
      <div>
        B 通过<b>{{ score.b }} / {{ cases.length }}</b>
      </div>
      <div>
        改变量<b>{{ (((score.b - score.a) * 100) / cases.length).toFixed(1) }} pp</b>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b>两者通过 {{ score.both }} · 两者失败 {{ score.neither }}</b>
      <div>
        B 改善 {{ score.gain }} 项，退化 {{ score.loss }} 项。{{
          score.p === null ? '无不一致对。' : '双侧精确 p 值为 ' + score.p.toFixed(4) + '。'
        }}
      </div>
      <div>与复核标注不同的任务 {{ changes }} 项。</div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.paired-lab .pairs {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
  margin-bottom: 14px;
  button {
    background: var(--panel);
    padding: 6px 0;
    b {
      display: block;
    }
    span {
      margin-inline: 4px;
    }
    &[aria-pressed='true'] {
      box-shadow: inset 0 0 0 2px var(--blue);
    }
  }
}
@container lab (max-width:450px) {
  .paired-lab .pairs {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
