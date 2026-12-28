<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { collaboration } from './execution'
const share = ref(true)
const changes = ref(false)
const cost = ref(30)
const results = computed(() =>
  ['单个智能体串行', '串行交接', '多角色并行分工', '单个智能体并行调用'].map((name, i) => ({
    name,
    ...collaboration(i, cost.value, share.value, changes.value),
  })),
)
const maxTime = computed(() => Math.max(...results.value.map((x) => x.total)))
function reset() {
  share.value = true
  changes.value = false
  cost.value = 30
}
</script>
<template>
  <BookLab
    title="实验 15.1　任务交接与重复读取"
    note="任务要求两份结论都基于 v3。在教学时钟中，读取一次 40 ms，查规程 120 ms、查现场 180 ms、合并 50 ms。每次交接单独计时，共享快照只传递版本引用。"
    @reset="reset"
  >
    <label class="lab-range"
      >交接耗时<input type="range" min="0" max="120" step="10" v-model.number="cost" /><output
        >{{ cost }} ms</output
      ></label
    >
    <label class="lab-check"
      ><input type="checkbox" v-model="share" />交接时传递不可变快照引用</label
    >
    <label class="lab-check"
      ><input type="checkbox" v-model="changes" />两次独立读取之间发布 v4</label
    >
    <div v-for="r in results" :key="r.name" class="sheet" style="margin-top: 10px">
      <div class="lab-row">
        <b>{{ r.name }}</b
        ><span>{{ r.total }} ms</span>
      </div>
      <div class="meter">
        <i :class="{ negative: r.conflict }" :style="{ width: (100 * r.total) / maxTime + '%' }" />
      </div>
      <div class="hint">
        {{ r.reads }} 次读取 · {{ r.exchanges }} 次交接 · 各步用时合计 {{ r.work }} ms
      </div>
      <div class="mono">规程 v3 + 现场 {{ r.version }}</div>
      <strong :class="r.conflict ? 'warn' : 'ok'">{{
        r.conflict ? '版本冲突，停止合并' : '版本一致，允许合并'
      }}</strong>
    </div>
    <div class="lab-feedback" role="status">
      <b v-if="results[2].conflict">并行方案尚未交付，必须按约定快照补查。</b>
      <b v-else
        >多角色并行比单个串行{{ results[2].total > results[0].total ? '多用' : '节省' }}
        {{ Math.abs(results[0].total - results[2].total) }} ms</b
      >
      <div v-if="!results[2].conflict">
        与单个智能体并行调用相比，交接增加 {{ results[2].total - results[3].total }} ms。
      </div>
      <div>
        {{
          share
            ? '共享一次读取结果需要两个角色都有读取授权。'
            : '并行时两次读取重叠，等待时间可能不变，但消耗和不一致风险会增加。'
        }}
      </div>
    </div>
  </BookLab>
</template>
