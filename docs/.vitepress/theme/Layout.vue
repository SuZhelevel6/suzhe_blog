<script setup lang="ts">
import { useData } from 'vitepress'
import ArticleReader from './reader/ArticleReader.vue'
import ArticleLoading from './reader/ArticleLoading.vue'
import NotFound from './NotFound.vue'

const { page, frontmatter } = useData()
</script>

<template>
  <NotFound v-if="page.isNotFound" />
  <Content v-else-if="frontmatter.layout === false" />
  <ArticleReader v-else :key="page.relativePath" />
  <ArticleLoading />
</template>
