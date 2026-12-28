<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { withBase } from 'vitepress'
import { pageLink } from '../home/articles'
import { anrCases } from '../collection/readingOrder'
import { savedPlaces } from '../reader/useReadingPosition'
import { data as reading } from '../reader/reading.data'
import { data as glossary } from './glossary.data'
import { chapters, sectionCount, volumes, type Chapter } from './course'
import BookIllustration from './BookIllustration.vue'
import ChapterGraph from './ChapterGraph.vue'
import ConceptFlow from './ConceptFlow.vue'
import SectionList from './SectionList.vue'

const current = shallowRef(chapters[0])
const view = ref<'map' | 'chapters' | 'terms'>('map')
const search = ref('')
const places = shallowRef(new Map<string, number>())
const reader = computed(() => {
  for (const [path, percent] of places.value) {
    const index = chapters.findIndex((c) => c.route === path)
    if (index >= 0) return chapters[index + Number(percent === 100)]
  }
})
function readingLabel(c: Chapter) {
  const percent = places.value.get(c.route)
  if (percent) return percent === 100 ? '已读完' : '已读 ' + percent + '%'
  const metrics = reading[c.route.slice(1) + '.md']
  return metrics ? metrics.minutes + ' 分钟' : c.sections.length + ' 节'
}
const expanded = ref(new Set([1]))
const atlas = ref<HTMLElement>()
const terms = computed(() => search.value.trim().toLowerCase().split(/\s+/).filter(Boolean))
const matches = computed(() =>
  glossary.filter((entry) => {
    const haystack = [entry.name, entry.english, entry.definition].join(' ').toLowerCase()
    return terms.value.every((word) => haystack.includes(word))
  }),
)
const results = computed(() =>
  volumes
    .map((v) => ({
      ...v,
      chapters: v.chapters.filter((c) => {
        const index = [
          v.name,
          c.title,
          c.label,
          c.goal,
          c.experiment,
          ...c.concepts,
          ...glossary.filter((term) => term.chapter === c.id).map((term) => term.english),
          ...c.sections.map((text, i) => c.id + '.' + (i + 1) + ' ' + text),
        ]
          .join(' ')
          .toLowerCase()
        return terms.value.every((word) => index.includes(word))
      }),
    }))
    .filter((v) => v.chapters.length),
)
const total = computed(() => results.value.reduce((n, v) => n + v.chapters.length, 0))
const open = (id: number) => terms.value.length > 0 || expanded.value.has(id)
const allOpen = computed(() => chapters.every((c) => open(c.id)))
function toggle(id: number) {
  if (expanded.value.has(id)) expanded.value.delete(id)
  else expanded.value.add(id)
}
function sync() {
  const url = new URL(location.href)
  if (current.value.id > 1) url.searchParams.set('chapter', String(current.value.id))
  else url.searchParams.delete('chapter')
  url.hash = view.value
  history.replaceState(history.state, '', url)
}
function select(item: Chapter) {
  const wasDirectory = view.value !== 'map'
  current.value = item
  search.value = ''
  view.value = 'map'
  sync()
  if (wasDirectory)
    nextTick(() => {
      atlas.value?.scrollIntoView({ block: 'start' })
      atlas.value
        ?.querySelector<HTMLButtonElement>('[data-mode=map]')
        ?.focus({ preventScroll: true })
    })
}
function showTerms() {
  view.value = 'terms'
  sync()
}
function searchIndex() {
  if (view.value === 'map') showContents()
}
function showContents() {
  view.value = 'chapters'
  expanded.value.add(current.value.id)
  sync()
}
function restore() {
  const url = new URL(location.href)
  const target = /^#chapter-(\d+)$/.exec(url.hash)
  const number = Number(target?.[1] || url.searchParams.get('chapter'))
  current.value = chapters.find((c) => c.id === number) || chapters[0]
  view.value =
    url.hash === '#terms' ? 'terms' : url.hash === '#chapters' || target ? 'chapters' : 'map'
  expanded.value.add(current.value.id)
  if (target)
    nextTick(() => document.getElementById('chapter-' + number)?.scrollIntoView({ block: 'start' }))
}
onMounted(() => {
  restore()
  window.addEventListener('hashchange', restore)
  places.value = new Map(savedPlaces().map(([path, place]) => [path, place.percent]))
})
onBeforeUnmount(() => window.removeEventListener('hashchange', restore))
</script>

<template>
  <div class="native-course" data-pagefind-body>
    <header class="mast">
      <div class="mast-copy">
        <a class="back" :href="withBase('/ai/')"
          ><svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>AI 专栏</a
        >
        <h1 data-pagefind-meta="title">AI Native 实战</h1>
        <p>从模型原理到应用设计，系统学习知识检索、智能体、人机协作与工程评测。</p>
        <div class="start">
          <a class="cta" :href="pageLink(reader?.route || chapters[0].route)">
            {{ reader ? '继续阅读第 ' + reader.id + ' 章' : '从第 1 章读起' }}
            <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
          </a>
          <span>{{ volumes.length }} 编　{{ chapters.length }} 章　{{ sectionCount }} 节</span>
          <a
            class="examples-download vp-raw"
            :href="withBase('/ai-native/ai-native-examples.zip')"
            download="ai-native-examples.zip"
          >
            <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
            </svg>
            下载全书代码
          </a>
        </div>
      </div>
      <BookIllustration />
    </header>

    <section class="atlas" ref="atlas" aria-label="全书导航">
      <div id="chapters"></div>
      <div id="terms"></div>
      <div class="atlas-nav" id="map" data-pagefind-ignore="all">
        <div role="group" aria-label="浏览方式">
          <button
            data-mode="map"
            type="button"
            :aria-pressed="view === 'map'"
            @click="select(current)"
          >
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 14 5-7m3 0 4 7M8 17h8" />
              <circle cx="12" cy="5" r="2.8" />
              <circle cx="5" cy="17" r="2.8" />
              <circle cx="19" cy="17" r="2.8" /></svg
            >知识图谱
          </button>
          <button type="button" :aria-pressed="view === 'chapters'" @click="showContents">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 6h13M8 12h13M8 18h13M3 6h2M3 12h2M3 18h2" /></svg
            >章节目录
          </button>
          <button type="button" :aria-pressed="view === 'terms'" @click="showTerms">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9h4m-4 4h4m6-4h4m-4 4h4"
              /></svg
            >术语索引
          </button>
        </div>
        <label>
          <svg class="icon" aria-hidden="true"><use href="#sz-find" /></svg>
          <input
            type="search"
            v-model="search"
            aria-label="搜索全书知识点"
            :placeholder="view === 'terms' ? '中文、英文或缩写' : '查找章节、知识点'"
            @input="searchIndex"
          />
        </label>
      </div>

      <div v-show="view === 'map'" class="atlas-view" data-pagefind-ignore="all">
        <ChapterGraph :chapter="current" @select="select" />
        <section class="focus" aria-live="polite">
          <div class="chapter-no">
            <span>第 {{ current.id }} 章</span>
            <span :class="{ ready: places.has(current.route) }">{{ readingLabel(current) }}</span>
          </div>
          <h2>{{ current.title }}</h2>
          <p class="goal">{{ current.goal }}</p>
          <ConceptFlow :nodes="current.concepts" />
          <SectionList :chapter="current" />
          <a class="read" :href="pageLink(current.route)"
            >阅读本章 <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg
          ></a>
        </section>
      </div>

      <div v-show="view === 'chapters'" class="directory">
        <div class="result-bar">
          <span role="status" v-if="terms.length">匹配 {{ total }} 章</span>
          <template v-else>
            <span
              >{{ chapters.length }} 章 · {{ sectionCount }} 节 · {{ chapters.length }} 个实验</span
            >
            <button
              type="button"
              @click="expanded = new Set(allOpen ? [] : chapters.map((c) => c.id))"
            >
              {{ allOpen ? '收起全部' : '展开全部' }}
            </button>
          </template>
        </div>
        <div v-if="!total">
          未找到相关章节。<button type="button" class="reset" @click="search = ''">清除搜索</button>
        </div>
        <section v-for="part in results" :key="part.number" class="volume">
          <h2>
            <small>第 {{ part.number }} 编</small>{{ part.name }}
          </h2>
          <div>
            <section v-for="c in part.chapters" :key="c.id" :id="'chapter-' + c.id" class="chapter">
              <h3>
                <button
                  type="button"
                  :aria-expanded="open(c.id)"
                  :aria-controls="'outline-' + c.id"
                  :disabled="!!terms.length"
                  @click="toggle(c.id)"
                >
                  <span>{{ String(c.id).padStart(2, '0') }}</span>
                  {{ c.title }}
                  <small :class="{ ready: places.has(c.route) }">{{ readingLabel(c) }}</small>
                  <svg v-if="!terms.length" class="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </h3>
              <div :id="'outline-' + c.id" v-show="open(c.id)" class="outline">
                <p class="goal">{{ c.goal }}</p>
                <SectionList :chapter="c" />
                <div class="actions">
                  <a class="read" :href="pageLink(c.route)">阅读本章 →</a>
                  <button type="button" @click="select(c)">查看第 {{ c.id }} 章图谱</button>
                </div>
              </div>
            </section>
          </div>
        </section>
      </div>
      <section
        v-if="view === 'terms'"
        class="lexicon"
        aria-label="中英文术语索引"
        data-pagefind-ignore="all"
      >
        <div class="legend">
          <span role="status"
            >{{ terms.length ? '匹配' : '共' }} {{ matches.length }} 个术语 · 按章节排序</span
          >
          <button type="button" class="reset" v-if="search" @click="search = ''">清除搜索</button>
        </div>
        <a
          v-for="term in matches"
          :key="term.chapter + term.name"
          :href="pageLink(chapters[term.chapter - 1].route) + '#' + term.anchor"
        >
          <div>
            <b>{{ term.name }}</b
            ><small>{{ term.english }}</small>
          </div>
          <span>{{ term.definition }}</span>
          <small>第 {{ term.chapter }} 章 ↗</small>
        </a>
        <p v-if="!matches.length">暂无匹配的术语。也可以切换到章节目录查找相近的主题。</p>
      </section>
    </section>
    <div class="case-link">
      <a :href="withBase('/labs/?topic=AI+Native')"
        >全书互动实验 <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg
      ></a>
      <a :href="withBase('/ai/?topic=' + encodeURIComponent(anrCases.title) + '#collection-list')"
        >{{ anrCases.title }} <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg
      ></a>
    </div>
  </div>
</template>
<style src="./course.scss" lang="scss"></style>
