<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { pageLink, type BlogEntry } from '../home/articles'
import { topicsFor } from './topics'
import { aiNative } from './readingOrder'

const props = defineProps<{ collection: string; pages: BlogEntry[] }>()
const topic = ref('')
const keyword = ref('')
function resetFilters() {
  keyword.value = ''
  topic.value = ''
}
const list = ref<HTMLElement>()
const groups = computed(() => topicsFor(props.collection, props.pages))
const total = computed(() => groups.value.reduce((n, group) => n + group.articles.length, 0))
const results = computed(() => {
  const words = keyword.value.toLowerCase().split(/\s+/).filter(Boolean)
  return groups.value
    .filter((group) => !topic.value || topic.value === group.title)
    .map((group) => ({
      ...group,
      articles: group.articles.filter(({ post, title, summary }) => {
        const text = [group.title, title, summary, post.meta.title, ...(post.meta.tag || [])]
          .join(' ')
          .toLowerCase()
        return words.every((word) => text.includes(word))
      }),
    }))
    .filter((group) => group.articles.length)
})
const count = computed(() => results.value.reduce((n, group) => n + group.articles.length, 0))

// 在文章页返回时还原筛选，输入每个字符不会产生额外的浏览历史。
onMounted(() => {
  const query = new URLSearchParams(location.search)
  const selected = query.get('topic')
  if (selected && groups.value.some((group) => group.title === selected)) topic.value = selected
  keyword.value = query.get('keyword') || ''
  watch(
    [topic, keyword],
    ([title, value]) => {
      const url = new URL(location.href)
      if (title) url.searchParams.set('topic', title)
      else url.searchParams.delete('topic')
      if (value) url.searchParams.set('keyword', value)
      else url.searchParams.delete('keyword')
      history.replaceState(history.state, '', url)
      if (list.value && list.value.getBoundingClientRect().top < 80) {
        list.value.scrollIntoView({ block: 'start' })
      }
    },
    { flush: 'post' },
  )
})
</script>

<template>
  <div
    id="collection-list"
    ref="list"
    class="collection-body"
    :class="{ 'one-topic': groups.length <= 1 }"
  >
    <div class="collection-controls" data-pagefind-ignore="all">
      <label class="collection-search">
        <svg class="icon" aria-hidden="true"><use href="#sz-find" /></svg>
        <input
          v-model="keyword"
          type="search"
          aria-label="在本栏目中搜索"
          placeholder="搜索本栏目"
        />
      </label>
      <template v-if="groups.length > 1">
        <div class="collection-topics" role="group" aria-label="按主题筛选">
          <button type="button" :aria-pressed="!topic" @click="topic = ''">
            全部文章<span>{{ total }}</span>
          </button>
          <button
            v-for="group in groups"
            :key="group.title"
            type="button"
            :aria-pressed="topic === group.title"
            @click="topic = group.title"
          >
            {{ group.title }}<span>{{ group.articles.length }}</span>
          </button>
        </div>
        <select v-model="topic" aria-label="按主题筛选">
          <option value="">全部文章 ({{ total }})</option>
          <option v-for="group in groups" :key="group.title" :value="group.title">
            {{ group.title }} ({{ group.articles.length }})
          </option>
        </select>
      </template>
    </div>
    <div class="collection-results">
      <p class="collection-count" role="status" data-pagefind-ignore="all">
        {{ keyword.trim() ? '匹配 ' : '共 ' }}{{ count }} 篇文章
      </p>
      <section v-for="group in results" :key="group.title" class="collection-topic">
        <h2>{{ group.title }}</h2>
        <div v-if="group.title === aiNative.title && !keyword.trim()" class="collection-guide">
          <p>按章节系统学习 AI 原生应用开发，结合交互实验和自测检验理解。</p>
          <a :href="pageLink('/ai/native/01-introduction')">
            第 1 章 · AI 原生应用的定义与边界<svg class="icon" aria-hidden="true">
              <use href="#sz-up-right" />
            </svg>
          </a>
        </div>
        <div v-if="group.title === '嵌入式 Android 开发指南'" class="collection-guide">
          <p>
            Amlogic S905X5M (S7D) Android 14 平台系统性学习资料，涵盖从 Bootloader
            到应用层的完整知识体系。
          </p>
          <a :href="pageLink('/android-system/embedded-guide/index')" title="文档索引与学习路径">
            学习路线总览<svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
          </a>
        </div>
        <ol role="list">
          <li v-for="{ post, title, summary } in group.articles" :key="post.route">
            <a :href="pageLink(post.route)">
              <span class="collection-title">{{ title }}</span>
              <span class="collection-summary">{{ summary }}</span>
              <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
            </a>
          </li>
        </ol>
      </section>
      <div v-if="!results.length" class="collection-empty">
        <p>没有符合条件的文章</p>
        <button type="button" @click="resetFilters">清除筛选</button>
      </div>
    </div>
  </div>
</template>
