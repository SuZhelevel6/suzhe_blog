<script setup lang="ts">
import { pageLink } from '../home/articles'
import type { Chapter } from './course'
defineProps<{ chapter: Chapter }>()
</script>

<template>
  <ol class="sections" role="list">
    <li v-for="(item, i) in chapter.sections" :key="item">
      <span>{{ chapter.id }}.{{ i + 1 }}</span>
      <a :href="pageLink(chapter.route) + '#section-' + (i + 1)">
        {{ item }}
        <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
      </a>
    </li>
  </ol>
  <div class="practice">
    <span>实验</span>
    <a :href="pageLink(chapter.route) + '#lab'">{{ chapter.experiment }} ↗</a>
  </div>
</template>

<style lang="scss" scoped>
.sections,
.practice {
  margin: 0;
  padding: 0;
  font-size: 15px;
  line-height: 1.6;
  list-style: none;
  a {
    color: var(--blue);
  }
  a:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
}
.sections li,
.practice {
  display: grid;
  grid-template-columns: 3em 1fr;
  padding: 10px 0;
  border-bottom: 1px solid var(--rule);
  > span:first-child {
    font-size: 13px;
    color: var(--dim);
    font-variant-numeric: tabular-nums;
    padding-top: 2px;
  }
}
.sections a {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.sections a .icon {
  width: 15px;
  height: 15px;
  flex: none;
}
.practice {
  margin-top: 8px;
  color: var(--dim);
  border: none;
  > span:first-child {
    color: var(--blue);
    font-weight: 600;
  }
}
</style>
