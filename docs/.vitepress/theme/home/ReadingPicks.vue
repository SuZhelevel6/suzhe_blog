<script setup lang="ts">
import { computed } from 'vue'
import { categories, categoryId, pageLink, type BlogEntry } from './articles'
import type { PickEntry } from './picks'

const props = defineProps<{ pages: BlogEntry[]; entries: PickEntry[]; title: string; label: string }>()
const rows = computed(() =>
  props.entries.flatMap(({ route, tag, title }) => {
    const post = props.pages.find((page) => page.route === route)
    if (!post) return []
    const category = categories.find((item) => item.id === categoryId(route))?.title
    return [{ route, category, tag, title: title || post.meta.title }]
  }),
)
</script>

<template>
  <section v-if="rows.length" class="picks" aria-live="polite" :aria-label="title">
    <div class="listtop">
      <h2>{{ title }}</h2>
      <span aria-hidden="true">{{ label }}</span>
    </div>
    <div class="post-list" :key="label">
      <a v-for="row in rows" :key="row.route" class="post" :href="pageLink(row.route)">
        <span class="meta">{{ row.category }}</span>
        <span class="post-title"
          ><span v-for="(clause, i) in row.title.match(/[^，]+，?/g) || [row.title]" :key="i">{{
            clause
          }}</span></span
        >
        <span class="post-note">{{ row.tag }}</span>
        <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
      </a>
    </div>
  </section>
</template>
