<script setup lang="ts">
import { computed } from 'vue'
import { learningPaths } from '../collection/paths'
import { pageLink, type BlogEntry } from '../home/articles'

const props = defineProps<{ route: string; pages: BlogEntry[] }>()
const paths = computed(() => {
  const routes = new Set(props.pages.map((p) => p.route))
  return learningPaths
    .filter((p) => p.steps.some(([key]) => key === props.route))
    .map((p) => ({ title: p.title, steps: p.steps.filter(([key]) => routes.has(key)) }))
    .filter((p) => p.steps.length > 1)
})
</script>
<template>
  <nav
    v-for="path in paths"
    class="reading-path"
    :key="path.title"
    :aria-label="'学习路线 · ' + path.title"
  >
    <div class="trail-title">
      <span>学习路线</span>
      <h2>{{ path.title }}</h2>
    </div>
    <ol>
      <li v-for="([key, label, id], i) in path.steps" :key="key">
        <a
          :href="pageLink(key) + (id ? '#' + id : '')"
          :aria-current="key === route ? 'page' : undefined"
        >
          <span>{{ String(i + 1).padStart(2, '0') }}</span>
          {{ label }}
          <small v-if="key === route">正在读</small>
          <svg class="icon" v-else aria-hidden="true"><use href="#sz-arrow" /></svg>
        </a>
      </li>
    </ol>
  </nav>
</template>
<style lang="scss" scoped>
.reading-path {
  background: linear-gradient(115deg, var(--sky), var(--frost));
  padding: clamp(16px, 2.4vw, 28px);
  border-radius: 18px;
  display: grid;
  grid-template-columns: 33% 1fr;
  gap: 24px;
  margin: 26px 0;
  .trail-title {
    span {
      font-size: 13px;
      color: var(--blue);
    }
    h2 {
      margin-top: 8px;
      font-weight: 650;
      line-height: 1.5;
      font-size: 19px;
      text-wrap: balance;
    }
  }
  ol {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li + li {
    border-top: 1px solid var(--rule);
  }
  a {
    min-height: 46px;
    padding-block: 10px;
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 15px;
    line-height: 1.5;
    &[aria-current],
    &:hover {
      color: var(--blue);
    }
    &[aria-current] {
      font-weight: 600;
    }
    span {
      font-size: 12px;
      color: var(--dim);
    }
    small,
    .icon {
      margin-left: auto;
      flex-shrink: 0;
    }
    .icon {
      width: 16px;
      height: 16px;
    }
  }
  @media (max-width: 680px) {
    grid-template-columns: 1fr;
    gap: 10px;
    a {
      font-size: 14px;
    }
  }
}
</style>
