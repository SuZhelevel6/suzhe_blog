<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { onMounted, onUnmounted, ref, watch } from 'vue'
import ArticleList from './ArticleList.vue'
import SiteFrame from './SiteFrame.vue'
import chip from './chip.svg'
import IceCube from '../components/IceCube.vue'

const { isDark } = useData()
const frame = ref<InstanceType<typeof SiteFrame>>()
const ready = ref(false)
let scene: ReturnType<typeof import('./scene/index.js').mountScene> | undefined

watch(isDark, (dark) => scene?.setDark(dark))
onMounted(async () => {
  // Keep the rendering engine off document routes and out of server rendering.
  try {
    const { mountScene } = await import('./scene/index.js')
    if (!frame.value?.host) return
    scene = mountScene(frame.value.host, isDark.value)
    ready.value = true
  } catch (error) {
    console.warn('无法加载玻璃字，保留静态签名', error)
  }
})

onUnmounted(() => scene?.dispose())
</script>

<template>
  <SiteFrame ref="frame">
    <template #backdrop><canvas id="glass"></canvas></template>
    <template #default="{ pages }">
      <section class="hero" aria-label="SuZhe，苏柘的知识库">
        <div class="registration" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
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
            <p class="intro">从 Bootloader 到应用层，<span>探索 Android 系统的启动与运行。</span></p>
          </div>
          <img :src="chip" width="960" height="600" alt="分层悬浮的玻璃芯片" decoding="async" />
          <a class="guide" :href="withBase('/android-system/embedded-guide/')"
            >嵌入式 Android 开发指南<svg class="icon"><use href="#sz-up-right" /></svg
          ></a>
        </article>
        <div class="categories">
          <!-- Let the cube cancel a drag before the link follows a regular click. -->
          <a class="ai-entry vp-raw" :href="withBase('/ai/')" draggable="false">
            <div>
              <h3>
                AI 专栏 <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
              </h3>
              <p>智能体与 AI 编程实践</p>
            </div>
            <IceCube />
          </a>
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
    </template>
  </SiteFrame>
</template>
