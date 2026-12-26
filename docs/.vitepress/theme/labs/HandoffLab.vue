<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'
import ChoiceStrip from './ChoiceStrip.vue'

const cases = ['只留备注', '查到 0 条', '查询超时', '查错版本']
const rules = ['列表非空', '字段非空', '核对回执']
const checks = [
  '事件、版本、状态和匹配列表都要有内容。',
  '只要求事件、版本和状态有内容。',
  '检查事件、版本及查询状态与命中数是否相符。',
]
const receipts = [
  '没有提交回执',
  'version 3  ·  empty  ·  []',
  'version 3  ·  timeout  ·  []',
  'version 2  ·  ok  ·  ["R21"]',
]
// Rows are the four fixtures. Columns follow the three checks above.
// Replay the recorded tool responses without connecting to a local daemon.
const results = [
  ['note', 'note', 'note'],
  ['check_failed', 'advanced', 'advanced'],
  ['check_failed', 'advanced', 'check_failed'],
  ['advanced', 'advanced', 'check_failed'],
] as const
const explain = [
  Array(3).fill('备注保存了。没有提交这一步的结果，三个检查都不会运行。'),
  [
    '误拦。查的是版本 3，查询成功。恰好因为没有命中，空数组过不了这道检查。',
    '这次放行是对的。把回执换成「查询超时」，再看这条规则。',
    '版本 3 在本次范围内查到 0 条，符合 empty 的约定。报告里仍要交代查询范围。',
  ],
  [
    '碰巧拦住了。规则只看见列表是空的，分不清查空和超时。',
    '误放。timeout 也有内容，但这次没拿到有效结果。',
    '超时没有回答版本 3 是否有旧案。这一步还没完成。',
  ],
  [
    '误放。R21 让列表有了内容，可它属于版本 2。',
    '误放。2 和 3 都是非空的版本号。这个任务查的是版本 3。',
    'R21 属于版本 2。不能拿它代替对版本 3 的查询。',
  ],
]
const sample = ref(0)
const rule = ref(2)
const result = computed(() => results[sample.value][rule.value])
const moved = computed(() => result.value === 'advanced')
const mismatch = computed(() => moved.value !== (sample.value === 1))
function reset() {
  sample.value = 0
  rule.value = 2
}
</script>

<template>
  <LabFrame
    title="重启后从哪步接手？"
    note="E06 · 4 种交接情况 × 3 种检查。这里回放本地实验记录，不会连接你的工具或调用模型。"
    class="handoff-lab"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <div class="label">上个窗口留下了什么</div>
    <ChoiceStrip v-model="sample" label="上个窗口的操作" :items="cases" />
    <div class="receipt lab-grid">
      <div><span>备注</span>同版本没查到旧案。</div>
      <div><span>回执</span><strong>{{ receipts[sample] }}</strong></div>
    </div>
    <div class="label">这一步怎么才算完成</div>
    <ChoiceStrip v-model="rule" label="检查条件" :items="rules" />
    <div class="condition">{{ checks[rule] }}</div>
    <div class="outcome" role="status" aria-atomic="true" :class="{ mismatch }">
      <div class="flow">
        <div>
          <small>客户端 A</small>
          <strong>{{ result === 'note' ? '只记了进展' : result === 'advanced' ? '检查通过' : '检查未通过' }}</strong>
          <span>{{ result === 'note' ? 'aether_note' : result }}</span>
        </div>
        <div class="bridge">
          <small>重启</small>
          <svg viewBox="0 0 64 12" aria-hidden="true"><path d="M1 6h61m-5-5 5 5-5 5" /></svg>
        </div>
        <div>
          <small>客户端 B</small>
          <strong>{{ moved ? '写排查报告' : '查同版本旧案' }}</strong>
          <span>{{ moved ? 'report' : 'history' }}</span>
        </div>
      </div>
      <div class="why">{{ explain[sample][rule] }}</div>
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.handoff-lab {
  .label {
    margin: 12px 0 6px;
    font-weight: 600;
    font-size: 14px;
  }
  .receipt {
    padding: 12px 16px;
    margin: 12px 0 17px;
    font-size: clamp(13px, 2.2cqi, 15px);
    line-height: 1.85;
    div { display: grid; grid-template-columns: 3.3em minmax(0, 1fr); }
    span { color: var(--dim); }
    strong { color: var(--ink); overflow-wrap: anywhere; }
  }
  .condition { color: var(--dim); font-size: 13px; margin: 8px 0 14px; }
  .outcome {
    --result: var(--good);
    padding: 15px 18px;
    background: var(--panel);
    border: 1px solid var(--edge);
    border-radius: 12px;
  }
  .mismatch { --result: var(--caution); }
  .flow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(32px, 11cqi, 64px) minmax(0, 1fr);
    align-items: center;
    text-align: center;
    line-height: 1.5;
    small, span { display: block; color: var(--dim); font-size: clamp(11px, 2.1cqi, 13px); }
    strong {
      display: block;
      font-size: clamp(14px, 3.1cqi, 19px);
      margin-block: 4px 3px;
      color: var(--result);
    }
    .bridge { margin-top: -16px; }
    svg { display: block; margin-top: 4px; fill: none; stroke: var(--dim); stroke-width: 1.5; }
  }
  .why { font-size: 14px; margin-top: 13px; border-top: 1px solid var(--rule); padding-top: 12px; }
  @container lab (max-width: 400px) {
    .receipt { padding: 10px; }
    .outcome { padding: 14px 8px; }
    .why { margin-inline: 4px; }
  }
}
</style>
