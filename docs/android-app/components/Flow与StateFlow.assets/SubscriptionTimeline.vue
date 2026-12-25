<script setup lang="ts">
import { computed, ref } from 'vue'

const away = ref(8)
const badge = ref(false)
const timeout = 5
const restarts = computed(() => !badge.value && away.value > timeout)
</script>

<template>
  <section class="subscription" aria-label="模拟页面订阅变化" data-pagefind-ignore="all">
    <div class="controls">
      <div class="durations" role="group" aria-label="离开页面的时长">
        <button
          v-for="seconds in [2, 8]"
          :key="seconds"
          type="button"
          :aria-pressed="away === seconds"
          @click="away = seconds"
        >离开 {{ seconds }} 秒</button>
      </div>
      <label>
        <input v-model="badge" type="checkbox" />
        角标持续订阅
      </label>
    </div>

    <div class="tracks" aria-hidden="true" :style="{ '--return': away * 10 + '%' }">
      <span></span>
      <div class="axis"><span>离开</span><span>5 秒</span><span>10 秒</span></div>
      <span>页面收集</span>
      <div class="track page"></div>
      <span>上游运行</span>
      <div class="track source" :class="{ interrupted: restarts }"></div>
    </div>

    <div aria-live="polite" class="outcome">
      <strong>页面收集 2 次，上游启动 {{ restarts ? 2 : 1 }} 次</strong>
      <div v-if="badge">角标还在订阅，收集者没有归零，停止计时没有开始。</div>
      <div v-else-if="restarts">第 5 秒上游停止。第 {{ away }} 秒返回，重新启动上游。</div>
      <div v-else>第 {{ away }} 秒返回时仍在等待期内，继续使用原来的上游。</div>
    </div>
  </section>
</template>

<style scoped>
.subscription {
  margin-block: 1.5em;
  padding: clamp(14px, 3vw, 24px);
  border: 1px solid var(--rule);
  border-radius: 16px;
  background: var(--paper);
  font-size: 15px;
  line-height: 1.55;
}
.controls, .durations, label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.controls {
  justify-content: space-between;
}
button, label {
  min-height: 42px;
  cursor: pointer;
}
button {
  border: 1px solid var(--rule);
  padding: 0 14px;
  color: var(--ink);
  border-radius: 24px;
}
button[aria-pressed='true'] {
  background: var(--wash);
  color: var(--blue);
  border-color: currentColor;
  font-weight: 600;
}
input {
  appearance: auto;
  width: 17px;
  height: 17px;
  accent-color: var(--blue);
}
.tracks {
  margin-block: 18px 22px;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  align-items: center;
  font-size: 14px;
}
.axis {
  display: flex;
  justify-content: space-between;
  color: var(--dim);
  font-variant-numeric: tabular-nums;
}
.track {
  height: 12px;
  border-radius: 4px;
  background-color: var(--rule);
}
.page {
  background-image: linear-gradient(to right, transparent var(--return), var(--blue) var(--return));
}
.source {
  --run: color-mix(in srgb, var(--blue) 55%, var(--ink));
  background-color: var(--run);
}
.source.interrupted {
  background-color: var(--rule);
  background-image: linear-gradient(to right,
    var(--run) 50%, transparent 50% var(--return), var(--run) var(--return));
}
.outcome {
  border-top: 1px solid var(--rule);
  padding-top: 14px;
}
.outcome div {
  margin-top: 5px;
}
</style>
