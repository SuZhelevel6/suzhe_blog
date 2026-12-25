<script setup lang="ts">
import { data as stats } from '../../../stats.data'

// 格式化字数显示
function formatWordCount(count: number): string {
  if (count >= 10000) {
    return (count / 10000).toFixed(1) + ' 万'
  }
  return count.toLocaleString()
}
</script>

<template>
  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-number">{{ stats.totalArticles }}</div>
      <div class="stat-label">篇文章</div>
    </div>
    <div class="stat-card">
      <div class="stat-number">4</div>
      <div class="stat-label">个分类</div>
    </div>
    <div class="stat-card">
      <div class="stat-number">{{ stats.androidCount }}</div>
      <div class="stat-label">Android 相关</div>
    </div>
    <div class="stat-card">
      <div class="stat-number">{{ formatWordCount(stats.totalWords) }}</div>
      <div class="stat-label">总字数</div>
    </div>
  </div>
</template>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 640px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.stat-card {
  padding: 20px 8px;
  text-align: center;
  border-radius: 18px;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
}

.stat-number {
  color: var(--vp-c-brand-1);
  font-size: clamp(1.5rem, 3vw, 1.875rem);
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: -.035em;
  font-variant-numeric: tabular-nums;
}

.stat-label {
  font-size: .8125rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
  margin-top: 6px;
}
</style>
