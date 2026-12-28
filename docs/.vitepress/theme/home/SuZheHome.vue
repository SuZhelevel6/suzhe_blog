<script setup lang="ts">
import { withBase } from 'vitepress'
import SiteFrame from './SiteFrame.vue'
import LightSignature from './LightSignature.vue'
import ReadingPicks from './ReadingPicks.vue'
import ArticleList from './ArticleList.vue'
import RecentPosts from './RecentPosts.vue'
import ProjectShowcase from './ProjectShowcase.vue'
import { categories } from './articles'
import { picks } from './picks'
</script>

<template>
  <SiteFrame v-slot="{ pages }">
    <section class="hero" aria-label="苏柘的 Android 开发笔记">
      <div class="hero-inner">
        <div class="statement">
          <p class="eyebrow">苏柘 <span>/</span> Android Developer</p>
          <h1>去发光，<br />而不是被照亮<span class="period">。</span></h1>
          <p class="intro">从系统启动到一次点击，拆解 Android。</p>
          <a href="#projects" class="vp-raw project-jump">
            看我的项目
            <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
          </a>
        </div>
        <LightSignature />
      </div>
    </section>

    <ProjectShowcase />

    <ReadingPicks
      :pages="pages"
      :entries="[picks.anr, picks.boot, picks.flow]"
      title="精选文章"
      label="Selected writing"
    />

    <RecentPosts :pages="pages" />

    <section id="areas" aria-labelledby="areas-title">
      <div class="area-intro">
        <h2 id="areas-title">技术领域</h2>
        <a class="system-link" :href="withBase('/android-system/')">
          <svg class="system-map" aria-hidden="true" viewBox="0 0 230 148">
            <path
              v-for="i in 3"
              :key="i"
              :transform="'translate(0 ' + (3 - i) * 25 + ')'"
              d="M11 48 115 3 219 48 115 93Z M11 48v5l104 45 104-45v-5M115 93v5"
            />
            <path d="M74 48 115 30 156 48 115 66Z M115 30v-12M115 66v12M74 48H49M156 48h25" />
          </svg>
          <span
            >Android 系统<svg class="icon"><use href="#sz-arrow" /></svg
          ></span>
          <small>探索应用、框架与内核</small>
        </a>
        <a class="guide" :href="withBase('/android-system/embedded-guide/')">
          嵌入式 Android 开发指南<svg class="icon"><use href="#sz-up-right" /></svg>
        </a>
      </div>
      <div class="categories">
        <a class="labs-link" :href="withBase('/labs/')">
          <svg class="flask icon" aria-hidden="true" viewBox="0 0 24 24">
            <path
              d="M8 3h8m-6 0v6L4 19a1.5 1.5 0 0 0 1.3 2.2h13.4A1.5 1.5 0 0 0 20 19L14 9V3M7 14c5 3 6-2 10 0"
            />
          </svg>
          <div>
            <h3>互动实验室</h3>
            <p>动手试一试 Android、AI 和码流解析</p>
          </div>
          <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
        </a>
        <a
          v-for="(entry, i) in categories.slice(1)"
          :key="entry.id"
          :href="withBase('/' + entry.id + '/')"
        >
          <span class="meta">0{{ i + 1 }}</span>
          <div>
            <h3>{{ entry.title }}</h3>
            <p>{{ entry.description }}</p>
          </div>
          <svg class="icon"><use href="#sz-arrow" /></svg>
        </a>
      </div>
    </section>
    <ArticleList :pages="pages" />
  </SiteFrame>
</template>

<style scoped>
.suzhe-home .statement a.project-jump {
  pointer-events: auto;
  display: inline-flex;
  gap: 9px;
  align-items: center;
  min-height: 44px;
  margin-top: clamp(6px, 1vw, 16px);
  font-size: clamp(13px, 1.05vw, 15px);
  font-weight: 600;
  color: var(--blue);
}
.project-jump .icon { transform: rotate(90deg); }
@media (prefers-reduced-motion: no-preference) {
  .project-jump .icon { transition: translate 180ms; }
  .project-jump:hover .icon { translate: 0 3px; }
}
</style>
