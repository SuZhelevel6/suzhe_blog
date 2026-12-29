<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'
import ChoiceStrip from './ChoiceStrip.vue'

const cases = ['只留备注', '查到 0 条', '查询超时', '查错版本']
const rules = ['列表非空', '字段非空', '核对回执']
const checks = [
  '要求事件、版本、状态和匹配列表均非空。',
  '仅要求事件、版本和状态非空，允许匹配列表为空。',
  '核对事件编号和应用版本，检查查询状态与命中数量是否一致。',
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
  Array(3).fill('已保存进展备注。客户端 A 尚未提交查询回执，未触发结果校验。'),
  [
    '版本 3 查询成功，匹配列表为空。「列表非空」会将这次有效查询误判为失败。',
    '事件、版本和状态均非空，空列表可以通过检查。该规则也会接受超时响应。',
    '版本 3 在本次授权范围内查到 0 条，符合 empty 的约定。排查报告中需注明查询范围。',
  ],
  [
    '匹配列表为空，检查未通过。单凭列表长度无法区分查询成功后无匹配项和查询超时。',
    'timeout 是非空字符串，导致超时响应被误判为有效结果。',
    '查询超时，尚未取得版本 3 的有效查询结果，需要重新查询。',
  ],
  [
    '列表包含 R21，检查通过，但该记录属于版本 2。',
    '版本字段非空，检查通过，但实际查询的是版本 2。',
    'R21 属于版本 2，与事件 E06 对应的版本 3 不一致，需要按版本 3 重新查询。',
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
    title="ANR 查询回执校验与任务恢复"
    note="E06 · 4 种提交情况与 3 种检查方式的对照。页面回放本地实验记录，无须连接 Aether 服务或调用模型。"
    class="handoff-lab"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <div class="label">客户端 A 的提交情况</div>
    <ChoiceStrip v-model="sample" label="客户端 A 的提交情况" :items="cases" />
    <div class="receipt lab-grid">
      <div><span>备注</span>同版本没查到旧案。</div>
      <div><span>回执</span><strong>{{ receipts[sample] }}</strong></div>
    </div>
    <div class="label">查询结果的检查方式</div>
    <ChoiceStrip v-model="rule" label="检查条件" :items="rules" />
    <div class="condition">{{ checks[rule] }}</div>
    <div class="outcome" role="status" aria-atomic="true" :class="{ mismatch }">
      <div class="flow">
        <div>
          <small>客户端 A</small>
          <strong>{{ result === 'note' ? '仅保存备注' : result === 'advanced' ? '检查通过' : '检查未通过' }}</strong>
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
