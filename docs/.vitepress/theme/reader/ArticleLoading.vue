<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRouter, withBase } from 'vitepress'
import { data as reading } from './reading.data'

const router = useRouter()
const visible = ref(false)
const panel = ref<HTMLDialogElement>()
let pending = ''
let timer: number

function clear() {
  window.clearTimeout(timer)
  pending = ''
  panel.value?.close()
  visible.value = false
}

// Mount after hydration. Direct visits already have readable server-rendered HTML.
onMounted(() => {
  const articles = new Set(
    Object.keys(reading).map((file) => encodeURI(withBase('/' + file.replace(/\.md$/, '.html')))),
  )
  router.onBeforePageLoad = (to) => {
    if (to === pending) return
    clear()
    const path = new URL(to, location.href).pathname
    if (path === router.route.path || !articles.has(path)) return
    pending = to
    timer = window.setTimeout(async () => {
      visible.value = true
      await nextTick()
      panel.value?.showModal()
    }, 320)
  }
  // A superseded request can settle after the next navigation has begun.
  router.onAfterRouteChange = (to) => {
    if (to === pending) clear()
  }
})

onUnmounted(() => {
  clear()
  router.onBeforePageLoad = router.onAfterRouteChange = undefined
})
</script>

<template>
  <dialog
    v-if="visible"
    ref="panel"
    class="article-loading"
    aria-labelledby="loading-label"
    @cancel.prevent="clear"
    @click="clear"
  >
    <img src="../assets/suzhe/loading.webp" alt="" width="143" height="143" />
    <span id="loading-label" role="status">正在整理笔记…</span>
  </dialog>
</template>

<style scoped>
.article-loading[open] {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 15px;
  margin: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  padding: 0;
  border: 0;
  background: radial-gradient(ellipse at 75% 42%, #aec9ff, #f7faff 66%);
  color: #172b50;
  font: 700 clamp(18px, 4vw, 24px) / 1.5 var(--sz-font);
}
html.dark .article-loading[open] {
  background: radial-gradient(ellipse at 75% 42%, #203b68, #0c1520 66%);
  color: #e9f2ff;
}
.article-loading img {
  width: min(30vw, 38svh, 143px);
  height: auto;
}
</style>
