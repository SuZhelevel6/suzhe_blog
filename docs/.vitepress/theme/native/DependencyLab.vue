<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabFrame from '../labs/LabFrame.vue'
import ChoiceStrip from '../labs/ChoiceStrip.vue'
import { matches, meetings, runMeeting } from './records'

const active = ref(1)
const mode = ref(0)
const correction = ref('')
const record = computed(() => meetings[active.value])
const batch = computed(() => meetings.map((item) => runMeeting(item, mode.value === 0)))
const output = computed(() => batch.value[active.value])
const edited = computed(() => {
  const value = output.value.action
  return value && matches({ ...value, due: correction.value }, record.value.expected)
})
watch([mode, active], () => {
  correction.value = ''
})
function reset() {
  active.value = 1
  mode.value = 0
  correction.value = ''
}
</script>

<template>
  <LabFrame
    class="dependency-lab"
    title="实验 1.1　模型移除对照"
    note="三份合成样本，模型输出为教学预设。模板解析、原文回读与答案比对在本地执行。人工修订不计入自动通过数。"
  >
    <template #actions><button type="button" @click="reset">恢复初始值</button></template>
    <ChoiceStrip v-model="mode" label="处理方式" :items="['规则 + 模型回放', '仅保留规则']" />
    <div class="sample-pick">
      <span>会议记录</span>
      <ChoiceStrip v-model="active" label="选择样本" :items="meetings.map((m) => m.label)" />
    </div>
    <div class="transcript">
      <div v-for="(line, index) in record.lines" :key="line">
        <small>L{{ index + 1 }}</small
        >{{ line }}
      </div>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <div class="products">
        <section>
          <div class="product">甲　资料归档</div>
          <span class="grade pass">按编号回读通过</span>
          <dl>
            <dt>编号</dt>
            <dd>{{ record.id }}</dd>
            <dt>标题</dt>
            <dd>{{ output.title }}</dd>
          </dl>
          <details>
            <summary>核对回读原文</summary>
            <div>{{ output.restored }}</div>
          </details>
        </section>
        <section>
          <div class="product">乙　行动项提取</div>
          <span class="grade" :class="{ pass: output.passed }">
            {{ output.passed ? '自动提取通过' : output.action ? '期限与原文不符' : '未提取行动项' }}
          </span>
          <dl>
            <dt>来源</dt>
            <dd>{{ output.source }}</dd>
            <template v-if="output.action">
              <dt>负责人</dt>
              <dd>{{ output.action.owner }}</dd>
              <dt>任务</dt>
              <dd>{{ output.action.task }}</dd>
              <dt>{{ correction ? '原期限' : '期限' }}</dt>
              <dd :class="{ wrong: !output.passed }">{{ output.action.due }}</dd>
              <template v-if="correction">
                <dt>修订期限</dt>
                <dd :class="edited ? 'pass' : 'wrong'">{{ correction }}</dd>
              </template>
              <dt>依据</dt>
              <dd>第 {{ output.action.line }} 行</dd>
            </template>
          </dl>
          <div v-if="!output.action" class="why">
            当前规则只解析固定模板。手工填写可以补录，自动提取仍未完成。
          </div>
        </section>
      </div>
      <div v-if="output.action && !output.passed" class="correct">
        <label
          >根据第 2 行修订期限
          <select v-model="correction">
            <option value="">选择期限</option>
            <option>周五</option>
            <option>下周一</option>
            <option>待确认</option>
          </select>
        </label>
        <div v-if="correction">
          {{
            edited
              ? '人工修订通过。新决定没有给出日期，保留“待确认”。'
              : '“期限另定”取消了原先的日期，也没有指定新日期。'
          }}
        </div>
      </div>
      <div class="scores">
        <span>全部样本 · 自动通过</span>
        <b>归档 {{ batch.filter((m) => m.archived).length }}/{{ batch.length }}</b>
        <b>提取 {{ batch.filter((m) => m.passed).length }}/{{ batch.length }}</b>
      </div>
    </div>
  </LabFrame>
</template>

<style lang="scss" scoped>
.dependency-lab {
  .sample-pick,
  .scores,
  .correct label {
    display: flex;
    gap: 8px 14px;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  .sample-pick {
    margin: 16px 0 10px;
    font-size: 14px;
  }
  .sample-pick > span,
  .scores > span {
    color: var(--dim);
  }
  .transcript {
    border-left: 3px solid var(--blue);
    padding: 8px 12px;
    background: var(--panel);
    font: 400 15px/1.8 var(--body-font);
  }
  .transcript div {
    display: grid;
    grid-template-columns: 2em 1fr;
  }
  .transcript small {
    color: var(--dim);
    font: 500 13px/2 var(--sz-font);
  }
  .products {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-top: 14px;
  }
  section {
    background: var(--panel);
    padding: 16px;
    border-radius: 12px;
    box-shadow: inset 0 0 0 1px var(--rule);
    font: 400 14px/1.7 var(--body-font);
  }
  .product {
    font-size: 16px;
    font-weight: 650;
    color: var(--ink);
    margin-bottom: 6px;
  }
  .grade,
  .wrong {
    color: var(--caution);
    font-weight: 600;
  }
  .pass {
    color: var(--good);
  }
  dl {
    display: grid;
    grid-template-columns: 4em 1fr;
    gap: 5px 8px;
    margin: 10px 0 0;
  }
  dt,
  .why {
    color: var(--dim);
  }
  dd {
    margin: 0;
  }
  .why {
    margin-top: 10px;
  }
  details {
    margin-top: 8px;
    white-space: pre-line;
  }
  summary {
    color: var(--blue);
    cursor: pointer;
    line-height: 40px;
  }
  .scores {
    margin-top: 14px;
    font-size: 14px;
  }
  .scores span {
    margin-right: auto;
  }
  .correct {
    background: var(--tint);
    padding: 10px 14px;
    margin-top: 12px;
    font-size: 14px;
  }
  .correct select {
    appearance: auto;
  }
  .correct div {
    margin-top: 8px;
  }
  @container lab (max-width:490px) {
    .products {
      grid-template-columns: minmax(0, 1fr);
    }
    .sample-pick {
      display: block;
    }
    .sample-pick > span {
      display: block;
      margin-bottom: 8px;
    }
    .scores span {
      width: 100%;
    }
  }
}
</style>
