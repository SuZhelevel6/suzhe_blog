<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { data as stats } from '../../../stats.data'
import HomeSearch from './HomeSearch.vue'
import { articles, categories, categoryId, isArticle } from './articles'

defineProps<{ about?: boolean; reader?: boolean }>()
const { isDark, theme, page } = useData()
const home = computed(() => page.value.relativePath === 'index.md')
const section = computed(() => categoryId(page.value.relativePath || ''))
const menu = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const expanded = ref(false)
function outside(event: Event) {
  if (expanded.value && !menu.value?.contains(event.target as Node)) expanded.value = false
}
function dismiss() {
  expanded.value = false
  trigger.value?.focus()
}

const search = ref<InstanceType<typeof HomeSearch>>()
const compact = ref(false)
const pages = computed(() => articles(theme.value.blog.pagesData))
const wordCount =
  stats.totalWords >= 10000 ? (stats.totalWords / 10000).toFixed(1) + ' 万' : stats.totalWords
const month = ref('')
const monthly = computed(
  () =>
    pages.value.filter((post) => isArticle(post) && post.meta.date?.startsWith(month.value)).length,
)

function toggleTheme() {
  const change = () => {
    isDark.value = !isDark.value
    return nextTick()
  }
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change()
    return
  }
  document.startViewTransition(change)
}

function syncHeader() {
  compact.value = window.scrollY > 40
}

onMounted(() => {
  syncHeader()
  const now = new Date()
  month.value = now.getFullYear() + '/' + String(now.getMonth() + 1).padStart(2, '0')
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  window.addEventListener('scroll', syncHeader, { passive: true })
  window.addEventListener('resize', syncHeader)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
  window.removeEventListener('scroll', syncHeader)
  window.removeEventListener('resize', syncHeader)
})
</script>

<template>
  <div
    class="suzhe-site"
    :class="{ compact, 'suzhe-home': home, 'suzhe-about': about, 'suzhe-reader': reader }"
  >
    <svg
      data-pagefind-ignore="all"
      aria-hidden="true"
      class="symbols"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <symbol id="sz-up-right" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5h14v14" /></symbol>
        <symbol id="sz-arrow" viewBox="0 0 24 24"><path d="M3 12h18M13 4l8 8-8 8" /></symbol>
        <symbol id="sz-find" viewBox="0 0 24 24">
          <circle cx="10.5" cy="10.5" r="7.6" />
          <path d="m16 16 5 5" />
        </symbol>
        <symbol id="sz-moon" viewBox="0 0 24 24">
          <path d="M20.7 14.7A9 9 0 0 1 9.3 3.3a9 9 0 1 0 11.4 11.4Z" />
        </symbol>
        <symbol id="sz-sun" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 1v2.5M1 12h2.5M12 23v-2.5M23 12h-2.5M4.22 4.22 6 6m12 12 1.78 1.78M4.22 19.78 6 18M18 6l1.78-1.78"
          />
        </symbol>
      </defs>
    </svg>
    <a data-pagefind-ignore="all" class="skip vp-raw" :href="home ? '#writing' : '#top'">{{
      home ? '跳到文章列表' : '跳到正文'
    }}</a>
    <header data-pagefind-ignore="all" class="site-header">
      <div class="bar">
        <a
          class="brand"
          :class="{ 'vp-raw': home }"
          :href="home ? '#top' : withBase('/')"
          aria-label="苏柘，返回首页"
          ><img :src="withBase('/logo.svg')" width="30" height="30" alt="" /><span
            >SuZhe<span class="brand-suffix"> Blog</span></span
          ></a
        >
        <nav aria-label="主导航">
          <a
            class="home-link"
            :class="{ 'vp-raw': home }"
            :href="home ? '#top' : withBase('/')"
            :aria-current="home ? 'page' : undefined"
            >首页</a
          >
          <div ref="menu" class="nav-sections" @keydown.esc.stop="dismiss">
            <button
              class="sections-trigger"
              ref="trigger"
              :aria-expanded="expanded"
              aria-controls="sections-panel"
              :aria-current="
                categories.some((item) => item.id === section) ? 'location' : undefined
              "
              @click="expanded = !expanded"
            >
              <span>专栏</span>
              <svg viewBox="0 0 16 16" aria-hidden="true" class="icon">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
            <Transition name="sections">
              <div id="sections-panel" v-show="expanded" @click="expanded = false">
                <a
                  class="menu-labs"
                  :href="withBase('/labs/')"
                  :aria-current="section === 'labs' ? 'page' : undefined"
                  >互动实验室
                  <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
                </a>
                <a
                  v-for="item in categories"
                  :key="item.id"
                  :href="withBase('/' + item.id + '/')"
                  :aria-current="section === item.id ? 'location' : undefined"
                >
                  {{ item.title }}
                  <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
                </a>
                <a :class="{ 'vp-raw': home }" :href="home ? '#areas' : withBase('/#areas')"
                  >全部领域 <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg
                ></a>
              </div>
            </Transition>
          </div>
          <a class="nav-projects" :class="{ 'vp-raw': home }" :href="home ? '#projects' : withBase('/#projects')">项目</a>
          <a :class="{ 'vp-raw': home }" :href="home ? '#writing' : withBase('/#writing')">文章</a>
          <a
            class="nav-labs"
            :href="withBase('/labs/')"
            :aria-current="section === 'labs' ? 'page' : undefined"
            >实验室</a
          >
          <a :href="withBase('/AboutMe.html')" :aria-current="about ? 'page' : undefined">关于</a>
        </nav>
        <div class="tools">
          <div v-if="reader" id="reader-tools"></div>
          <button
            @click="search?.open()"
            aria-label="搜索文章"
            aria-haspopup="dialog"
            title="搜索文章"
          >
            <svg class="icon"><use href="#sz-find" /></svg>
          </button>
          <button
            id="light"
            @click="toggleTheme"
            :aria-pressed="isDark"
            aria-label="切换深浅主题"
            title="切换深浅主题"
          >
            <svg class="icon moon"><use href="#sz-moon" /></svg
            ><svg class="icon sun"><use href="#sz-sun" /></svg>
          </button>
        </div>
      </div>
    </header>
    <main id="top" :data-pagefind-ignore="home ? 'all' : undefined">
      <slot :pages="pages" />
    </main>
    <footer data-pagefind-ignore="all">
      <div class="overview">
        <a class="brand" :href="withBase('/AboutMe.html')">
          <img :src="withBase('/logo.svg')" width="30" height="30" alt="" />苏柘
        </a>
        <span v-if="about">{{ theme.blog.footer.message }}</span>
        <span v-else
          >{{ stats.totalArticles }} 篇文章 · {{ wordCount }}字<span v-if="month">
            · 本月更新 {{ monthly }} 篇</span
          ></span
        >
      </div>
      <div class="links">
        <a class="vp-raw" :href="withBase('/feed.xml')" title="订阅博客的 RSS 更新">RSS 订阅</a>
        <a href="https://github.com/SuZhelevel6" rel="noopener" target="_blank">GitHub</a>
        <a
          v-for="friend in theme.blog.friend"
          :key="friend.url"
          :href="friend.url"
          rel="noopener"
          target="_blank"
          >{{ friend.nickname }}</a
        >
        <a class="vp-raw" href="#top"
          >回到顶部<svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg
        ></a>
      </div>
      <small v-if="about || page.relativePath === 'ai/index.md'" class="scene-credit">
        动效改编自
        <a
          v-if="about"
          href="https://community.spline.design/file/e41b79f5-7a6d-4123-814b-7d2e60ce7c44"
          >AiData Model Interaction · @BigLoong</a
        >
        <a v-else href="https://community.spline.design/file/02cb429e-740b-43c8-a4e6-97ee6de7f9f8"
          >Interactive AI website · @sanketnkhairnar21</a
        >
        · <a href="https://spline.design/">Made with Spline</a> ·
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </small>
    </footer>
    <HomeSearch data-pagefind-ignore="all" ref="search" :pages="pages" />
  </div>
</template>

<style lang="scss" src="./home.scss"></style>
<style lang="scss" src="./site.scss"></style>
