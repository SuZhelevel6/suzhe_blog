<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from '../LabFrame.vue'
import ChoiceStrip from '../ChoiceStrip.vue'

const operation = ref(0)
const operations = [
  {
    name: 'recall', label: '开工前', request: '准备重构朗读面板',
    focus: [true, true, false],
    result: '取回「收起后继续播放」和个人适用的检查方法。先确认入口，再决定该保留什么。',
  },
  {
    name: 'record', label: '纠正时', request: '这里的收起不能停止播放',
    focus: [true, false, false],
    result: '已启用写入的前提下，把明确的产品决定存到本项目。没有批准跨项目推广，不改个人通用库。',
  },
  {
    name: 'verify', label: '交付前', request: '和开工前的工作区比一下',
    focus: [true, true, true],
    result: '对比本轮差异，核对适用的限制，提示该检查的模块。真实播放情况还得靠测试或设备确认。',
  },
]
const step = computed(() => operations[operation.value])
const sources = ['本项目决定', '跨项目经验', '工作区差异']
</script>

<template>
  <LabFrame title="两个窗口，一份本地工具" class="lesson-structure"
    note="架构示意 · 高亮本次操作涉及的资料。跨项目经验只包含已获准复用的内容。">
    <ChoiceStrip v-model="operation" :items="operations.map(op => op.label)" label="开发阶段" />
    <div class="pipeline lab-grid" role="status" aria-atomic="true">
      <div class="clients"><b>Cursor</b><b>Codex</b></div>
      <svg class="join" aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none">
        <path d="M75 0v7q0 5 6 5h138q6 0 6-5V0M150 12v12" />
      </svg>
      <div class="shared">
        <span>SKILL.md</span>
        <strong>{{ step.request }}</strong>
      </div>
      <div class="link"></div>
      <div class="cli">lessons.py <b>{{ step.name }}</b></div>
      <svg class="join" aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none">
        <path v-for="(on, i) in step.focus" :key="i" :class="{ on }"
          :d="'M150 0V12H' + (50 + 100 * i) + 'V24'" />
      </svg>
      <div class="sources">
        <span v-for="(label, i) in sources" :key="label" :class="{ on: step.focus[i] }">
          <small>{{ !step.focus[i] ? '不使用' : (operation === 1 ? '写入' : '核对') }}</small>
          {{ label }}
        </span>
      </div>
      <div class="result">{{ step.result }}</div>
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.lesson-structure {
  .pipeline { margin-top: 16px; padding: clamp(8px, 3cqi, 20px); text-align: center; }
  .clients, .sources {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(4px, 1cqi, 10px);
  }
  .clients b, .shared, .sources span, .cli {
    border-radius: 10px;
    padding: 9px 4px;
    background: var(--paper);
    border: 1px solid var(--rim);
    font-size: clamp(13px, 2.3cqi, 16px);
  }
  .clients b, .cli { font-family: var(--mono); }
  .join {
    display: block; width: 100%; height: 26px;
    stroke: var(--rim); stroke-width: 1.5; fill: none;
    path { vector-effect: non-scaling-stroke; }
    &:first-of-type, path.on { stroke: var(--accent); }
  }
  .link { width: 1.5px; height: 20px; background: var(--accent); margin-inline: auto; }
  .shared, .cli { max-width: 390px; margin: auto; }
  .shared span, .sources small { display: block; font-size: 12px; }
  .shared span { color: var(--accent); font-family: var(--mono); margin-bottom: 2px; }
  .cli { color: #e0eaff; background: #112747; border-color: #4365a5; }
  .cli b { color: #8bf6de; }
  .sources {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    color: var(--dim);
    span.on {
      border-color: color-mix(in srgb, var(--good) 48%, var(--rim));
      background: color-mix(in srgb, var(--good) 8%, var(--panel));
      color: var(--good);
      font-weight: 600;
    }
  }
  .result { font-size: 14px; text-align: left; margin-top: 15px; line-height: 1.7; }
  @container lab (max-width: 315px) {
    .sources span { padding-inline: 1px; font-size: 12px; }
  }
}
</style>
