<script setup>
import { onMounted, onBeforeUnmount, ref, h } from 'vue'
import { withBase } from 'vitepress'
import SiteFrame from '../home/SiteFrame.vue'
import { pageLink } from '../home/articles'
import Walkthrough from './Walkthrough.vue'
import Mechanics from './Mechanics.vue'
import FieldGuide from './FieldGuide.vue'
import Outlook from './Outlook.vue'
import { mountGuide } from './main.js'
import guideStyles from './guide.scss?inline'

// A functional component emits the same stylesheet during SSR and SPA navigation.
const ProjectStyle = () => h('style', { innerHTML: guideStyles })
const guide = ref()
let dispose
onMounted(() => {
  dispose = mountGuide(guide.value)
})
onBeforeUnmount(() => dispose?.())
</script>

<template>
  <SiteFrame>
    <article class="ae-project" ref="guide">
      <ProjectStyle />
      <svg style="display: none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <symbol id="a-arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7" /></symbol>
          <symbol id="a-external" viewBox="0 0 24 24"><path d="m5 19 14-14M6 5h13v13" /></symbol>
          <symbol id="a-lock" viewBox="0 0 24 24">
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3" />
          </symbol>
          <symbol id="a-play" viewBox="0 0 24 24">
            <path d="m6 4 13 8-13 8Z" fill="currentColor" stroke="none" />
          </symbol>
          <symbol id="a-again" viewBox="0 0 24 24"><path d="M3 10a9 9 0 1 1 1 7M3 4v6h6" /></symbol>
          <symbol id="a-files" viewBox="0 0 24 24">
            <path d="M14 3H5v18h14V8zm0 0v5h5M9 12h6m-6 4h4" />
          </symbol>
          <symbol id="a-eye" viewBox="0 0 24 24">
            <path d="M2 12Q12-3 22 12 12 27 2 12Z" />
            <circle cx="12" cy="12" r="3" />
          </symbol>
          <symbol id="a-x" viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19" /></symbol>
          <symbol id="a-copy" viewBox="0 0 24 24">
            <rect x="8" y="8" width="12" height="13" rx="2" />
            <path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11h2" />
          </symbol>
        </defs>
      </svg>
      <section class="cover" id="opening">
        <div class="wrap lead">
          <div class="cover-text">
            <div class="by">
              <a :href="withBase('/ai/')">AI 专栏</a><span>/</span><b>Aether 项目手记</b>
            </div>
            <h1 data-pagefind-meta="title">
              <span class="sr-only">Aether，</span>换个 AI，<br /><em>接着上次的工作。</em>
            </h1>
            <p>
              <b>Aether</b>
              是我写的本地任务交接工具。它记住上次做到了哪一步、谁检查过结果，还有哪些决定要等我确认。换个窗口，工作也接得上。
            </p>
            <div class="actions">
              <button class="btn primary" type="button" id="movie-open">
                <svg class="ico"><use href="#a-play" /></svg>看 60 秒动画
              </button>
              <a class="btn subtle" href="#tour"
                >走一遍交接 <svg class="ico"><use href="#a-arrow" /></svg
              ></a>
            </div>
            <div class="repo-line">
              <a href="https://github.com/SuZhelevel6/aether" target="_blank" rel="noreferrer"
                ><svg class="ico"><use href="#a-lock" /></svg> GitHub · SuZhelevel6/aether
                <svg class="ico ext"><use href="#a-external" /></svg></a
              ><span>私有仓库</span>
            </div>
          </div>
          <figure class="cover-fig">
            <div class="stage">
              <div class="model cover-model">
                <img class="poster" src="./images/model.webp" fetchpriority="high" alt="" />
                <canvas
                  aria-label="Aether 三层架构。编辑器、工作台和终端位于上层。流程与检查在中层。任务记录与笔记保存在下层。"
                  role="img"
                ></canvas>
                <button type="button" class="tag t0" data-level="0"><i>01</i>使用入口</button>
                <button type="button" class="tag t1" data-level="1"><i>02</i>流程与检查</button>
                <button type="button" class="tag t2" data-level="2"><i>03</i>本地记录</button>
              </div>
            </div>
            <figcaption>
              <div id="layer-hint" aria-live="polite">点选各层看说明，左右拖动可以旋转。</div>
              <button class="model-reset" type="button" aria-label="恢复架构视角">
                <svg class="ico"><use href="#a-again" /></svg>复位
              </button>
            </figcaption>
          </figure>
        </div>
        <div class="wrap cover-foot">
          <a href="#intro"><span>↓</span> 从头读起</a
          ><a href="#architecture-tour" class="cutlink"
            >拆开看架构 <svg class="ico"><use href="#a-arrow" /></svg></a
          ><a class="article-link" :href="pageLink('/ai/aether')"
            >读 ANR 实战 <svg class="ico"><use href="#a-arrow" /></svg
          ></a>
        </div>
      </section>
      <div class="mast" data-pagefind-ignore="all">
        <div class="wrap navline">
          <a class="guide-label" :href="withBase('/ai/')">AI 专栏</a>
          <nav aria-label="章节导航" id="chapters">
            <a href="#intro">缘起</a><a href="#demo">交接演示</a><a href="#layers">架构拆解</a
            ><a href="#workflow">流程引擎</a><a href="#memory">长期记忆</a><a href="#use">使用指南</a
            ><a href="#ideas">灵感</a><a href="#plan">规划</a><a href="#finish">小测</a>
          </nav>
          <div class="navtools">
            <button type="button" class="motion ctrl" aria-label="暂停动画">
              <span>暂停动画</span>
            </button>
            <button type="button" class="toc ctrl" aria-controls="chapters" aria-expanded="false">
              目录 <span>☰</span>
            </button>
          </div>
        </div>
        <i id="reading"></i>
      </div>
      <Walkthrough />
      <Mechanics />
      <FieldGuide />
      <Outlook />
      <dialog id="film" aria-label="一分钟动画，跟一项任务走过 Aether">
        <div class="film-viewport">
          <canvas id="movie-canvas" role="img" aria-label="带中文字幕的交接动画"></canvas
          ><button id="movie-close" aria-label="关闭动画">
            <svg class="ico"><use href="#a-x" /></svg>
          </button>
        </div>
        <div id="movie-caption" aria-live="polite"></div>
        <div class="film-controls">
          <button id="movie-toggle">暂停</button>
          <input
            id="movie-time"
            type="range"
            min="0"
            max="60"
            value="0"
            step=".1"
            aria-label="播放进度，秒"
          />
          <span id="time-text">00:00 / 01:00</span>
          <button id="movie-exit">去操作 →</button>
        </div>
      </dialog>
      <dialog id="lightbox" aria-labelledby="lb-title">
        <div class="lb-head">
          <b id="lb-title"></b><button type="button" class="lb-zoom">看原图</button
          ><button type="button" class="lb-dismiss" aria-label="关闭大图">
            <svg class="ico"><use href="#a-x" /></svg>
          </button>
        </div>
        <div class="lb-surface"><img alt="" /></div>
        <div id="lb-desc"></div>
      </dialog>
      <div class="toast" role="status" aria-live="polite"></div>
    </article>
  </SiteFrame>
</template>
