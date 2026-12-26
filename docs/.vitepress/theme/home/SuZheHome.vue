<script setup lang="ts">
import { withBase } from 'vitepress'
import SiteFrame from './SiteFrame.vue'
import LightSignature from './LightSignature.vue'
import ReadingPicks from './ReadingPicks.vue'
import ArticleList from './ArticleList.vue'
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
        </div>
        <LightSignature />
      </div>
    </section>

    <ReadingPicks
      :pages="pages"
      :entries="[picks.anr, picks.boot, picks.aether]"
      title="精选文章"
      label="Selected writing"
    />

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
