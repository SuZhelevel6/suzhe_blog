<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { categories, categoryId, isArticle, pageLink, type BlogEntry } from '../home/articles'
import { anrCases } from '../collection/readingOrder'
import { topicsFor } from '../collection/topics'
import { data as reading } from './reading.data'
import BookContents from './BookContents.vue'
import ReadingPath from './ReadingPath.vue'
import ReadingPreferences from './ReadingPreferences.vue'
import ImageViewer from './ImageViewer.vue'
import { useReadingPosition } from './useReadingPosition'
import ReaderOutline from './ReaderOutline.vue'
import { useCodeTools } from './useCodeTools'

const props = defineProps<{ pages: BlogEntry[] }>()
const { page, frontmatter, theme } = useData()
const route = computed(() => '/' + page.value.relativePath.replace(/\.md$/, ''))
const group = computed(() => categories.find((item) => item.id === categoryId(route.value)))
const chapter = computed(() => anrCases.items.findIndex(([path]) => path === route.value) + 1)
const article = computed(() => props.pages.find((item) => item.route === route.value))
const info = computed(() => reading[page.value.relativePath])
const author = computed(() => frontmatter.value.author || theme.value.blog.author || '苏柘')
const date = computed(() => article.value?.meta.date?.slice(0, 10).replaceAll('/', '-'))
const body = ref<HTMLElement>()
const collapsed = ref(false)
const prefs = ref<InstanceType<typeof ReadingPreferences>>()
const { last, resume, dismiss } = useReadingPosition(body, route.value)
useCodeTools(body)
const bookRoute = computed(() => article.value?.meta.book || route.value)
const chapters = computed(() =>
  props.pages
    .filter((p) => p.meta.book === bookRoute.value)
    .sort((a, b) => (a.meta.chapter || 0) - (b.meta.chapter || 0)),
)
const book = computed(() =>
  chapters.value.length ? props.pages.find((p) => p.route === bookRoute.value) : undefined,
)
const isBookIndex = computed(() => book.value?.route === route.value)
const introFirst = computed(() => isBookIndex.value && frontmatter.value.chaptersAfterIntro)
const totals = computed(() => {
  if (!isBookIndex.value) return info.value
  const parts = [info.value, ...chapters.value.map((c) => reading[c.route.slice(1) + '.md'])]
  return {
    minutes: parts.reduce((sum, p) => sum + (p?.minutes || 0), 0),
    words: parts.reduce((sum, p) => sum + (p?.words || 0), 0),
  }
})

const title = computed(
  () => frontmatter.value.title || page.value.title || route.value.split('/').pop(),
)
// Stay inside the current book or topic, even where a category contains several series.
const section = computed(() => {
  if (book.value) return [book.value, ...chapters.value]
  if (!group.value) return []
  const topic = topicsFor(group.value.id, props.pages).find((t) =>
    t.articles.some((a) => a.post.route === route.value),
  )
  return topic?.articles.map((a) => a.post) || []
})
const position = computed(() => section.value.findIndex((item) => item.route === route.value))
const previous = computed(() => section.value[position.value - 1])
const next = computed(() => (position.value < 0 ? null : section.value[position.value + 1]))
const related = computed(() => {
  if (article.value?.meta.book) return []
  const tags = new Set(article.value?.meta.tag || [])
  const siblings = new Set(section.value.map((p) => p.route))
  const excluded = new Set([route.value, previous.value?.route, next.value?.route])
  const rank = (p: BlogEntry) =>
    Number(siblings.has(p.route)) * 2 +
    (p.meta.tag || []).filter((tag) => tags.has(tag) && !['Android', 'AI', '系统'].includes(tag))
      .length
  return props.pages
    .filter((p) => isArticle(p) && !excluded.has(p.route) && rank(p) > 0)
    .sort((a, b) => rank(b) - rank(a))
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
      <article ref="body">
        <nav class="reader-path" aria-label="面包屑" data-pagefind-ignore="all">
          <a :href="withBase('/')">首页</a>
          <template v-if="group">
            <span aria-hidden="true">/</span>
            <a :href="withBase('/' + group.id + '/')">{{ group.title }}</a>
          </template>
          <template v-if="book && !isBookIndex">
            <span aria-hidden="true">/</span>
            <a :href="pageLink(book.route) + '#chapters'">{{ book.meta.title }}</a>
          </template>
          <template v-if="chapter">
            <span aria-hidden="true">/</span>
            <a
              :href="
                withBase('/ai/?topic=' + encodeURIComponent(anrCases.title) + '#collection-list')
              "
            >
              {{ anrCases.title }} · 第 {{ chapter }} 篇
            </a>
          </template>
          <template
            v-if="route.startsWith('/android-system/embedded-guide/') && !route.endsWith('/index')"
          >
            <span aria-hidden="true">/</span>
            <a :href="withBase('/android-system/embedded-guide/')">嵌入式 Android</a>
          </template>
        </nav>
        <h1
          :id="frontmatter.titleId"
          class="reader-title"
          :class="{ 'course-title': book?.meta.knowledgeMap }"
          data-pagefind-body
          data-pagefind-meta="title"
        >
          <span
            v-for="(part, i) in frontmatter.titleParts || [title]"
            :key="i"
            :class="{ phrase: part.length <= 8 }"
            >{{ part }}</span
          >
        </h1>
        <div class="reader-byline" data-pagefind-ignore="all">
          <a :href="withBase('/AboutMe.html')">
            <img src="../assets/suzhe/avatars/02-wave.webp" alt="" width="30" height="30" />{{ author }}
          </a>
          <time v-if="date" :datetime="date">{{ date.replaceAll('-', '.') }}</time>
          <span v-if="totals" class="word-total"
            >{{ totals.words.toLocaleString('zh-CN') }} 字</span
          >
          <span v-if="totals"
            ><span v-if="isBookIndex" class="book-prefix">全书</span>约
            {{ totals.minutes }} 分钟</span
          >
          <button
            type="button"
            class="typography-toggle"
            title="阅读设置"
            aria-label="阅读设置"
            aria-haspopup="dialog"
            @click="prefs?.open()"
          >
            Aa
          </button>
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
        <div class="resume-reading" v-if="last && !isBookIndex" data-pagefind-ignore="all">
          <button type="button" @click="resume">继续上次阅读 · {{ last.percent }}% →</button>
          <button type="button" @click="dismiss" aria-label="清除阅读进度">×</button>
        </div>
        <BookContents
          v-if="book && !introFirst"
          :book="book"
          :chapters="chapters"
          :current="route"
        />
        <Content class="vp-doc" />
        <BookContents
          v-if="book && introFirst"
          :book="book"
          :chapters="chapters"
          :current="route"
        />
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
        <ReadingPath v-if="!article?.meta.book" :pages="pages" :route="route" />
        <nav v-if="previous || next" aria-label="同栏目文章" class="reader-adjacent">
          <a v-if="previous" :href="pageLink(previous.route)">
            <span
              ><svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg
              >{{ book ? (position === 1 ? '全书目录' : '上一章') : '上一篇' }}</span
            >
            <strong>{{ previous.meta.title }}</strong>
          </a>
          <a v-if="next" :href="pageLink(next.route)" class="reader-next">
            <span
              >{{ book ? (isBookIndex ? '从第一章读起' : '下一章') : '下一篇'
              }}<svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg
            ></span>
            <strong>{{ next.meta.title }}</strong>
          </a>
        </nav>
        <section v-if="related.length" class="reader-related">
          <h2>相关文章</h2>
          <a v-for="item in related" :key="item.route" :href="pageLink(item.route)">
            {{ item.meta.title
            }}<svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
          </a>
        </section>
      </div>
    </div>
    <ReadingPreferences ref="prefs" />
    <ImageViewer :article="body" />
    <ReaderOutline :article="body" v-model:collapsed="collapsed" />
  </div>
</template>
