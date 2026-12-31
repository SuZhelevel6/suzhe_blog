<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'
import SiteFrame from '../home/SiteFrame.vue'
import { categories, categoryId, isArticle, type BlogEntry } from '../home/articles'
import BlogStats from '../components/BlogStats.vue'
import RippleScene from './RippleScene.vue'

const email = '2212294193@qq.com'
const copied = ref('')
let clear: ReturnType<typeof setTimeout>

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(email)
    copied.value = '已复制邮箱'
  } catch {
    copied.value = '请长按或选中邮箱复制'
  }
  clearTimeout(clear)
  clear = setTimeout(() => {
    copied.value = ''
  }, 2200)
}
onUnmounted(() => clearTimeout(clear))

function collections(pages: BlogEntry[]) {
  const posts = pages.filter(isArticle)
  return categories.map(({ id, title, description }) => ({
    path: withBase('/' + id + '/'),
    title,
    description,
    count: posts.filter(({ route }) => categoryId(route) === id).length,
  }))
}

const interests = [
  [
    '游戏',
    'M8 6h8c3 0 4 4 5.3 10.4.5 2.7-1.7 3.9-3.4 2.2l-2.3-2.8H8.4l-2.3 2.8c-1.7 1.7-3.9.5-3.4-2.2C4 10 5 6 8 6ZM6.5 11h4M8.5 9v4M15.3 11.8h.1m1.8-2.1h.1',
  ],
  ['阅读', 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14'],
  ['电影', 'M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 0L2 6l18-4 1 4Zm4-5 3 3.4m3-4.6 3 3.4'],
  ['音乐', 'M9 17V5l12-2v12M9 9l12-2M9 17.5c0 4-7 5-7 1s7-5 7-1Zm12-2c0 4-7 5-7 1s7-5 7-1Z'],
  [
    '旅行',
    'm3 15 4 1 4-5-8-5 2-1.5 10 2.6 3.7-3.7C21 1.1 23 3 21 5l-4 4 2.5 10-1.7 1.7-5-8-5 4 .8 4-1.4 1.1L2 16.3Z',
  ],
  ['折腾新技术', 'm12 2 2.3 7.4L21 12l-6.7 2.5L12 22l-2.4-7.5L3 12l6.6-2.6ZM4 2v4M2 4h4m13 13v4m-2-2h4'],
]
</script>

<template>
  <SiteFrame about v-slot="{ pages }">
    <div class="about-body">
      <section class="introduction" aria-labelledby="about-title">
        <div class="greeting">
          <p class="eyebrow"><i aria-hidden="true"></i>Android Developer</p>
          <h1 id="about-title">你好，我是苏柘<span>。</span></h1>
          <blockquote class="motto">
            <span>当 AI 浪潮奔涌而来，唯有拥抱变革者，</span>
            <span>方能驾驭时代的风帆，驶向星辰大海。</span>
          </blockquote>
        </div>
        <RippleScene />
        <div class="bio">
          <p>
            <span>2001 年生，2023 年毕业。</span><span>我是一名 Android 开发工程师，</span><br />
            从系统底层到应用界面，都是我喜欢探索的地方。
          </p>
          <div class="contact-row" aria-label="联系方式">
            <a class="github" href="https://github.com/SuZhelevel6" target="_blank" rel="noopener">
              GitHub <svg aria-hidden="true" class="icon"><use href="#sz-up-right" /></svg>
            </a>
            <div class="email">
              <a :href="'mailto:' + email" title="发送邮件">{{ email }}</a>
              <button type="button" aria-label="复制邮箱地址" title="复制邮箱" @click="copyEmail">
                <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
                  <path v-if="copied === '已复制邮箱'" d="M4 13l5 5L20 6" />
                  <g v-else>
                    <rect x="8" y="8" width="13" height="13" rx="3" />
                    <path d="M4 16a3 3 0 0 1-1-2V6a3 3 0 0 1 3-3h8a3 3 0 0 1 2 1" />
                  </g>
                </svg>
              </button>
              <span role="status">{{ copied }}</span>
            </div>
          </div>
        </div>
      </section>

      <BlogStats />

      <section class="notes" aria-labelledby="notes-title">
        <div class="notes-intro">
          <p class="eyebrow" aria-hidden="true">About the blog</p>
          <h2 id="notes-title">
            我在写什么
            <img src="../assets/suzhe/avatars/04-book.webp" alt="" width="56" height="56" loading="lazy" />
          </h2>
          <p>
            这里有我读 Android
            源码时做的笔记，也有项目里调试驱动、解决问题的过程。希望你遇到类似问题时，能少绕一点路。
          </p>
          <ul aria-label="常用技术" class="stack">
            <li v-for="item in ['Android', 'Kotlin', 'Java', 'Flutter', 'Jetpack Compose']" :key="item">
              {{ item }}
            </li>
          </ul>
        </div>
        <div class="subjects">
          <a v-for="item in collections(pages)" :key="item.path" :href="item.path">
            <div>
              <h3>{{ item.title }}</h3>
              <p>{{ item.description }}</p>
            </div>
            <span>{{ item.count }} 篇</span>
            <svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
          </a>
        </div>
      </section>

      <section class="interests" aria-labelledby="interests-title">
        <h2 id="interests-title">
          工作之外
          <img src="../assets/suzhe/avatars/03-cheek.webp" alt="" width="56" height="56" loading="lazy" />
        </h2>
        <ul>
          <li v-for="[label, path] in interests" :key="label">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="path" /></svg>
            {{ label }}
          </li>
        </ul>
      </section>
    </div>
  </SiteFrame>
</template>

<style lang="scss" src="./about.scss"></style>
