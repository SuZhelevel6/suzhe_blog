<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { schedule } from './execution'
const needed = ref(true)
const dependent = ref(false)
const delay = ref(200)
const modes = ['固定串行', '按需分支', '按需并行']
const rows = computed(() =>
  modes.map((name, i) => ({ name, ...schedule(i, needed.value, dependent.value, delay.value) })),
)
function reset() {
  needed.value = true
  dependent.value = false
  delay.value = 200
}
</script>
<template>
  <BookLab
    title="实验 13.1　依赖关系与执行时间"
    note="解析 20 ms、查规程 120 ms、汇总 40 ms。固定方案始终查台账，两个按需方案根据任务要求决定。忽略调度和排队开销，横轴统一以固定串行总时长为准。"
    class="schedule-lab"
    @reset="reset"
  >
    <label class="lab-check"><input type="checkbox" v-model="needed" />本次任务需要台账</label>
    <label class="lab-check"
      ><input type="checkbox" v-model="dependent" />台账查询依赖规程返回的编号</label
    >
    <label class="lab-range"
      >查台账耗时<input type="range" min="40" max="400" step="20" v-model.number="delay" /><output
        >{{ delay }} ms</output
      ></label
    >
    <div class="sheet lane" v-for="row in rows" :key="row.name">
      <div class="lab-row">
        <b>{{ row.name }}</b
        ><span>{{ row.calls }} 次查询 · {{ row.total }} ms</span>
      </div>
      <div class="bar" v-for="s in row.stages" :key="s.name">
        <span>{{ s.name }}</span>
        <div class="meter">
          <i
            :class="{ positive: s.name === '查台账' }"
            :style="{
              marginLeft: (100 * s.start) / rows[0].total + '%',
              width: (100 * s.duration) / rows[0].total + '%',
            }"
          />
        </div>
        <span>{{ s.start }}–{{ s.start + s.duration }}</span>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b
        >分支节省 {{ rows[0].total - rows[1].total }} ms · 并行再节省
        {{ rows[1].total - rows[2].total }} ms</b
      >
      <div>
        按需并行的各步用时合计 {{ rows[2].work }} ms，实际经过 {{ rows[2].total }} ms。{{
          !needed
            ? '跳过无关查询就已获得全部收益。'
            : dependent
              ? '存在前置依赖，必须等待编号。'
              : '两项查询重叠，汇总等待较慢的一支。'
        }}
      </div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.schedule-lab .lane {
  margin: 10px 0;
  padding: 10px 12px;
  .lab-row {
    margin: 0 0 6px;
  }
  .bar {
    display: grid;
    grid-template-columns: 4.4em 1fr 5.1em;
    gap: 6px;
    align-items: center;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    min-height: 23px;
    span:last-child {
      text-align: right;
    }
  }
}
</style>
