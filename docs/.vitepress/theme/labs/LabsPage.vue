<script setup lang="ts">
import { withBase } from 'vitepress'
import SiteFrame from '../home/SiteFrame.vue'
import LabGallery from './LabGallery.vue'
</script>
<template>
  <SiteFrame>
    <div class="sz-collection lab-index">
      <div class="collection-lead">
        <div>
          <a class="collection-back" :href="withBase('/#areas')">
            <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>技术领域
          </a>
          <h1>互动实验室<span class="period">。</span></h1>
          <p>改一个条件，看结果怎么变。实验都在浏览器里运行。</p>
        </div>
        <svg class="scope" viewBox="0 0 360 174" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="signal" x2="1" y2="0">
              <stop stop-color="currentColor" stop-opacity="0" />
              <stop offset=".28" stop-color="currentColor" />
              <stop offset=".75" stop-color="currentColor" />
              <stop offset="1" stop-color="currentColor" stop-opacity="0" />
            </linearGradient>
            <path
              id="wave"
              d="M0 91H51L62 72 77 111 89 91H124L140 44 163 148 187 16 209 122 225 91H261L274 65 290 111 301 91H360"
            />
          </defs>
          <g stroke="url(#signal)" stroke-width="1.25" stroke-linejoin="round">
            <use
              v-for="n of 9"
              :key="n"
              href="#wave"
              :opacity="1 - n / 10"
              :transform="'translate(' + n * 3 + ' ' + n * 2 + ')'"
            />
            <use href="#wave" stroke-width="3" />
          </g>
          <circle cx="187" cy="16" r="5" fill="currentColor" />
          <circle class="pulse" cx="187" cy="16" r="11" stroke="currentColor" />
        </svg>
      </div>
      <LabGallery full />
      <a class="lab-more" :href="withBase('/ai/aether-guide.html')"
        >体验 Aether 三维导览 <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg
      ></a>
    </div>
  </SiteFrame>
</template>
<style lang="scss" src="../collection/collection.scss"></style>
<style scoped lang="scss">
.lab-index .collection-lead {
  margin-bottom: clamp(26px, 4vw, 58px);
  .scope {
    width: 32%;
    max-width: 380px;
    color: var(--blue);
  }
  .pulse {
    transform-origin: 187px 16px;
    animation: pulse 2.5s ease-in-out infinite;
  }
  p {
    font: 400 clamp(15px, 1.25vw, 19px) / 1.7 var(--body-font);
  }
  @media (max-width: 740px) {
    display: block;
    position: relative;
    .scope {
      position: absolute;
      top: 2px;
      right: 0;
      width: 28%;
    }
    h1 {
      font-size: clamp(29px, 7.5vw, 42px);
    }
  }
}
.lab-more {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--blue);
  padding-block: 12px;
}
@keyframes pulse {
  50% {
    transform: scale(1.4);
    opacity: 0.2;
  }
}
</style>
