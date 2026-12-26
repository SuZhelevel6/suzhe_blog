<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from './LabFrame.vue'
import Playback from './Playback.vue'

const step = ref(0)
const mismatch = ref(false)
const messages = computed(() => [
  ['应用 → 模型', '工具定义 · read_main_stack(event_id)', '应用提出任务，附上可选工具的参数格式。'],
  ['模型 → 应用', 'function_call · call_id = c7', '模型提议读 E06。应用核对事件、权限和预算。'],
  ['应用 → 工具', 'read_main_stack("E06")', '服务端再次授权，只查询本次事件的版本与采样。'],
  ['工具 → 应用', 'ok · main sync Binder IPC to geo 6300ms', '执行器把这条回执和原请求 c7 关联。'],
  mismatch.value
    ? [
        '应用拦截',
        'function_call_output · call_id = c8',
        '没有等待 c8 的请求。停止发送，不能把别的结果填给 c7。',
      ]
    : [
        '应用 → 模型',
        'function_call_output · call_id = c7',
        '携带匹配的工具结果继续，模型才有条件选择下一步。',
      ],
])
</script>

<template>
  <LabFrame
    title="跟一次函数调用走个来回"
    note="简化的单调用时序，省略鉴权信息和完整协议字段。"
    class="exchange"
  >
    <div class="ladder lab-grid" :class="{ blocked: mismatch && step === 4 }">
      <span>模型</span><span>应用</span><span>工具</span>
      <svg viewBox="0 0 360 118" preserveAspectRatio="none" aria-hidden="true">
        <path d="M60 0v118M180 0v118M300 0v118" class="guides" />
        <g
          v-for="(d, i) in [
            'M180 11H60m7 -5 -7 5 7 5',
            'M60 35H180m-7 -5 7 5-7 5',
            'M180 59H300m-7 -5 7 5-7 5',
            'M300 83H180m7 -5 -7 5 7 5',
            mismatch ? 'M180 107h-42m0 -6v12' : 'M180 107H60m7 -5 -7 5 7 5',
          ]"
          :key="d"
        >
          <path :d="d" :class="{ active: i === step, passed: i < step }" pathLength="1" />
        </g>
      </svg>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <b>{{ step + 1 }}/5　{{ messages[step][0] }}</b>
      <div>{{ messages[step][1] }}</div>
      {{ messages[step][2] }}
    </div>
    <Playback :key="String(mismatch)" v-model="step" :count="5" />
    <label class="lab-check">
      <input type="checkbox" v-model="mismatch" @change="step = 4" />把回执关联号改成
      c8，查看最后一步
    </label>
  </LabFrame>
</template>

<style scoped lang="scss">
.exchange {
  .ladder {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    padding: 14px 0;
    text-align: center;
    font-size: 14px;
    svg {
      grid-column: 1/-1;
      width: 100%;
      margin-top: 8px;
      height: 145px;
      stroke: var(--rim);
      stroke-width: 1.5px;
      fill: none;
      path {
        vector-effect: non-scaling-stroke;
      }
      .guides {
        stroke-dasharray: 4 3;
        stroke: var(--dim);
        opacity: 0.4;
      }
      .passed {
        stroke: var(--good);
      }
      .active {
        stroke: var(--blue);
        stroke-width: 2.5px;
        animation: send 0.5s ease-out;
      }
    }
    &.blocked .active {
      stroke: var(--caution);
    }
  }
  .lab-feedback div {
    overflow-wrap: anywhere;
    margin: 3px 0;
    color: var(--dim);
  }
  .lab-check {
    margin-top: 8px;
    justify-content: center;
  }
}
@keyframes send {
  from {
    opacity: 0.2;
  }
  to {
    opacity: 1;
  }
}
</style>
