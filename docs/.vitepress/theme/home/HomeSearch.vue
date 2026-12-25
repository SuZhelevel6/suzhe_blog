<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import { pageLink, type BlogEntry } from './articles'

interface Result {
  href: string
  title: string
  excerpt?: string
}

interface Pagefind {
  search: (query: string) => Promise<{
    results: { data: () => Promise<{ url: string; meta: { title?: string }; excerpt: string }> }[]
  }>
}

const props = defineProps<{ pages: BlogEntry[] }>()
const { site } = useData()
const dialog = ref<HTMLDialogElement>()
const query = ref('')
const bodyResults = ref<Result[]>([])
const pending = ref(false)

const results = computed(() => {
  const text = query.value.trim().toLowerCase()
  const hits = new Map<string, Result>()
  for (const { route, meta } of props.pages) {
    if (text && ![meta.title, route, ...(meta.tag || [])].some((x) => x.toLowerCase().includes(text)))
      continue
    const href = pageLink(route)
    hits.set(decodeURI(href), { title: meta.title, href })
    if (!text && hits.size === 6) break
  }
  for (const hit of bodyResults.value) {
    const key = decodeURI(hit.href)
    hits.set(key, { ...hit, title: hits.get(key)?.title || hit.title })
  }
  return [...hits.values()]
})

// 复用站内 Pagefind 索引。开发预览、索引未到达或离线时仍可即时搜索页面标题与标签。
async function fullText(text: string) {
  const url = withBase('/pagefind/pagefind.js')
  const engine: Pagefind =
    (window as Window & { __pagefind__?: Pagefind }).__pagefind__ ??
    (await import(/* @vite-ignore */ url))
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
      const { url, meta, excerpt } = await hit.data()
      const href = url.startsWith(site.value.base) ? url : withBase(url)
      return {
        href,
        title: meta.title?.split(' | ')[0] || decodeURI(url),
        excerpt: excerpt.replace(/<\/?mark>/g, ''),
      }
    }),
  )
}

watch(query, (value, _, onCleanup) => {
  const text = value.trim()
  bodyResults.value = []
  pending.value = false
  if (!text || import.meta.env.DEV) return
  let cancelled = false
  pending.value = true
  const timer = window.setTimeout(async () => {
    try {
      const matches = await fullText(text)
      if (!cancelled) bodyResults.value = matches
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
  <dialog ref="dialog" aria-label="搜索站内文章" @click.self="dialog?.close()" @close="query = ''">
    <form method="dialog">
      <svg class="icon" aria-hidden="true"><use href="#sz-find" /></svg>
      <input
        v-model="query"
        type="search"
        autofocus
        aria-label="搜索文章与指南"
        placeholder="搜索文章与指南"
        autocomplete="off"
        @keydown.enter.prevent="dialog?.querySelector('a')?.click()"
      />
      <button aria-label="关闭搜索">关闭</button>
    </form>
    <div class="matches" aria-live="polite">
      <a v-for="hit in results" :href="hit.href" :key="hit.href" @click="dialog?.close()">
        <strong>{{ hit.title }}</strong>
        <small v-if="hit.excerpt">{{ hit.excerpt }}</small>
      </a>
      <p v-if="pending">正在搜索正文…</p>
      <p v-else-if="results.length === 0">没有匹配的文章</p>
    </div>
  </dialog>
</template>
