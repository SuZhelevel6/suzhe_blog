<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { requestSteps } from './design'
const mode = ref(0)
const step = ref(0)
const stages = computed(() => requestSteps(mode.value))
const current = computed(() => stages.value[step.value])
const elapsed = computed(() =>
  stages.value.slice(0, step.value + 1).reduce((sum, row) => sum + row[4], 0),
)
const saved = computed(() =>
  stages.value.slice(0, step.value + 1).some((row) => row[1] === '提交草稿'),
)
watch(mode, () => (step.value = 0), { flush: 'sync' })
function reset() {
  mode.value = 0
  step.value = 0
}
</script>
<template>
  <BookLab
    class="request-lab"
    title="实验 3.1　一次请求的生命周期"
    note="时间为设定的串行增量，包含等待时间。逐步重放，不会发送网络请求。"
    @reset="reset"
  >
    <ChoiceStrip
      label="请求条件"
      :items="['正常完成', '权限不足', '输出截断', '回执丢失']"
      v-model="mode"
    />
    <div class="timeline" role="group" aria-label="调用链事件">
      <button
        v-for="([actor, event, , , ms], i) in stages"
        :key="event"
        type="button"
        :class="{ past: i < step }"
        :aria-pressed="i === step"
        @click="step = i"
      >
        <span>{{ i + 1 }}</span
        ><span>{{ actor }}</span
        ><strong>{{ event }}</strong
        ><small>+{{ ms }} ms</small>
      </button>
    </div>
    <div class="lab-play">
      <button type="button" :disabled="step === 0" @click="step--">上一步</button>
      <span>{{ step + 1 }} / {{ stages.length }}</span>
      <button class="lab-main" type="button" :disabled="step === stages.length - 1" @click="step++">
        下一步
      </button>
    </div>
    <div class="lab-feedback" role="status">
      <b>{{ current[3] }} · {{ elapsed }} ms</b>
      <div>{{ current[2] }}</div>
      <div class="hint">服务端持久化草稿 {{ saved ? '1 份 · D9' : '0 份' }} · {{ current[0] }}</div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.request-lab .timeline {
  margin-top: 16px;
  display: grid;
  gap: 3px;
  button {
    display: grid;
    grid-template-columns: 22px 6em 1fr auto;
    gap: 6px;
    align-items: center;
    text-align: left;
    background: var(--panel);
    font-weight: 400;
    strong {
      font-size: inherit;
      color: inherit;
      font-weight: 550;
    }
    span:first-child {
      font: 500 12px/22px var(--sz-font);
      text-align: center;
      border-radius: 50%;
      background: var(--soft);
      color: var(--dim);
    }
    &.past span:first-child {
      background: var(--tint);
      color: var(--blue);
    }
    &[aria-pressed='true'] {
      box-shadow: inset 0 0 0 1px var(--blue);
      color: var(--blue);
      background: var(--tint);
    }
    &[aria-pressed='true'] span:first-child {
      background: var(--blue);
      color: var(--bg);
    }
  }
}
@container lab (max-width:440px) {
  .request-lab .timeline button {
    grid-template-columns: 22px 1fr auto;
    gap: 2px 8px;
    span:first-child {
      grid-row: 1/3;
    }
    strong {
      grid-column: 2;
    }
    span:nth-child(2) {
      font-size: 12px;
      color: var(--dim);
    }
    small {
      grid-column: 3;
      grid-row: 1/3;
    }
  }
}
</style>
