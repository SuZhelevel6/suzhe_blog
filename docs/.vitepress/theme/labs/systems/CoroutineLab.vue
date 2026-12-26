<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabFrame from '../LabFrame.vue'
import ChoiceStrip from '../ChoiceStrip.vue'
import { schedule } from './models'
const mode = ref(0)
const cancel = ref(false)
const wait = ref(360)
watch(mode, () => {
  cancel.value = false
})
const plan = computed(() => schedule(wait.value, mode.value === 1, cancel.value))
const scale = computed(() => wait.value + 110)
function range(start: number, end: number) {
  return {
    left: (100 * start) / scale.value + '%',
    width: (100 * (end - start)) / scale.value + '%',
  }
}
function reset() {
  mode.value = 0
  cancel.value = false
  wait.value = 360
}
</script>
<template>
  <LabFrame
    title="等待的时候，线程能做什么？"
    class="coroutine-lab"
    note="合成的单线程调度。A 从 0 ms 开始等待，结束后计算 30 ms。B 在 20 ms 就绪，需要 80 ms。取消仅模拟等待期间发出的请求。"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <ChoiceStrip v-model="mode" label="等待方式" :items="['delay 挂起', 'sleep 阻塞']" />
    <label class="lab-range"
      >A 等待<input
        type="range"
        aria-label="A 等待时长"
        min="100"
        max="800"
        step="20"
        v-model.number="wait"
      /><output>{{ wait }} ms</output></label
    >
    <label class="lab-check"
      ><input type="checkbox" v-model="cancel" :disabled="mode === 1" />在 60 ms 取消挂起中的
      A</label
    >
    <div class="lab-grid chart">
      <span>协程 A</span>
      <div class="lane">
        <i
          :class="mode === 0 ? 'suspend' : 'block'"
          :style="range(0, plan.cancelled ? 60 : wait)"
        ></i>
        <i v-if="!plan.cancelled" class="a" :style="range(plan.resumeA, plan.endA)"></i>
        <em v-else :style="{ left: (100 * 60) / scale + '%' }">×</em>
      </div>
      <span>协程 B</span>
      <div class="lane">
        <i v-if="mode" class="waiting" :style="range(20, plan.startB)"></i>
        <i class="b" :style="range(plan.startB, plan.endB)"></i>
      </div>
      <span>线程</span>
      <div class="lane">
        <i v-if="mode" class="block" :style="range(0, wait)"></i>
        <i v-if="!plan.cancelled" class="a" :style="range(plan.resumeA, plan.endA)"></i>
        <i class="b" :style="range(plan.startB, plan.endB)"></i>
      </div>
      <div class="axis">
        <span>0</span><span>{{ scale }} ms</span>
      </div>
      <div class="legend">
        <span><i class="a" />运行 A</span><span><i class="b" />运行 B</span
        ><span><i :class="mode ? 'block' : 'suspend'" />{{ mode ? '阻塞' : '挂起' }}</span>
      </div>
    </div>
    <div class="lab-metrics">
      <div>
        B 开始<b>{{ plan.startB }} ms</b>
      </div>
      <div>
        A {{ plan.cancelled ? '收到取消' : '完成' }}<b>{{ plan.endA }} ms</b>
      </div>
      <div>
        全部结束<b>{{ plan.total }} ms</b>
      </div>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <template v-if="mode === 1"
        >线程被 A 占住，B 到 <b>{{ plan.startB }} ms</b> 才有机会运行。</template
      >
      <template v-else-if="plan.cancelled"
        >取消信号在 <b>60 ms</b> 发出，A 不再执行后续计算。B 不受影响。</template
      >
      <template v-else
        >A 挂起时让出了线程。B 先执行，A 在 <b>{{ plan.resumeA }} ms</b> 恢复。</template
      >
    </div>
  </LabFrame>
</template>
<style scoped lang="scss">
.chart {
  font-size: 13px;
  padding: 20px 14px 12px;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 16px 12px;
  .lane {
    position: relative;
    height: 24px;
    background: var(--grid);
    border-radius: 5px;
  }
  i {
    display: block;
    border-radius: 4px;
  }
  .lane i {
    position: absolute;
    inset-block: 0;
    transition:
      left 0.18s,
      width 0.18s;
  }
  .a {
    background: var(--blue);
  }
  .b {
    background: var(--good);
  }
  .suspend,
  .waiting {
    background: var(--tint);
    border: 1px dashed var(--blue);
  }
  .block {
    background: repeating-linear-gradient(
      120deg,
      var(--caution),
      var(--caution) 3px,
      var(--panel) 3px,
      var(--panel) 6px
    );
  }
  em {
    position: absolute;
    transform: translate(-50%, -15%);
    font-size: 20px;
    color: var(--caution);
    font-weight: 700;
  }
  .axis,
  .legend,
  .legend span {
    display: flex;
    font-size: 12px;
    color: var(--dim);
    align-items: center;
  }
  .axis {
    grid-column: 2;
    justify-content: space-between;
    margin-top: -8px;
  }
  .legend {
    grid-column: 1/-1;
    gap: 10px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .legend span {
    gap: 5px;
  }
  .legend i {
    width: 16px;
    height: 11px;
    border-radius: 3px;
  }
}
</style>
