<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import { isArticle, pageLink, type BlogEntry } from './articles'

import { normalize, rankResults, type Result } from './search'

interface IndexedPage {
  url: string
  meta: { title?: string }
  excerpt: string
  sub_results?: { url: string; title: string }[]
}

interface Pagefind {
  search: (query: string) => Promise<{
    results: { data: () => Promise<IndexedPage> }[]
  }>
}

const props = defineProps<{ pages: BlogEntry[] }>()
const { site } = useData()
const dialog = ref<HTMLDialogElement>()
const query = ref('')
const bodyResults = ref<Result[]>([])
const pending = ref(false)
const field = ref<HTMLInputElement>()
const matches = ref<HTMLElement>()

const results = computed(() => {
  const text = normalize(query.value)
  if (!text)
    return props.pages
      .filter(isArticle)
      .slice(0, 6)
      .map(
        ({ route, meta }): Result => ({
          title: meta.title,
          href: pageLink(route),
        }),
      )
  return rankResults(text, props.pages, bodyResults.value, pageLink)
})

function indexedLink(url: string) {
  return url.startsWith(site.value.base) ? url : withBase(url)
}

// 复用站内 Pagefind 索引。开发预览、索引未到达或离线时仍可即时搜索页面标题与标签。
function loadSearch(): Promise<Pagefind> {
  const url = withBase('/pagefind/pagefind.js')
  return import(/* @vite-ignore */ url)
}

async function fullText(text: string) {
  const engine = await loadSearch()
  const terms =
    typeof Intl.Segmenter !== 'undefined' && /\p{Ideographic}/u.test(text)
      ? Array.from(
          new Intl.Segmenter('zh-CN', { granularity: 'word' }).segment(text),
          (item) => item.segment,
        ).join(' ')
      : text
  const data = await engine.search(terms)
  return Promise.all(
    data.results.slice(0, 20).map(async (hit) => {
      const { url, meta, excerpt, sub_results } = await hit.data()
      const title = meta.title?.split(' | ')[0] || decodeURI(url)
      const sections = (sub_results || [])
        .filter((section) => section.title && section.title !== title && section.url.includes('#'))
        .sort(
          (a, b) =>
            Number(normalize(b.title).includes(normalize(text))) -
            Number(normalize(a.title).includes(normalize(text))),
        )
        .slice(0, 2)
        .map((section) => ({ href: indexedLink(section.url), title: section.title }))
      return {
        href: indexedLink(url),
        title,
        sections,
        excerpt: excerpt.split(/<\/?mark>/g),
      }
    }),
  )
}

watch(query, (value, _, onCleanup) => {
  const text = value.trim()
  matches.value?.scrollTo(0, 0)
  bodyResults.value = []
  pending.value = false
  if (!text || import.meta.env.DEV) return
  let cancelled = false
  pending.value = true
  const timer = window.setTimeout(async () => {
    try {
      const hits = await fullText(text)
      if (!cancelled) bodyResults.value = hits
    } catch {
      // 保留已显示的本地结果。
    } finally {
      if (!cancelled) pending.value = false
    }
  }, 180)
  onCleanup(() => {
    cancelled = true
    window.clearTimeout(timer)
  })
})

function open() {
  query.value = ''
  dialog.value?.showModal()
  if (!import.meta.env.DEV) void loadSearch().catch(() => {})
  field.value?.focus()
  matches.value?.scrollTo(0, 0)
}
function onKey(event: KeyboardEvent) {
  if (event.isComposing || !matches.value) return
  const links = Array.from(matches.value.querySelectorAll('a'))
  if (event.key === 'Enter' && event.target === field.value) {
    event.preventDefault()
    links[0]?.click()
  }
  if (!links.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
  event.preventDefault()
  const index = links.findIndex((link) => link === event.target)
  if (event.key === 'ArrowDown') links[(index + 1) % links.length].focus()
  else if (index === 0) field.value?.focus()
  else links[index < 0 ? links.length - 1 : index - 1].focus()
}
function onShortcut(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (dialog.value?.open) dialog.value.close()
    else open()
  }
}
onMounted(() => window.addEventListener('keydown', onShortcut))
onUnmounted(() => window.removeEventListener('keydown', onShortcut))
defineExpose({ open })
</script>

<template>
  <dialog
    class="site-search"
    @keydown="onKey"
    ref="dialog"
    aria-label="搜索站内文章"
    @click.self="dialog?.close()"
    @close="query = ''"
  >
    <div class="search-bar">
      <svg class="icon" aria-hidden="true"><use href="#sz-find" /></svg>
      <input
        ref="field"
        v-model="query"
        type="search"
        autofocus
        aria-label="搜索文章与指南"
        placeholder="搜索文章与指南"
        autocomplete="off"
      />
      <button @click="dialog?.close()" aria-label="关闭搜索">关闭</button>
    </div>
    <div ref="matches" class="matches" aria-live="polite">
      <div class="match-heading">{{ query.trim() ? '搜索结果' : '推荐阅读' }}</div>
      <div v-for="hit in results" :key="hit.href" class="search-entry">
        <a :href="hit.href" @click="dialog?.close()">
          <strong>{{ hit.title }}</strong>
          <small v-if="hit.excerpt"
            ><template v-for="(fragment, index) in hit.excerpt" :key="index"
              ><mark v-if="index % 2">{{ fragment }}</mark
              ><template v-else>{{ fragment }}</template></template
            ></small
          >
        </a>
        <a
          v-for="section in hit.sections"
          :key="section.href"
          class="search-section"
          :href="section.href"
          @click="dialog?.close()"
        >
          <span aria-hidden="true">↳</span>{{ section.title }}
        </a>
      </div>
      <p v-if="pending">正在搜索正文…</p>
      <p v-else-if="results.length === 0">没有匹配的文章</p>
    </div>
    <div data-pagefind-ignore="all" class="search-help" aria-hidden="true">
      <span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span>
      <span><kbd>↵</kbd> 打开</span>
      <span><kbd>Esc</kbd> 关闭</span>
    </div>
  </dialog>
</template>
