<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabFrame from './LabFrame.vue'
import ChoiceStrip from './ChoiceStrip.vue'
import Playback from './Playback.vue'
import { cases, replay, spent, strategies } from './workflow'

const mode = ref(2)
const scenario = ref(5)
const scene = computed(() => cases[scenario.value])
const run = computed(() => replay(scene.value, mode.value))
const step = ref(0)
const playback = ref<InstanceType<typeof Playback>>()
const current = computed(() => run.value.steps[step.value])
const cost = computed(() => spent(run.value.steps.slice(0, step.value + 1)))
const comparison = computed(() =>
  strategies.map((name, i) => {
    const r = replay(scene.value, i)
    return { name, status: r.status, ...spent(r.steps) }
  }),
)

function jump(index: number) {
  playback.value?.stop()
  step.value = index
}
watch(run, (next, old) => {
  // Keep the same observation (especially the final verdict) when switching strategies.
  if (step.value >= old.steps.length - 1) return jump(next.steps.length - 1)
  const prev = old.steps[step.value]
  const match = next.steps.findIndex((s) => s.name === prev.name && s.input === prev.input)
  jump(match >= 0 ? match : Math.min(step.value, next.steps.length - 1))
})
watch(scenario, () => jump(0))
function reset() {
  scenario.value = 5
  mode.value = 2
  jump(0)
}
function showResult(i: number) {
  jump(run.value.steps.length - 1)
  mode.value = i
}
</script>

<template>
  <LabFrame
    title="谁来决定下一步？"
    note="8 个合成任务 · 本地回放。计数随步骤变化，读栈花 2 单位，查旧案花 1 单位。模拟请求不产生费用。"
    class="agent-lab"
  >
    <template #actions>
      <button type="button" @click="reset()">重置</button>
    </template>
    <ChoiceStrip v-model="mode" label="执行方案" :items="strategies" arrows />
    <label class="lab-row"
      >现场
      <select v-model="scenario">
        <option v-for="(item, i) in cases" :key="item.id" :value="i">
          {{ item.id }} · {{ item.label }}
        </option>
      </select>
    </label>
    <div class="lab-grid">
      <div class="goal">{{ run.policy }}</div>
      <div
        class="path"
        role="group"
        aria-label="选择执行节点"
        :style="{ '--nodes': run.steps.length, '--index': step }"
      >
        <div class="wire" aria-hidden="true"><i></i></div>
        <button
          type="button"
          v-for="(item, i) in run.steps"
          :key="i"
          :aria-pressed="step === i"
          :class="{ done: step > i }"
          @click="jump(i)"
        >
          <span>{{ i + 1 }}</span>{{ item.name }}
        </button>
      </div>
    </div>
    <div class="report" aria-live="polite">
      <b>{{ step + 1 }} / {{ run.steps.length }} · {{ current.name }}</b>
      <div><span>输入</span>{{ current.input }}</div>
      <div><span>输出</span>{{ current.output }}</div>
      <div class="explain">{{ current.detail }}</div>
    </div>
    <Playback ref="playback" v-model="step" :count="run.steps.length" />
    <div class="lab-metrics">
      <span
        ><b>{{ cost.calls }}</b
        >工具调用</span
      >
      <span
        ><b>{{ cost.units }}</b
        >工具单位</span
      >
      <span
        ><b>{{ cost.turns }}</b
        >模拟请求</span
      >
    </div>
    <details>
      <summary>对照 {{ scene.id }} 的四种最终结果</summary>
      <div class="summary-line">
        <span>方案</span><span>工具次数</span><span>请求轮数</span><span>结果</span>
      </div>
      <button
        type="button"
        v-for="(row, i) in comparison"
        :key="row.name"
        class="summary-line"
        :aria-pressed="mode === i"
        @click="showResult(i)"
      >
        <span>{{ row.name }}</span><span>{{ row.calls }}</span
        ><span>{{ row.turns }}</span
        ><span>{{ row.status }}</span>
      </button>
    </details>
  </LabFrame>
</template>

<style scoped lang="scss">
.agent-lab {
  .goal {
    padding: 16px 14px 0;
    text-align: center;
    color: var(--dim);
    font-size: 14px;
  }
  .path {
    display: grid;
    grid-template-columns: repeat(var(--nodes), minmax(0, 1fr));
    margin: 22px 8px 14px;
    position: relative;
    isolation: isolate;
    .wire {
      z-index: -1;
      position: absolute;
      inset: 16px calc(50% / var(--nodes)) auto;
      height: 2px;
      background: var(--rim);
      i {
        display: block;
        height: 100%;
        width: calc(100% * var(--index) / (var(--nodes) - 1));
        background: var(--blue);
        transition: width 0.45s var(--ease-out);
      }
    }
    button {
      display: grid;
      place-items: center;
      align-content: start;
      gap: 10px;
      font-size: 14px;
      color: var(--dim);
      padding: 0 0 6px;
      span {
        display: grid;
        place-items: center;
        width: 34px;
        aspect-ratio: 1;
        border-radius: 50%;
        border: 1px solid var(--rim);
        background: var(--paper);
        transition: all 0.28s var(--spring);
      }
      &.done,
      &:hover,
      &[aria-pressed='true'] {
        color: var(--blue);
        span {
          background: var(--tint);
          border-color: var(--blue);
        }
      }
      &[aria-pressed='true'] span {
        color: var(--bg);
        background: var(--blue);
        box-shadow: 0 0 0 5px var(--wash);
        transform: scale(1.1);
      }
    }
  }
  .report {
    font-size: 14px;
    min-height: 9.6em;
    padding: 16px 2px 0;
    b {
      display: block;
      color: var(--blue);
      margin-bottom: 7px;
    }
    div:not(.explain) {
      display: grid;
      grid-template-columns: 3em 1fr;
      span {
        color: var(--dim);
      }
    }
    .explain {
      color: var(--dim);
      margin-top: 8px;
    }
  }
  details {
    margin-top: 18px;
    font-size: 14px;
  }
  summary {
    color: var(--blue);
    cursor: pointer;
    padding-block: 10px;
  }
  .summary-line {
    display: grid;
    grid-template-columns: 1.25fr 1fr 1fr 1fr;
    align-items: center;
    padding: 8px 2px;
    font-size: 13px;
    width: 100%;
    text-align: center;
    &[aria-pressed='true'] {
      background: var(--wash);
      color: var(--blue);
    }
    &:not(button) {
      color: var(--dim);
    }
  }
  @container lab (max-width: 440px) {
    .path {
      margin-inline: 0;
    }
    .path button {
      font-size: 12px;
    }
    .path button span {
      width: 26px;
    }
    .path .wire {
      top: 12px;
    }
    .summary-line {
      font-size: 12px;
    }
  }
}
</style>
