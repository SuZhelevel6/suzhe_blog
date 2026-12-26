<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { categories, categoryId, pageLink, type BlogEntry } from '../home/articles'
import { aiNative } from '../collection/readingOrder'
import { topicsFor } from '../collection/topics'
import { data as reading } from './reading.data'
import ReaderOutline from './ReaderOutline.vue'
import { useCodeTools } from './useCodeTools'

const props = defineProps<{ pages: BlogEntry[] }>()
const { page, frontmatter, theme } = useData()
const route = computed(() => '/' + page.value.relativePath.replace(/\.md$/, ''))
const group = computed(() => categories.find((item) => item.id === categoryId(route.value)))
const chapter = computed(() => aiNative.items.findIndex(([path]) => path === route.value) + 1)
const article = computed(() => props.pages.find((item) => item.route === route.value))
const info = computed(() => reading[page.value.relativePath])
const author = computed(() => frontmatter.value.author || theme.value.blog.author || '苏柘')
const date = computed(() => article.value?.meta.date?.slice(0, 10).replaceAll('/', '-'))
const body = ref<HTMLElement>()
const collapsed = ref(false)
useCodeTools(body)

// Some older notes start with a section like “前言” and have no explicit title.
const title = computed(() => {
  const name = route.value.split('/').pop()!
  const heading = info.value?.heading
  if (heading && !/^(前言|项目需求[：:]?)$/.test(heading)) {
    const supplied = frontmatter.value.title?.trim()
    return supplied && !heading.startsWith(supplied) && !route.value.endsWith('/index')
      ? supplied
      : heading
  }
  return frontmatter.value.title || name
})
const repeated = computed(() => title.value === info.value?.heading)
// Previous/next follow the same curated learning path as the category view.
const section = computed(() =>
  group.value
    ? topicsFor(group.value.id, props.pages).flatMap((topic) => topic.articles.map((item) => item.post))
    : [],
)
const position = computed(() => section.value.findIndex((item) => item.route === route.value))
const previous = computed(() => section.value[position.value - 1])
const next = computed(() => (position.value < 0 ? null : section.value[position.value + 1]))
const related = computed(() => {
  const folder = route.value.slice(0, route.value.lastIndexOf('/') + 1)
  const tags = new Set(article.value?.meta.tag)
  const relevance = (post: BlogEntry) =>
    Number(post.route.startsWith(folder)) + (post.meta.tag?.filter((t) => tags.has(t)).length || 0)
  return section.value
    .filter((_, i) => Math.abs(position.value - i) > 1)
    .sort((a, b) => relevance(b) - relevance(a))
    .slice(0, 3)
})

const feedback = ref('')
let reset: ReturnType<typeof setTimeout>
async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href)
    feedback.value = '已复制'
  } catch {
    feedback.value = '请复制地址栏链接'
  }
  clearTimeout(reset)
  reset = setTimeout(() => {
    feedback.value = ''
  }, 2300)
}
onUnmounted(() => clearTimeout(reset))
</script>

<template>
  <div class="sz-reader" :class="{ 'is-collapsed': collapsed }">
    <div class="reader-main">
      <article ref="body" :class="{ 'has-source-title': repeated }">
        <nav class="reader-path" aria-label="面包屑" data-pagefind-ignore="all">
          <a :href="withBase('/')">首页</a>
          <template v-if="group">
            <span aria-hidden="true">/</span>
            <a :href="withBase('/' + group.id + '/')">{{ group.title }}</a>
          </template>
          <template v-if="chapter">
            <span aria-hidden="true">/</span>
            <a :href="withBase('/ai/?topic=' + encodeURIComponent(aiNative.title) + '#collection-list')">
              {{ aiNative.title }} · 第 {{ chapter }} 篇
            </a>
          </template>
          <template
            v-if="route.startsWith('/android-system/embedded-guide/') && !route.endsWith('/index')"
          >
            <span aria-hidden="true">/</span>
            <a :href="withBase('/android-system/embedded-guide/')">嵌入式 Android</a>
          </template>
        </nav>
        <h1 class="reader-title" data-pagefind-meta="title">
          <span v-for="(part, i) in title.match(/[^，]+，?/g) || [title]" :key="i">{{ part }}</span>
        </h1>
        <div class="reader-byline" data-pagefind-ignore="all">
          <a :href="withBase('/AboutMe.html')">
            <img :src="withBase('/touxiang.jpg')" alt="" width="30" height="30" />{{ author }}
          </a>
          <time v-if="date" :datetime="date">{{ date.replaceAll('-', '.') }}</time>
          <span v-if="info" class="word-total">{{ info.words.toLocaleString('zh-CN') }} 字</span>
          <span v-if="info">约 {{ info.minutes }} 分钟</span>
          <button type="button" aria-label="复制链接" title="复制链接" @click="copyLink">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="feedback === '已复制'" d="m5 12 4 4L19 6" />
              <path
                v-else
                d="m10 14 4-4m-4-2 3-3a4.24 4.24 0 0 1 6 6l-3 3m-2 2-3 3a4.24 4.24 0 0 1-6-6l3-3"
              />
            </svg>
            <span class="copy-caption">复制链接</span>
            <span role="status" class="copy-result">{{ feedback }}</span>
          </button>
        </div>
        <Content class="vp-doc" />
        <p v-if="!info" class="reader-unpublished">这篇笔记还在整理中。</p>
        <div v-if="article?.meta.tag?.length" class="reader-tags" data-pagefind-ignore="all">
          <a
            v-for="tag in article.meta.tag"
            :key="tag"
            :href="withBase('/?tag=' + encodeURIComponent(tag) + '#writing')"
            ># {{ tag }}</a
          >
        </div>
      </article>
      <div class="reader-more" data-pagefind-ignore="all">
        <nav v-if="previous || next" aria-label="同栏目文章" class="reader-adjacent">
          <a v-if="previous" :href="pageLink(previous.route)">
            <span
              ><svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>上一篇</span
            >
            <strong>{{ previous.meta.title }}</strong>
          </a>
          <a v-if="next" :href="pageLink(next.route)" class="reader-next">
            <span
              >下一篇<svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg
            ></span>
            <strong>{{ next.meta.title }}</strong>
          </a>
        </nav>
        <section v-if="related.length" class="reader-related">
          <h2>相关文章</h2>
          <a v-for="item in related" :key="item.route" :href="pageLink(item.route)">
            {{ item.meta.title }}<svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
          </a>
        </section>
      </div>
    </div>
    <ReaderOutline :article="body" v-model:collapsed="collapsed" />
  </div>
</template>
