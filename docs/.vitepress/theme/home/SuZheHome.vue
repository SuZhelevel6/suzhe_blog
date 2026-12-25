<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { data as stats } from '../../../stats.data'
import ArticleList from './ArticleList.vue'
import HomeSearch from './HomeSearch.vue'
import { articles, isArticle } from './articles'
import chip from './chip.svg'

const { isDark, theme } = useData()
const host = ref<HTMLElement>()
const search = ref<InstanceType<typeof HomeSearch>>()
const compact = ref(false)
const ready = ref(false)
const pages = computed(() => articles(theme.value.blog.pagesData))
const wordCount =
  stats.totalWords >= 10000 ? (stats.totalWords / 10000).toFixed(1) + ' 万' : stats.totalWords
const month = ref('')
const monthly = computed(
  () => pages.value.filter((post) => isArticle(post) && post.meta.date?.startsWith(month.value)).length,
)

let scene: ReturnType<typeof import('./scene/index.js').mountScene> | undefined

function syncHeader() {
  compact.value = window.scrollY > (window.innerHeight - 105) * 0.14
}

watch(isDark, (dark) => scene?.setDark(dark))

onMounted(async () => {
  syncHeader()
  const now = new Date()
  month.value = now.getFullYear() + '/' + String(now.getMonth() + 1).padStart(2, '0')
  window.addEventListener('scroll', syncHeader, { passive: true })
  window.addEventListener('resize', syncHeader)
  // Keep the rendering engine off document routes and out of server rendering.
  try {
    const { mountScene } = await import('./scene/index.js')
    if (!host.value) return
    scene = mountScene(host.value, isDark.value)
    ready.value = true
  } catch (error) {
    console.warn('无法加载玻璃字，保留静态签名', error)
  }
})

onUnmounted(() => {
  window.removeEventListener('scroll', syncHeader)
  window.removeEventListener('resize', syncHeader)
  scene?.dispose()
})
</script>

<template>
  <div ref="host" class="suzhe-home" :class="{ compact }" data-pagefind-ignore="all">
    <svg aria-hidden="true" class="symbols" xmlns="http://www.w3.org/2000/svg">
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
    <div class="field" aria-hidden="true">
      <canvas id="glass"></canvas>
      <div class="registration"><i></i><i></i><i></i><i></i></div>
    </div>
    <a class="skip vp-raw" href="#writing">跳到文章列表</a>
    <header>
      <div class="bar">
        <a class="brand vp-raw" href="#top" aria-label="苏柘，返回首页"
          ><img :src="withBase('/logo.svg')" width="30" height="30" alt="" /><span>SuZhe Blog</span></a
        >
        <nav aria-label="主导航">
          <a class="vp-raw" href="#areas">技术领域</a><a class="vp-raw" href="#writing">文章</a
          ><a :href="withBase('/AboutMe.html')">关于</a>
        </nav>
        <div class="tools">
          <button @click="search?.open()" aria-label="搜索文章" aria-haspopup="dialog" title="搜索文章">
            <svg class="icon"><use href="#sz-find" /></svg>
          </button>
          <button
            id="light"
            @click="isDark = !isDark"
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
    <main id="top">
      <section class="hero" aria-label="SuZhe，苏柘的知识库">
        <div class="signature" aria-hidden="true"><span v-if="!ready">SuZhe</span></div>
        <div class="statement">
          <h1>去发光，<br />而不是被照亮<span>。</span></h1>
          <p>TO SHINE, NOT BE ILLUMINATED.</p>
        </div>
        <div class="byline">
          <strong><i></i>Android Developer</strong><span>Framework &nbsp;/&nbsp; Embedded Systems</span>
        </div>
        <a class="down vp-raw" href="#areas" aria-label="向下探索技术领域"
          ><svg class="icon"><use href="#sz-arrow" /></svg
        ></a>
      </section>
      <div class="refraction" aria-hidden="true">
        <div></div>
        <i></i>
      </div>
      <section id="areas" aria-label="技术领域">
        <article class="primary">
          <div class="lead">
            <p class="kicker">ANDROID SYSTEM</p>
            <h2><a :href="withBase('/android-system/')">Android 系统开发</a></h2>
            <p class="intro">从 Bootloader 到应用层，探索 Android 系统的启动与运行。</p>
          </div>
          <img :src="chip" width="960" height="600" alt="分层悬浮的玻璃芯片" decoding="async" />
          <a class="guide" :href="withBase('/android-system/embedded-guide/')"
            >嵌入式 Android 开发指南<svg class="icon"><use href="#sz-up-right" /></svg
          ></a>
        </article>
        <div class="categories">
          <a :href="withBase('/android-app/')">
            <svg class="cat-icon" viewBox="0 0 40 40">
              <rect x="10" y="3" width="20" height="34" rx="5" />
              <path d="M17 32h6M18 7h4" />
            </svg>
            <div>
              <h3>Android 应用开发</h3>
              <p>Jetpack、组件与架构</p>
            </div>
            <svg class="icon"><use href="#sz-up-right" /></svg>
          </a>
          <a :href="withBase('/tech-notes/')">
            <svg class="cat-icon" viewBox="0 0 40 40">
              <path d="m12 11-9 9 9 9M28 11l9 9-9 9M24 6l-8 28" />
            </svg>
            <div>
              <h3>技术杂谈</h3>
              <p>Kotlin、Flutter 与项目实践</p>
            </div>
            <svg class="icon"><use href="#sz-up-right" /></svg>
          </a>
          <a :href="withBase('/resources/')">
            <svg class="cat-icon" viewBox="0 0 40 40">
              <path d="M9 9a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v26L20 28 9 35Z" />
            </svg>
            <div>
              <h3>资源收藏</h3>
              <p>开发工具与常用手册</p>
            </div>
            <svg class="icon"><use href="#sz-up-right" /></svg>
          </a>
        </div>
      </section>
      <ArticleList :pages="pages" />
    </main>
    <footer>
      <div class="overview">
        <a class="brand" :href="withBase('/AboutMe.html')">
          <img :src="withBase('/logo.svg')" width="30" height="30" alt="" />苏柘
        </a>
        <span
          >{{ stats.totalArticles }} 篇文章 · {{ wordCount }}字<span v-if="month">
            · 本月更新 {{ monthly }} 篇</span
          ></span
        >
      </div>
      <div class="links">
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
    </footer>
    <HomeSearch ref="search" :pages="pages" />
  </div>
</template>

<style lang="scss" src="./home.scss"></style>
