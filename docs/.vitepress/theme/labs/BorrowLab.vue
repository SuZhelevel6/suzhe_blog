<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'

// Same 12 transitions and order as the synthetic Loan.java example in the article.
const moves = [
  ['图书详情', '已在书架', '打开阅读'],
  ['图书详情', '点击借阅', '等待回执'],
  ['等待回执', '借阅成功', '打开阅读'],
  ['等待回执', '副本借完', '预约确认'],
  ['等待回执', '请求超时', '核对借单'],
  ['预约确认', '预约成功', '已预约'],
  ['预约确认', '取消预约', '图书详情'],
  ['核对借单', '查到借单', '打开阅读'],
  ['核对借单', '确认未借', '可重试'],
  ['核对借单', '结果未知', '核对借单'],
  ['可重试', '重新提交', '等待回执'],
  ['可重试', '放弃重试', '图书详情'],
] as const

const hints = {
  图书详情: '已经在书架里的书可以直接打开。也可以从第一次借阅开始试。',
  等待回执: '申请已经发出。模拟一次返回，看看超时和副本借完的区别。',
  打开阅读: '这条路走到了阅读页。回看路径，数一数真的发了几次借阅请求。',
  预约确认: '副本借完了。收到预约成功回执，或者现在取消，会去哪里？',
  已预约: '这次拿到的是预约结果。读者还不能打开这本书。',
  核对借单: '现在查的是刚才那笔借单。可以多点几次「结果未知」，观察提交次数。',
  可重试: '已经确认上一次没有借到。现在才出现第二次提交的入口。',
}
const history = ref<number[]>([])
const current = computed(() => moves[history.value.at(-1) ?? -1]?.[2] ?? '图书详情')
const choices = computed(() => moves.flatMap(([from, event], i) => from === current.value ? [{ event, i }] : []))
const submitted = computed(() => history.value.filter(i => i === 1 || i === 10).length)
const trail = computed(() => history.value.slice(-5).map(i => moves[i][1]))
const phase = computed(() => {
  if (current.value === '等待回执') return '模拟借阅回执'
  if (current.value === '核对借单') return '模拟查询结果'
  if (current.value === '预约确认') return '模拟预约结果或取消'
  return '选择入口或动作'
})
</script>

<template>
  <LabFrame title="这本书到底借了几次？" class="loan-lab"
    note="本地状态机 · 7 个状态、12 条转换。只统计借阅提交，不把查询和预约算进去。">
    <template #actions>
      <div>
        <button type="button" @click="history = [1, 4]">从超时开始</button>
        <button type="button" @click="history = []">重置</button>
      </div>
    </template>
    <div class="receipt lab-grid" role="status" aria-atomic="true">
      <svg viewBox="0 0 86 110" aria-hidden="true">
        <path d="M9 8h62l7 8v88H13q-6 0-6-7V15q0-6 2-7" fill="#123d59"/>
        <rect x="11" y="89" width="66" height="11" rx="4" fill="#e0f0df"/>
        <path d="M10 6h63v87H14q-7 0-7 6V13q0-5 3-7" fill="url(#loan-cover)"/>
        <path d="M15 7v84M24 29h36M24 35h24" stroke="#dcfff1" opacity=".8" stroke-width="1.6"/>
        <circle cx="46" cy="64" r="15" fill="none" stroke="#ffdc99" stroke-width="2"/>
        <path d="m45 53 4 8 8 3-9 3-3 8-3-8-8-3 8-3zM54 5h11v19l-5-4-6 4z" fill="#ffda90"/>
        <defs>
          <linearGradient id="loan-cover" x1="0" x2="1" y1="1" y2="0">
            <stop stop-color="#174668" /><stop offset="1" stop-color="#139887"/>
          </linearGradient>
        </defs>
      </svg>
      <div class="state">
        <div>当前状态</div><strong>{{ current }}</strong>
      </div>
      <div class="count">
        <div>借阅提交</div><strong>{{ submitted }} 次</strong>
      </div>
      <div class="explain">{{ hints[current] }}</div>
    </div>
    <div class="prompt">{{ choices.length ? phase : '这条路径已结束' }}</div>
    <div class="controls" role="group" aria-label="借阅流程">
      <button type="button" v-for="item in choices" :key="item.i" @click="history.push(item.i)">
        {{ item.event }}
      </button>
      <button v-if="!choices.length" type="button" @click="history = []">试一条别的路径</button>
    </div>
    <div class="trail">
      <span v-if="history.length > 5">… → </span>
      {{ trail.length ? trail.join(' → ') : '从图书详情出发' }}
    </div>
    <button type="button" :disabled="!history.length" class="back" @click="history.pop()">回看上一步</button>
  </LabFrame>
</template>

<style scoped lang="scss">
.loan-lab {
  .receipt {
    display: grid;
    grid-template-columns: minmax(44px, 14%) 1fr auto;
    align-items: center;
    gap: 12px 5%;
    padding: clamp(12px, 3.5cqi, 23px);
    color: var(--dim);
    font-size: 13px;
    svg { width: 100%; max-width: 82px; transform: rotate(-8deg); }
    strong { font-size: clamp(19px, 4.2cqi, 27px); color: var(--ink); }
    .count {
      border-left: 1px solid var(--rule);
      padding-inline: 5cqi 2cqi;
      strong { color: var(--good); }
    }
  }
  .explain { grid-column: 1/-1; color: var(--ink); font-size: 15px; }
  .prompt { margin: 20px 0 8px; font-weight: 600; }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    button {
      background: var(--tint);
      color: var(--accent);
      padding-inline: 17px;
      &:hover { box-shadow: inset 0 0 0 1px var(--accent); }
    }
  }
  .trail {
    padding-top: 14px;
    border-top: 1px solid var(--rule);
    margin-top: 17px;
    font-size: 14px;
    color: var(--dim);
  }
  .back { padding: 0; color: var(--accent); }
  @container lab (max-width: 360px) {
    .receipt { grid-template-columns: 1fr auto; }
    .receipt svg { display: none; }
    .controls button { flex: 1; padding-inline: 9px; min-width: 6em; }
  }
}
</style>
