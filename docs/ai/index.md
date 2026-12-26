---
layout: false
sidebar: false
title: AI 专栏
description: 从一条 ANR 日志出发，构建 AI 原生诊断助手。六篇实战文章、互动实验与 Aether 项目手记。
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
    <a class="start-native" :href="pageLink(aiNative.items[0][0])">
      从第一篇读起
      <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
    </a>
    <a class="start-native aether-entry" :href="pageLink('/ai/aether-guide')">
      体验 Aether 交接
      <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
    </a>
  </template>
  <LabGallery />
</CollectionPage>
