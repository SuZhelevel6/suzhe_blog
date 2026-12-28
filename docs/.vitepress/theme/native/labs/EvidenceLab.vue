<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { library, queries, retrieve } from './retrieval'
const question = ref(0)
const mode = ref(2)
const k = ref(2)
const budget = ref(128)
const query = computed(() => queries[question.value])
const result = computed(() => retrieve(question.value, mode.value, k.value, budget.value))
function reset() {
  question.value = 0
  mode.value = 2
  k.value = 2
  budget.value = 128
}
</script>
<template>
  <BookLab
    title="实验 11.1　从检索排名到最终输入"
    class="rag-lab"
    note="五段虚构制度材料。分词、三维向量、预算单位和标准段落由人工指定。实时计算 BM25、余弦与倒数排名融合，不调用生成模型。每路仅保留正分。"
    @reset="reset"
  >
    <ChoiceStrip label="查询案例" :items="['制度问答', '错误代码']" v-model="question" />
    <div class="question">
      <b>{{ query.query }}</b>
      <div class="muted">
        标准段落 {{ query.gold }} · 查询词 {{ query.terms.join(' / ') }} · 向量 [{{
          query.vector.join(', ')
        }}]
      </div>
    </div>
    <ChoiceStrip label="排名算法" :items="['BM25', '余弦', 'RRF 融合']" v-model="mode" />
    <div class="knobs">
      <label class="lab-range"
        >取前 K 段<input type="range" min="1" max="5" step="1" v-model.number="k" /><output
          >{{ k }} 段</output
        ></label
      >
      <label class="lab-range"
        >资料预算<input
          type="range"
          min="0"
          max="480"
          step="16"
          v-model.number="budget"
        /><output>{{ budget }}</output></label
      >
    </div>
    <div class="sheet">
      <div v-for="row in result.rows" :key="row.id" class="logline">
        <b :class="row.id === query.gold ? 'accent' : 'muted'">{{ row.position }} · {{ row.id }}</b>
        <div>
          <div>{{ row.text }}</div>
          <span class="muted"
            >{{ row.score.toFixed(mode === 2 ? 5 : 3) }} 分 · {{ row.cost }} 单位</span
          >
          <div v-if="mode === 2" class="muted">
            词项名次 {{ row.l || '无' }} · 向量名次 {{ row.v || '无' }}
          </div>
          <strong :class="row.selected ? 'ok' : row.position > k ? 'muted' : 'warn'">{{
            row.selected ? '进入输入' : row.position > k ? '排名在 K 之外' : '超出剩余预算'
          }}</strong>
        </div>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b
        >已用 {{ result.used }} / {{ budget }} · 参考段落
        {{
          result.rows
            .filter((x) => x.selected)
            .map((x) => x.id)
            .join('、') || '无'
        }}</b
      >
      <div>
        {{
          !result.hit
            ? '前 K 段漏检标准段落，单独增加资料预算无效。'
            : !result.loaded
              ? '前 K 段已命中，但标准段落没有装入，不能据此作答。'
              : '已装入标准段落，可据原文核对回答。'
        }}
      </div>
      <div class="muted">
        本题 Recall@{{ k }} = {{ Number(result.hit) }} · RR@{{ k }} =
        {{ Number(result.mrr.toFixed(3)) }}
      </div>
    </div>
    <details>
      <summary>查看五段索引数据</summary>
      <div class="logline" v-for="doc in library" :key="doc.id">
        <b>{{ doc.id }}</b>
        <div>
          {{ doc.terms }}
          <div class="mono">[{{ doc.vector.join(', ') }}]</div>
        </div>
      </div>
    </details>
  </BookLab>
</template>
<style scoped lang="scss">
.rag-lab {
  .question {
    margin-block: 14px;
  }
  summary {
    color: var(--blue);
    cursor: pointer;
    line-height: 44px;
    font-size: 14px;
  }
}
</style>
