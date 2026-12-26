<script setup lang="ts">
import { computed, ref } from 'vue'

const fixed = ref(false)
const click = ref(100)
const wait = computed(() => (fixed.value ? 0 : 1200 - click.value))
</script>

<template>
  <figure
    class="reader-figure lock-demo"
    aria-label="读盘与点击的时间线示意"
    data-pagefind-ignore="all"
  >
    <figcaption>
      <b>点击会等多久？</b>
      <div class="demo-choice" role="group" aria-label="读取策略">
        <button type="button" :aria-pressed="!fixed" @click="fixed = false">修复前</button>
        <button type="button" :aria-pressed="fixed" @click="fixed = true">修复后</button>
      </div>
    </figcaption>
    <div class="tracks" :style="{ '--click': click / 12 + '%' }">
      <span>后台</span>
      <div class="lane load">{{ fixed ? '构建新快照' : '持锁读盘' }} · 1,200 ms</div>
      <span>主线程</span>
      <div class="lane main-track" :class="{ fixed }">
        <i></i><span>{{ fixed ? '读取快照' : '等锁' }} · {{ wait.toLocaleString('zh-CN') }} ms</span>
      </div>
      <div class="scale"><span>0</span><span>600</span><span>1,200 ms</span></div>
    </div>
    <label>
      <span>点击时刻</span>
      <input
        v-model.number="click"
        type="range"
        min="0"
        max="1200"
        step="10"
        aria-label="点击时刻"
        :aria-valuetext="click + ' 毫秒'"
      />
      <output>{{ click }} ms</output>
    </label>
    <div class="demo-detail" aria-live="polite">
      <template v-if="fixed"
        >主线程读取已有快照，无需等待本次读盘。还没有快照时，界面可显示加载状态。</template
      >
      <template v-else-if="wait"
        >后台线程到 1,200 ms 才释放锁。此时点击，主线程需再等
        {{ wait.toLocaleString('zh-CN') }} ms。</template
      >
      <template v-else>读盘已结束，锁已释放。此时点击无需等待这次读盘。</template>
    </div>
  </figure>
</template>

<style scoped lang="scss">
.lock-demo {
  .tracks {
    display: grid;
    align-items: center;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 12px 16px;
    font-size: 14px;
    margin-block: 24px 14px;
  }
  .lane {
    position: relative;
    text-align: center;
    padding: 6px 0;
    font-size: 13px;
    color: var(--ink);
    border-radius: 5px;
  }
  .load {
    background: color-mix(in srgb, var(--blue) 16%, var(--paper));
    &::after {
      content: '';
      position: absolute;
      left: var(--click);
      top: -7px;
      height: calc(200% + 26px);
      border-left: 1px dashed var(--blue);
      z-index: 1;
    }
  }
  .main-track {
    background: var(--paper);
    isolation: isolate;
    i {
      position: absolute;
      inset: 0 0 0 var(--click);
      background:
        repeating-linear-gradient(120deg, transparent 0 4px, var(--wash) 4px 8px),
        color-mix(in srgb, var(--blue) 20%, transparent);
      z-index: -1;
    }
    &.fixed i {
      display: none;
    }
  }
  .scale {
    grid-column: 2;
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--dim);
    margin-top: -6px;
    position: relative;
    span:nth-child(2) {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
    }
  }
  label {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 13px;
  }
  input {
    flex: 1;
    min-width: 0;
    height: 38px;
    accent-color: var(--blue);
    cursor: ew-resize;
  }
  output {
    color: var(--blue);
    min-width: 7ch;
    text-align: right;
  }
  @media (max-width: 560px) {
    .tracks {
      gap: 12px 8px;
      font-size: 12px;
    }
    .lane {
      font-size: 11px;
    }
    label {
      gap: 8px;
      font-size: 12px;
    }
  }
}
</style>
