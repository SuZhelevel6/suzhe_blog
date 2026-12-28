<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { inspectPath, actions, type Action } from './execution'
const mode = ref(0)
const budget = ref(4)
const moves = ref<Action[]>([])
const trace = computed(() => inspectPath(mode.value, budget.value, moves.value))
function clear() {
  moves.value = []
}
function reset() {
  clear()
  mode.value = 0
  budget.value = 4
}
function act(action: Action) {
  if (!trace.value.stopped) moves.value.push(action)
}
watch([mode, budget], clear)
</script>
<template>
  <BookLab
    title="实验 14.1　观察、行动与停止"
    note="模拟只读工具。每次选择占一轮，包括被验收规则驳回的提议。建议动作来自可检查的确定性策略。切换场景与预算会重开任务。"
    @reset="reset"
  >
    <div class="hint">任务目标　给出与这台设备版本相符的首项检查操作，并提供版本与规程依据。</div>
    <ChoiceStrip label="环境" :items="['资料齐全', '缺少版本', '规程查空']" v-model="mode" />
    <label class="lab-range"
      >决策上限<input type="range" min="1" max="6" v-model.number="budget" /><output
        >{{ budget }} 轮</output
      ></label
    >
    <div class="sheet">
      <div v-if="!trace.history.length">尚无工具回执。选择下一步操作，或采用下方的策略建议。</div>
      <div v-for="(item, i) in trace.history" :key="i" class="logline">
        <b>{{ i + 1 }}</b>
        <div>
          <strong>{{ actions[item.action] }}</strong>
          <div>{{ item.observation }}</div>
        </div>
      </div>
    </div>
    <div class="lab-metrics">
      <div>
        版本证据<b>{{ trace.version ? 'D1' : '缺少' }}</b>
      </div>
      <div>
        规程证据<b>{{ trace.reference ? 'P4' : '缺少' }}</b>
      </div>
      <div>
        剩余轮次<b>{{ budget - moves.length }}</b>
      </div>
    </div>
    <div class="lab-buttons">
      <button
        v-for="(name, key) in actions"
        :key="key"
        type="button"
        :disabled="trace.stopped"
        @click="act(key)"
      >
        {{ name }}
      </button>
    </div>
    <div class="lab-feedback" role="status">
      <b>{{ trace.status }}</b>
      <div v-if="!trace.stopped">策略建议　{{ actions[trace.suggestion] }}</div>
      <div v-else-if="trace.status === '已达决策上限'">
        保留当前证据和未完成标记。达到预算不满足交付条件。
      </div>
    </div>
    <div class="lab-buttons">
      <button v-if="!trace.stopped" class="lab-main" type="button" @click="act(trace.suggestion)">
        执行建议
      </button>
      <button type="button" @click="clear">重开任务</button>
    </div>
  </BookLab>
</template>
