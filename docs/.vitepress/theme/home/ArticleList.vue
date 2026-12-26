<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { categories, categoryId, isArticle, pageLink, type BlogEntry } from './articles'

const props = defineProps<{ pages: BlogEntry[] }>()
const filters = [{ id: '', name: '全部' }, ...categories]
const pageSize = 6
const selected = ref(0)
const tag = ref('')
const page = ref(1)
const hasInteracted = ref(false)
const section = ref<HTMLElement>()
const tags = computed(() => [
  ...new Set(props.pages.filter(isArticle).flatMap((post) => post.meta.tag || [])),
])

const results = computed(() => {
  if (tag.value)
    return props.pages.filter(isArticle).filter((post) => post.meta.tag?.includes(tag.value))
  const id = filters[selected.value].id
  return props.pages.filter(isArticle).filter(({ route }) => !id || categoryId(route) === id)
})
const total = computed(() => Math.max(1, Math.ceil(results.value.length / pageSize)))
const visible = computed(() => results.value.slice((page.value - 1) * pageSize, page.value * pageSize))

function category(post: BlogEntry) {
  if (post.meta.top) return '置顶'
  return categories.find(({ id }) => categoryId(post.route) === id)?.name || '博客'
}

function restore() {
  const query = new URLSearchParams(location.search)
  tag.value = query.get('tag') || ''
  selected.value = Math.max(
    0,
    filters.findIndex((item) => item.id === query.get('category')),
  )
  page.value = Math.min(total.value, Math.max(1, parseInt(query.get('pageNum') || '1', 10) || 1))
}

function select(index: number, nextPage = 1, nextTag = '') {
  hasInteracted.value = true
  selected.value = index
  page.value = nextPage
  tag.value = nextTag
  const menu = section.value?.querySelector('details')
  if (menu?.open) menu.open = false
  const url = new URL(location.href)
  for (const key of ['category', 'pageNum', 'tag', 'type']) url.searchParams.delete(key)
  if (index) url.searchParams.set('category', filters[index].id)
  if (nextTag) url.searchParams.set('tag', nextTag)
  if (nextPage > 1) url.searchParams.set('pageNum', String(nextPage))
  url.hash = 'writing'
  if (url.href !== location.href) {
    // 保存 VitePress 返回本页时使用的滚动位置。
    history.replaceState({ ...history.state, scrollPosition: window.scrollY }, '')
    history.pushState({}, '', url)
  }
  if (section.value && section.value.getBoundingClientRect().top < 0) {
    section.value.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
}

onMounted(() => {
  restore()
  window.addEventListener('popstate', restore)
  // 文章页的标签入口没有 #writing，定位到筛选后的列表。
  if (
    (tag.value || page.value > 1 || selected.value) &&
    !location.hash &&
    !history.state?.scrollPosition
  ) {
    nextTick(() => section.value?.scrollIntoView({ behavior: 'instant' }))
  }
})
onUnmounted(() => window.removeEventListener('popstate', restore))
</script>

<template>
  <section id="writing" ref="section" aria-label="博客文章">
    <div class="listtop">
      <h2>全部文章</h2>
      <div class="filters" role="group" aria-label="文章分类" :style="{ '--count': filters.length }">
        <span
          v-show="!tag"
          aria-hidden="true"
          :style="{ transform: 'translateX(' + selected * 100 + '%)' }"
        ></span>
        <button
          v-for="(item, index) in filters"
          :key="item.id"
          :aria-pressed="!tag && selected === index"
          @click="select(index)"
        >
          {{ item.name }}
        </button>
      </div>
    </div>
    <div v-if="tag" class="tag-filter">
      <button @click="select(0)" :aria-label="'清除标签 ' + tag"># {{ tag }}　×</button>
    </div>
    <div
      class="post-list"
      :class="{ changed: hasInteracted }"
      :key="selected + '-' + page + '-' + tag"
      aria-live="polite"
    >
      <a v-for="post in visible" :key="post.route" class="post" :href="pageLink(post.route)">
        <span class="meta" :class="{ pinned: post.meta.top }">{{ category(post) }}</span>
        <span class="post-title">{{ post.meta.title }}</span>
        <time v-if="post.meta.date" :datetime="post.meta.date.slice(0, 10).replaceAll('/', '-')">{{
          post.meta.date.slice(0, 10)
        }}</time>
        <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
      </a>
      <p v-if="!visible.length">没有符合条件的文章。</p>
    </div>
    <div class="pagination">
      <details v-if="tags.length" class="tag-cloud">
        <summary>标签</summary>
        <div>
          <button v-for="label in tags" :key="label" @click="select(0, 1, label)">{{ label }}</button>
        </div>
      </details>
      <nav v-if="total > 1" aria-label="文章分页">
        <button :disabled="page <= 1" @click="select(selected, page - 1, tag)">上一页</button>
        <span aria-live="polite">{{ page }} / {{ total }}</span>
        <button :disabled="page >= total" @click="select(selected, page + 1, tag)">下一页</button>
      </nav>
    </div>
  </section>
</template>
