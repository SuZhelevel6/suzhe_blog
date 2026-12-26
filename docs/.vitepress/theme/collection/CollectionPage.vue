<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { withBase } from 'vitepress'
import SiteFrame from '../home/SiteFrame.vue'
import { categories } from '../home/articles'
import SystemLayers from './SystemLayers.vue'
import TopicList from './TopicList.vue'

const IceCube = defineAsyncComponent(() => import('../components/IceCube.vue'))

const props = defineProps<{ collection: string }>()
const category = computed(() => categories.find((item) => item.id === props.collection)!)
const others = computed(() => categories.filter((item) => item.id !== props.collection))

// 栏目标识与其他栏目导航共用。
const glyphs: Record<string, string> = {
  'android-system':
    'M9 9h22v22H9zM15 15h10v10H15zM14 4v5m6-5v5m6-5v5M14 31v5m6-5v5m6-5v5M4 14h5m-5 6h5m-5 6h5m22-12h5m-5 6h5m-5 6h5',
  'android-app':
    'M15 3h10a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM17 32h6M18 7h4',
  'tech-notes': 'm12 11-9 9 9 9M28 11l9 9-9 9M24 6l-8 28',
  resources: 'M9 9a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v26L20 28 9 35Z',
  ai: 'M18 5C16 17 15 18 3 20c12 2 13 3 15 15 2-12 3-13 15-15C21 18 20 17 18 5ZM31 3v10m-5-5h10m-4 19v7m-3.5-3.5h7',
}
</script>

<template>
  <SiteFrame v-slot="{ pages }">
    <SystemLayers v-if="collection === 'android-system'" :pages="pages" />
    <div class="sz-collection" :class="{ 'with-layers': collection === 'android-system' }">
      <h2 v-if="collection === 'android-system'" class="all-system">全部系统文章</h2>
      <div v-else class="collection-lead">
        <div>
          <a :href="withBase('/#areas')" class="collection-back">
            <svg aria-hidden="true" class="icon"><use href="#sz-arrow" /></svg>技术领域
          </a>
          <h1>{{ category.title }}</h1>
          <p>{{ category.description }}</p>
          <slot name="intro" />
        </div>
        <IceCube v-if="collection === 'ai'" />
        <div v-else class="collection-mark" aria-hidden="true">
          <svg viewBox="0 0 40 40"><path :d="glyphs[collection]" /></svg>
        </div>
      </div>
      <slot />
      <TopicList :key="collection" :collection="collection" :pages="pages" />
      <div class="collection-others" role="navigation" aria-label="其他栏目" data-pagefind-ignore="all">
        <h2>其他栏目</h2>
        <a v-for="item in others" :key="item.id" :href="withBase('/' + item.id + '/')">
          <svg aria-hidden="true" class="icon" viewBox="0 0 40 40"><path :d="glyphs[item.id]" /></svg>
          {{ item.title }}
        </a>
      </div>
    </div>
  </SiteFrame>
</template>

<style lang="scss" src="./collection.scss"></style>
