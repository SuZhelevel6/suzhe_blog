---
layout: false
sidebar: false
title: AI 专栏
description: 通过《AI Native 实战》的知识图谱和章节学习 AI 原生应用开发，跟着《差一点点》学习 AI 视频创作。含互动实验与 Aether 项目手记。
tags:
 - AI
---

<script setup>
import CollectionPage from '../.vitepress/theme/collection/CollectionPage.vue'
import LabGallery from '../.vitepress/theme/labs/LabGallery.vue'
import { pageLink } from '../.vitepress/theme/home/articles'
import { aiNative } from '../.vitepress/theme/collection/readingOrder'
</script>

<CollectionPage collection="ai">
  <template #intro>
    <div class="ai-entries">
    <a class="start-native" :href="pageLink(aiNative.items[0][0])">
      AI Native 实战 · 全书图谱
      <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
    </a>
    <a class="start-native" :href="pageLink('/ai/vibe-motion')">
      看《差一点点》
      <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
    </a>
    <a class="start-native" :href="pageLink('/ai/aether-guide')">
      体验 Aether 交接
      <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
    </a>
    </div>
  </template>
  <LabGallery />
</CollectionPage>
