<script setup lang="ts">
import { computed, ref } from 'vue'

const cases = [
  {
    title: '工单分类器',
    result: '功能故障',
    note: '这个分类器用工单和标签训练。它从预先规定的类别里选一项。换成翻译任务，原有的分类输出层无法直接给出译文。',
  },
  {
    title: '通用模型分类',
    result: '功能故障',
    note: '通用语言模型也可以按指令选一个标签。底层模型能生成文本，应用对外提供的依然是分类功能。',
  },
  {
    title: '专用翻译模型',
    result: 'The app closes when I turn the page.',
    note: '这个模型只针对中译英训练。它能生成新的句子，但这里没有假定它能迁移到摘要、问答等其他任务。',
  },
  {
    title: '通用模型翻译',
    result: 'The app closes when I turn the page.',
    note: '将右上角同一个通用语言模型的指令改成翻译。模型参数保持不变，下游任务和验收方法都变了。',
  },
]
const index = ref(1)
const active = computed(() => cases[index.value])
</script>

<template>
  <figure
    class="reader-figure model-matrix"
    aria-label="任务类型与模型适配范围"
    data-pagefind-ignore="all"
  >
    <figcaption><b>图 1.1　任务与模型</b><span>选择格子查看示例</span></figcaption>
    <div class="matrix" role="group" aria-label="模型与任务组合">
      <span></span><span>专用模型</span><span>基础模型</span>
      <template v-for="(row, r) in ['分类', '生成']" :key="row">
        <span>{{ row }}</span>
        <button
          v-for="(entry, i) in cases.slice(2 * r, 2 * r + 2)"
          type="button"
          :key="entry.title"
          :aria-pressed="index === 2 * r + i"
          @click="index = 2 * r + i"
        >
          {{ entry.title }}
        </button>
      </template>
    </div>
    <div class="trace" aria-live="polite">
      <span>输入</span>
      <div>我一翻页，应用就退出了。</div>
      <span>目标</span>
      <div>{{ index < 2 ? '归入功能故障、使用咨询或改进建议。' : '将用户的描述翻译成英文。' }}</div>
      <span>示例输出</span>
      <div>{{ active.result }}</div>
    </div>
    <div class="demo-detail" role="status">{{ active.note }}</div>
  </figure>
</template>

<style lang="scss" scoped>
.model-matrix {
  font-size: 15px;
  .matrix {
    margin: 20px 0 16px;
    display: grid;
    grid-template-columns: auto repeat(2, minmax(0, 1fr));
    gap: 7px;
    text-align: center;
    align-items: center;
    font: 500 14px/1.5 var(--body-font);
    span {
      color: var(--dim);
    }
    span:nth-child(3n + 1) {
      padding-right: 6px;
    }
    button {
      font: inherit;
      text-wrap: balance;
      border-radius: 7px;
      padding: 8px 4px;
      background: var(--panel);
      box-shadow: inset 0 0 0 1px var(--rule);
      height: 100%;
      color: var(--ink);
      &:hover {
        box-shadow: inset 0 0 0 1px var(--blue);
      }
      &[aria-pressed='true'] {
        background: var(--blue);
        color: var(--bg);
        font-weight: 600;
      }
    }
  }
  .trace {
    display: grid;
    grid-template-columns: 5em 1fr;
    gap: 5px;
    font: 400 15px/1.7 var(--body-font);
    border-top: 1px solid var(--rule);
    padding-top: 16px;
  }
  .trace span {
    color: var(--dim);
  }
  .demo-detail {
    font-family: var(--body-font);
  }
  @media (max-width: 440px) {
    .matrix {
      font-size: 13px;
    }
    .matrix button {
      min-height: 56px;
    }
  }
}
</style>
