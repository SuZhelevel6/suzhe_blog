<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { data } from './bench.data'
import { assess } from './quality'

const domain = ref(0),
  scenario = ref(0)
const current = computed(() => (domain.value === 0 ? 'anr' : 'loan'))
const policy = computed(() => data.domains[current.value])
const samples = computed(() => data.cases.filter((c) => c.domain === current.value))
const sample = computed(() => samples.value[scenario.value])
const checked = ref(false)
const status = computed(() => assess(sample.value))
const approve = ref(false)
const lose = ref(true)
const sent = ref(false)
const known = ref(false)
const proposal = computed(() => ({
  case_id: sample.value.id,
  snapshot: sample.value.version,
  claim: policy.value.claim,
  evidence: [policy.value.rule, sample.value.evidence],
}))
const candidateFile = computed(
  () =>
    'data:application/json;charset=utf-8,' +
    encodeURIComponent(JSON.stringify(proposal.value, null, 2)),
)
const message = computed(
  () =>
    ({
      stale: '快照与输入版本不符。按原快照补查，暂停合并。',
      missing: policy.value.needs,
      invalid: policy.value.invalid,
      ready: policy.value.finding,
    })[status.value],
)
function clear() {
  checked.value = false
  approve.value = false
  sent.value = false
  known.value = false
}
function send() {
  if (!checked.value || !approve.value || status.value !== 'ready' || sent.value) return
  sent.value = true
  known.value = !lose.value
}
function reset() {
  domain.value = 0
  scenario.value = 0
  lose.value = true
  clear()
}
watch([domain, scenario], clear)
</script>
<template>
  <BookLab
    title="实验 22.1　从调查证据到可核实工单"
    class="project-lab"
    note="使用与 Python 项目相同的八组教学材料。按固定规则核对提议，在本地模拟审批和工单。切换场景会清空本次演练，导出的 JSON 只包含候选和引用，不包含批准。"
    @reset="reset"
  >
    <ChoiceStrip label="应用领域" :items="['ANR 调查', '设备续期']" v-model="domain" />
    <div class="hint">{{ policy.query }}</div>
    <ChoiceStrip label="调查样本" :items="samples.map((s) => s.kind)" v-model="scenario" />
    <div class="sheet">
      <div class="logline">
        <b>任务</b><span>{{ sample.id }} · 指定快照 v{{ sample.version }}</span>
      </div>
      <div class="logline">
        <b>{{ policy.rule }}</b
        ><span>{{ policy.policy }}</span>
      </div>
      <div class="logline">
        <b>{{ sample.evidence }}</b
        ><span>v{{ sample.sourceVersion }} · {{ sample.display }}</span>
      </div>
    </div>
    <div class="hint">待核验的模型提议</div>
    <div class="mono sheet">{{ JSON.stringify(proposal, null, 2) }}</div>
    <div class="lab-buttons">
      <a :href="candidateFile" :download="sample.id + '.json'" class="vp-raw">下载提议</a>
      <button type="button" class="lab-main" :disabled="checked" @click="checked = true">
        核对证据
      </button>
    </div>
    <div v-if="checked" class="lab-feedback" role="status">
      <b>{{ status === 'ready' ? '证据通过，可申请建单' : '当前不可建单' }}</b>
      <div>{{ message }}</div>
    </div>
    <template v-if="checked && status === 'ready'">
      <label class="lab-check"
        ><input
          type="checkbox"
          v-model="approve"
          :disabled="sent"
        />批准为此版本的材料创建复核工单</label
      >
      <label class="lab-check"
        ><input type="checkbox" v-model="lose" :disabled="sent" />模拟写入后回执丢失</label
      >
      <div class="lab-buttons">
        <button type="button" class="lab-main" :disabled="!approve || sent" @click="send">
          创建复核工单
        </button>
        <button type="button" :disabled="!sent || known" @click="known = true">按原键对账</button>
      </div>
      <div class="lab-feedback" role="status">
        <b>{{ !sent ? '尚未提交' : known ? '已核实工单 R1' : '客户端结果未知' }}</b>
        <div>动作 {{ sample.id }}:v{{ sample.version }}:review · 目标端 {{ sent ? 1 : 0 }} 张</div>
      </div>
    </template>
    <div class="lab-buttons"><button type="button" @click="clear">重跑当前样本</button></div>
  </BookLab>
</template>
<style scoped lang="scss">
.project-lab .sheet {
  margin-top: 12px;
}
.project-lab a {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  font-size: 14px;
}
</style>
