<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ChoiceStrip from './ChoiceStrip.vue'
import LabFrame from './LabFrame.vue'
import Playback from './Playback.vue'

const modes = ['直接重试', '仅检查点', '幂等与对账']
const scenarios = [
  '已建单，回执丢失',
  '发出前进程退出',
  '两次确认并发到达',
  '审批前退出',
  '提交后请求取消',
]
const mode = ref(2)
const fault = ref(0)
const step = ref(2)
const playback = ref<InstanceType<typeof Playback>>()
type Frame = {
  name: string
  local: string
  count: number
  flow: string
  note: string
  way?: 'out' | 'in' | 'lost'
}

function simulate(policy: number, scene: number) {
  const log: Frame[] = []
  const record = (
    name: string,
    local: string,
    count: number,
    flow: string,
    note: string,
    way?: Frame['way'],
  ) => log.push({ name, local, count, flow, note, way })
  const naive = policy === 0
  const safe = policy === 2
  const op = safe ? '同一操作键 K' : '无目标端去重'
  record('拟稿', '待审批', 0, '尚未发送', '证据已经入账。审批者看到的是草稿第 2 版。')
  if (scene === 3) {
    record('退出', '进程退出', 0, '未批准', '没有批准就不能写入工单。')
    record(
      '恢复',
      naive ? '待重做' : '待审批',
      0,
      '未发送',
      naive
        ? '没有检查点，需要重新取证、拟稿和审批。'
        : '从检查点找回草稿，等待人工批准。恢复本身不算批准。',
    )
    return log
  }
  record(
    '确认',
    naive ? '发送中' : '结果未知',
    0,
    op,
    naive
      ? '通过审批后直接准备发送，进度只在内存里。'
      : '先持久保存发送意图和已批准的内容。此时开始，重启必须考虑外部写入。',
  )
  if (scene === 2) {
    record('并发', '等待回执', 1, '第一次到达', '两份请求都已越过本地检查，第一份完成写入。', 'out')
    record(
      '再到达',
      '已收到回执',
      safe ? 1 : 2,
      safe ? '复用工单 1' : '新建工单 2',
      safe
        ? '唯一键与写入在目标端同一事务中，第二份请求取回原编号。'
        : '这个实验只记录进度，没有互斥领取。目标端接受了两次写入。',
      'in',
    )
    return log
  }
  const committed = scene !== 1
  const count = Number(committed)
  record(
    committed ? '丢回执' : '中断',
    naive ? '没有回执' : '结果未知',
    count,
    committed ? '回执丢失' : '尚未发出',
    committed
      ? '工单服务已经提交，应用没有保存编号。试着切换到「发出前进程退出」。'
      : '请求还没离开本机。任务库记录与丢回执场景相同，只有工单库能区分。',
    committed ? 'lost' : undefined,
  )
  if (scene === 4) {
    record(
      '取消',
      naive ? '误报已停止' : '取消待核实',
      1,
      '用户请求取消',
      '停止后续工作不能抹去已经提交的工单。',
    )
    if (!safe) return log
  } else {
    record(
      '重启',
      naive ? '缺少进度' : '结果未知',
      count,
      '读取本地记录',
      naive
        ? '把没收到回执当成没执行，准备重新请求。'
        : '检查点能恢复任务和审批，但无法单独证明另一系统的提交结果。',
    )
  }
  if (naive)
    record(
      '重试',
      '已收到回执',
      count + 1,
      '重新建单',
      committed
        ? '新请求再次建单。同一次意图出现了两张工单。'
        : '这次恰好只生成一张。换成回执丢失再试一次。',
      'out',
    )
  else if (!safe)
    record(
      '暂停',
      '需人工核查',
      count,
      '不再发送',
      '目标没有可用的查证与去重约定。保留不确定状态，交人工核对。',
    )
  else {
    record(
      '查证',
      '查证中',
      count,
      '按原键查证',
      '只查询已记录的业务键 K，核对项目、内容和编号。',
      'out',
    )
    if (!committed)
      record(
        '补发',
        '结果未知',
        1,
        '同键再发',
        '查询暂无记录。在授权和额度仍有效的前提下，用原键、原内容补发，由目标端去重。',
        'out',
      )
    record(
      '核实',
      '已确认 1 号',
      1,
      '工单 1',
      scene === 4
        ? '保留取消记录，同时告知已建单。若需撤销，要另行授权。'
        : '内容一致，保存原编号，完成本地任务。',
      'in',
    )
  }
  return log
}
const frames = computed(() => simulate(mode.value, fault.value))
const snapshot = computed(() => frames.value[step.value])
watch(frames, (next, old) => {
  playback.value?.stop()
  step.value =
    step.value === old.length - 1 ? next.length - 1 : Math.min(step.value, next.length - 1)
})
function jump(i: number) {
  playback.value?.stop()
  step.value = i
}
function reset() {
  mode.value = 2
  fault.value = 0
  jump(0)
}
</script>

<template>
  <LabFrame
    title="工单到底建没建？"
    class="recovery"
    note="双端状态回放 · 右侧展示实验者能看到的工单库。真实客户端只有拿到有效回执才能确认。"
  >
    <template #actions><button type="button" @click="reset()">从头开始</button></template>
    <ChoiceStrip v-model="mode" label="恢复策略" :items="modes" arrows />
    <label class="lab-row"
      >故障位置
      <select v-model="fault">
        <option v-for="(item, i) in scenarios" :key="item" :value="i">{{ item }}</option>
      </select>
    </label>
    <div class="two-ends lab-grid">
      <div>
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <rect x="10" y="3" width="24" height="38" rx="5" />
          <path d="M17 8h10M19 36h6M16 16h12M16 22h8" />
        </svg>
        任务端<b>{{ snapshot.local }}</b>
      </div>
      <div class="channel" :key="mode + '-' + fault + '-' + step" :class="snapshot.way">
        <span>{{ snapshot.flow }}</span>
        <div><i></i></div>
      </div>
      <div>
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <ellipse cx="22" cy="10" rx="15" ry="6" />
          <path d="M7 10v24a15 6 0 0 0 30 0V10M7 22a15 6 0 0 0 30 0" />
        </svg>
        工单库<b :class="{ warn: snapshot.count > 1 }">{{ snapshot.count }} 张工单</b>
      </div>
    </div>
    <div class="steps" role="group" aria-label="故障回放">
      <button
        v-for="(frame, i) in frames"
        :key="i"
        type="button"
        @click="jump(i)"
        :aria-pressed="step === i"
      >
        {{ frame.name }}
      </button>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <b>{{ step + 1 }}/{{ frames.length }} · {{ snapshot.name }}</b
      >　{{ snapshot.note }}
    </div>
    <Playback v-model="step" ref="playback" :count="frames.length" :interval="2600" />
  </LabFrame>
</template>

<style scoped lang="scss">
.recovery {
  .two-ends {
    display: grid;
    grid-template-columns: 31% 38% 31%;
    align-items: center;
    text-align: center;
    padding: 21px 0;
    font-size: 13px;
    color: var(--dim);
    svg {
      display: block;
      width: 42px;
      margin: 0 auto 8px;
      fill: var(--wash);
      stroke: var(--blue);
      stroke-width: 1.7;
      stroke-linecap: round;
    }
    b {
      display: block;
      color: var(--ink);
      margin-top: 6px;
      font-size: clamp(13px, 3cqi, 17px);
    }
    .warn {
      color: var(--caution);
    }
  }
  .channel {
    color: var(--blue);
    > div {
      position: relative;
      border-bottom: 2px dashed var(--rim);
      margin: 15px 4px;
    }
    i {
      position: absolute;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: currentColor;
      top: -4px;
      left: calc(50% - 5px);
    }
    &.out i {
      left: calc(100% - 8px);
      animation: transfer 0.85s ease-in-out;
    }
    &.in i {
      left: 0;
      animation: transfer 0.85s ease-in-out reverse;
    }
    &.lost {
      color: var(--caution);
      i {
        animation: lost 0.75s ease-out;
        border-radius: 1px;
        transform: rotate(45deg);
      }
    }
  }
  .steps {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
    margin-top: 14px;
    button {
      flex: 1;
      white-space: nowrap;
      min-width: max-content;
      border-bottom: 2px solid var(--rim);
      border-radius: 0;
      padding-inline: 6px;
      color: var(--dim);
      font-size: 13px;
      &[aria-pressed='true'] {
        border-color: var(--blue);
        color: var(--blue);
        background: var(--wash);
      }
    }
  }
  .lab-feedback {
    min-height: 6.8em;
  }
  @container lab (max-width: 420px) {
    .steps {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .channel {
      font-size: 12px;
    }
  }
}
@keyframes transfer {
  from {
    left: 0;
  }
  to {
    left: calc(100% - 8px);
  }
}
@keyframes lost {
  from {
    left: calc(100% - 8px);
  }
  to {
    left: calc(50% - 5px);
  }
}
</style>
