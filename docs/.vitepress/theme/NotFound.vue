<script setup lang="ts">
import { withBase } from 'vitepress'
import SiteFrame from './home/SiteFrame.vue'
</script>
<template>
  <SiteFrame>
    <section class="missing-page">
      <p aria-hidden="true">404</p>
      <h1>找不到这个页面</h1>
      <div>可以用顶部搜索查找文章，或回到首页浏览全部栏目。</div>
      <a class="guide" :href="withBase('/')"
        >回到首页 <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg
      ></a>
    </section>
  </SiteFrame>
</template>
<style scoped>
.missing-page {
  max-width: 760px;
  min-height: 72svh;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 20px;
  padding: 130px var(--side) 50px;
  margin: auto;
  flex-direction: column;
}
.missing-page p {
  font: 650 clamp(76px, 14vw, 135px) / 1 var(--vp-font-family-mono);
  letter-spacing: -0.09em;
  color: var(--blue);
}
.missing-page h1 {
  font-size: clamp(32px, 5vw, 52px);
}
.missing-page div {
  color: var(--dim);
  line-height: 1.8;
  margin-bottom: 10px;
}
</style>
