<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from '../LabFrame.vue'
import { boot } from './models'

const selected = ref(3)
const times = ref(boot.map((item) => item.ms))
const total = computed(() => times.value.reduce((sum, n) => sum + n, 0))
const original = boot.reduce((sum, item) => sum + item.ms, 0)
const ratio = computed(() => Math.max(...times.value, 1600))
const elapsed = computed(() =>
  times.value.slice(0, selected.value + 1).reduce((sum, t) => sum + t, 0),
)
function reset() {
  times.value = boot.map((item) => item.ms)
  selected.value = 3
}
</script>
<template>
  <LabFrame
    class="boot-lab"
    title="从上电到第一帧"
    note="合成数据。这里按关键路径上的六段时间相加，实际启动中并行的工作不能重复计时。"
  >
    <template #actions><button type="button" @click="reset">恢复初始值</button></template>
    <div class="boot-total">
      <div>
        启动总耗时 <b>{{ (total / 1000).toFixed(2) }} s</b>
      </div>
      <span :class="{ faster: total < original }">{{
        total === original
          ? '基准耗时'
          : (total > original ? '增加 ' : '节省 ') + Math.abs(total - original) + ' ms'
      }}</span>
    </div>
    <div class="boot-stages" role="group" aria-label="选择启动阶段">
      <button
        v-for="(item, i) of boot"
        :key="item.name"
        type="button"
        @click="selected = i"
        :aria-pressed="selected === i"
      >
        <span>{{ item.name }}</span>
        <span class="boot-bar"
          ><i :style="{ width: (100 * times[i]) / ratio + '%' }" /><em
            :style="{ left: (100 * item.ms) / ratio + '%' }"
        /></span>
        <span>{{ times[i] }} ms</span>
      </button>
    </div>
    <label class="lab-range">
      <span>{{ boot[selected].name }}</span>
      <input
        type="range"
        v-model.number="times[selected]"
        min="50"
        max="2300"
        step="10"
        :aria-label="boot[selected].name + ' 阶段耗时'"
      />
      <output>{{ times[selected] }} ms</output>
    </label>
    <div class="lab-feedback" aria-live="polite">
      <b>累计 {{ elapsed }} ms。</b>{{ boot[selected].note }}
    </div>
    <div class="lab-buttons">
      <button :disabled="selected === 0" @click="selected--">上一阶段</button>
      <button class="lab-main" @click="selected = (selected + 1) % boot.length">
        {{ selected === 5 ? '回到上电' : '下一阶段' }} →
      </button>
    </div>
  </LabFrame>
</template>
<style lang="scss" scoped>
.boot-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--dim);
  b {
    color: var(--ink);
    font-size: 24px;
    margin-left: 4px;
  }
  .faster {
    color: var(--good);
  }
}
.boot-stages {
  display: grid;
  gap: 3px;
  margin: 12px 0;
  button {
    display: grid;
    grid-template-columns: 11ch 1fr 8ch;
    align-items: center;
    text-align: left;
    gap: 10px;
    span:last-child {
      text-align: right;
    }
    &[aria-pressed='true'] {
      background: var(--panel);
      color: var(--accent);
      box-shadow: inset 0 0 0 1px var(--rim);
    }
    @container lab (max-width:450px) {
      font-size: 12px;
      padding: 6px;
      gap: 6px;
    }
  }
  .boot-bar {
    height: 13px;
    background: var(--grid);
    position: relative;
    border-radius: 4px;
    i {
      display: block;
      height: 100%;
      background: var(--azure);
      border-radius: 4px;
    }
    em {
      position: absolute;
      top: -4px;
      height: 21px;
      width: 1px;
      background: var(--dim);
    }
  }
  button[aria-pressed='true'] i {
    background: var(--blue);
  }
}
</style>
