<script setup lang="ts">
import { data as stats } from '../../../stats.data'
import { categories } from '../home/articles'

const figures = [
  { label: '博客文章', value: stats.totalArticles },
  { label: 'Android 相关文章', value: stats.androidCount },
  { label: '内容分类', value: categories.length },
  {
    label: '总字数',
    value: stats.totalWords < 10000 ? stats.totalWords : (stats.totalWords / 10000).toFixed(1) + ' 万',
    exact: stats.totalWords.toLocaleString('zh-CN') + ' 字',
  },
]
</script>

<template>
  <dl aria-label="博客统计" class="figures">
    <div v-for="figure in figures" :key="figure.label">
      <dt>{{ figure.label }}</dt>
      <dd :title="figure.exact">{{ figure.value }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.figures {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: clamp(22px, 3.1vw, 41px) 0;
  background: var(--frost);
  box-shadow:
    inset 0 1px 0 var(--inset),
    inset 0 0 0 1px var(--rim),
    0 12px 48px var(--shadow);
  border-radius: 26px;
}
.figures div {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  gap: 9px;
}
.figures div + div {
  border-left: 1px solid var(--rule);
}
dt {
  font-size: clamp(13px, 1.1vw, 16px);
  color: var(--dim);
}
dd {
  line-height: 1.1;
  margin: 0;
  font-size: clamp(32px, 3.8vw, 62px);
  letter-spacing: -0.055em;
  font-weight: 610;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 600px) {
  .figures {
    grid-template-columns: 1fr 1fr;
    row-gap: 25px;
    border-radius: 20px;
  }
  .figures div:nth-child(3) {
    border-left: none;
  }
  .figures div {
    gap: 6px;
  }
}
</style>
