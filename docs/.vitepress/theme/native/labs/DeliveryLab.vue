<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import BookLab from './BookLab.vue'
import { deliver } from './runtime'
const scenario = ref(1)
const unique = ref(true)
const trace = ref<Parameters<typeof deliver>[2]>([])
const state = computed(() => deliver(scenario.value, unique.value, trace.value))
function clear() {
  trace.value = []
}
watch([scenario, unique], clear)
function reset() {
  scenario.value = 1
  unique.value = true
  clear()
}
</script>
<template>
  <BookLab
    title="实验 18.1　工单回执丢失与对账"
    note="只在页面内模拟同一项获准操作，载荷保持不变，唯一约束在试验期内有效。切换场景或去重条件时重新开始。新键重试是用于观察重复写入的反例。"
    @reset="reset"
  >
    <ChoiceStrip
      label="首次请求"
      :items="['提交前丢失', '回执丢失', '仍在路上']"
      v-model="scenario"
    />
    <label class="lab-check"
      ><input type="checkbox" v-model="unique" />目标端对业务键执行原子去重</label
    >
    <div class="duo" aria-live="polite">
      <div class="sheet">
        <div class="muted">客户端已知状态</div>
        <b>{{ state.status }}</b>
        <div v-if="state.cancelled">已禁止新写入</div>
      </div>
      <div class="sheet">
        <div class="muted">目标端实际结果</div>
        <b :class="state.tickets.length > 1 ? 'warn' : 'accent'"
          >{{ state.tickets.length }} 张工单</b
        >
        <div v-for="item in state.tickets" :key="item.id" class="mono">
          {{ item.id }} · {{ item.key }}
        </div>
      </div>
    </div>
    <div class="lab-buttons">
      <button type="button" @click="trace.push('lookup')">按 K1 查询</button>
      <button type="button" :disabled="state.cancelled" @click="trace.push('same')">
        同键重试
      </button>
      <button type="button" :disabled="state.cancelled" @click="trace.push('new')">新键重试</button>
      <button v-if="state.delayed" type="button" class="lab-main" @click="trace.push('arrive')">
        放行旧请求
      </button>
      <button type="button" :disabled="state.cancelled" @click="trace.push('cancel')">
        取消后续写入
      </button>
      <button type="button" @click="clear">重跑本场景</button>
    </div>
    <div class="lab-feedback" role="status">
      <b>{{ state.tickets.length > 1 ? '同一个意图产生了重复工单' : '最近事件' }}</b>
      <div class="logline" v-for="(line, i) in state.log.slice(-4)" :key="i">
        <span class="muted">{{ Math.max(0, state.log.length - 4) + i + 1 }}</span>
        <div>{{ line }}</div>
      </div>
    </div>
  </BookLab>
</template>
