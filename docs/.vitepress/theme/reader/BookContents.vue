<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { pageLink, type BlogEntry } from '../home/articles'
import { data as reading } from './reading.data'
import { savedPlaces } from './useReadingPosition'

const props = defineProps<{ book: BlogEntry; chapters: BlogEntry[]; current: string }>()
const isIndex = computed(() => props.book.route === props.current)
const places = ref<ReturnType<typeof savedPlaces>>([])
const latest = computed(() => {
  for (const [path, place] of places.value) {
    const i = props.chapters.findIndex((c) => c.route === path)
    if (i >= 0) return props.chapters[i + Number(place.percent === 100)]
  }
})
function progress(route: string) {
  return places.value.find(([key]) => key === route)?.[1].percent
}
function minutes(route: string) {
  return reading[route.slice(1) + '.md']?.minutes
}

const index = computed(() => props.chapters.findIndex((item) => item.route === props.current))
let controller: AbortController | undefined
async function followBookmark() {
  if (!isIndex.value || !location.hash) return
  try {
    const hash = location.hash
    const key = decodeURIComponent(hash.slice(1))
    if (document.getElementById(key)) return
    controller?.abort()
    controller = new AbortController()
    const url = pageLink(props.book.route).replace(/\.html$/, '.chapters.json')
    const request = controller
    const map = await (await fetch(url, { signal: request.signal })).json()
    if (location.hash !== hash || request.signal.aborted) return
    const target = props.chapters.find((c) => c.route === map[key])
    if (target) location.replace(pageLink(target.route) + hash)
  } catch {
    /* No generated index on the dev server, or an invalid fragment. */
  }
}
onMounted(() => {
  places.value = savedPlaces()
  void followBookmark()
  window.addEventListener('hashchange', followBookmark)
})
onBeforeUnmount(() => {
  controller?.abort()
  window.removeEventListener('hashchange', followBookmark)
})
</script>

<template>
  <nav v-if="isIndex" class="book-list" aria-label="分章阅读" data-pagefind-ignore="all">
    <div class="book-intro">
      <h2 id="chapters" class="book-heading" tabindex="-1">
        分章阅读 <small>共 {{ chapters.length }} 章</small>
      </h2>
      <a v-if="latest" :href="pageLink(latest.route)">继续读第 {{ latest.meta.chapter }} 章 →</a>
    </div>
    <a class="book-row" v-for="item in chapters" :key="item.route" :href="pageLink(item.route)">
      <span>{{ String(item.meta.chapter).padStart(2, '0') }}</span>
      <div>
        <strong>{{ item.meta.title }}</strong>
        <p>{{ item.meta.description }}</p>
      </div>
      <small v-if="progress(item.route) === 100" class="finished">已读完</small>
      <small v-else-if="progress(item.route)">已读 {{ progress(item.route) }}%</small>
      <small v-else>{{ minutes(item.route) }} 分钟</small>
    </a>
  </nav>
  <nav v-else class="book-toolbar" aria-label="章节导航" data-pagefind-ignore="all">
    <a
      :href="
        pageLink(book.route) + (book.meta.knowledgeMap ? '#chapter-' + (index + 1) : '#chapters')
      "
      >全书目录 · {{ index + 1 }}/{{ chapters.length }}</a
    >
    <a
      v-if="book.meta.knowledgeMap"
      :href="pageLink(book.route) + '?chapter=' + (index + 1) + '#map'"
      >本章知识图谱</a
    >
    <a v-if="chapters[index - 1]" :href="pageLink(chapters[index - 1].route)">上一章</a>
    <a v-if="chapters[index + 1]" :href="pageLink(chapters[index + 1].route)">下一章 →</a>
  </nav>
</template>

<style scoped lang="scss">
.book-intro,
.book-toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  color: var(--blue);
  font-size: 14px;
  a {
    min-height: 44px;
    display: flex;
    align-items: center;
  }
}
.book-list {
  margin: 0 0 36px;
  scroll-margin-top: 105px;
  border-bottom: 1px solid var(--rule);
  h2 {
    scroll-margin-top: 112px;
    font-size: 22px;
    font-weight: 650;
    margin-right: auto;
    color: var(--ink);
  }
  small {
    font-size: 13px;
    color: var(--dim);
    font-weight: 400;
    white-space: nowrap;
  }
  .book-intro {
    margin-bottom: 18px;
  }
  .book-row {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 18px;
    align-items: baseline;
    padding: 18px 0;
    border-top: 1px solid var(--rule);
    > span,
    .finished {
      color: var(--blue);
      font-size: 14px;
    }
    strong {
      font-weight: 600;
      font-size: 17px;
      line-height: 1.55;
    }
    p {
      margin: 5px 0 0;
      font: 400 15px/1.75 var(--body-font);
      color: var(--dim);
    }
  }
  @media (max-width: 600px) {
    .book-row {
      gap: 6px 11px;
      grid-template-columns: auto 1fr;
    }
    .book-row small {
      grid-column: 2;
      font-size: 12px;
    }
    .book-row strong {
      font-size: 16px;
    }
    .book-row p {
      font-size: 14px;
    }
  }
}
.book-toolbar {
  margin: -18px 0 18px;
  font-size: 13px;
  a:first-child {
    margin-right: auto;
  }
}
.book-list a:hover,
.book-toolbar a:hover {
  color: var(--blue);
  text-decoration: underline;
  text-underline-offset: 4px;
}
</style>
