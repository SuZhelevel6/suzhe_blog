<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { conversations, depth, pct, sum, words, type Term } from '../year-review/data'
import DayRhythm from '../year-review/DayRhythm.vue'
import DepthField from '../year-review/DepthField.vue'
import Evolution from '../year-review/Evolution.vue'
import Glyph from '../year-review/Glyph.vue'
import Universe from './Universe.vue'
import Volume from './Volume.vue'
import ModelOrbits from './ModelOrbits.vue'
import Language from './Language.vue'
import Radar from './Radar.vue'
import River from './River.vue'
import Keepsakes from './Keepsakes.vue'
import Planet from './Planet.vue'
import Methods from './Methods.vue'

defineProps<{ previous?: string }>()
const chapters = [
  ['origin', '序章', '万物始于一次提问'],
  ['volume', '用量', '这一年，我说了多少话'],
  ['models', '模型', '陪我思考的 AI'],
  ['hours', '时段', '一天之中'],
  ['follow', '追问', '我很少只说一句'],
  ['voice', '画像', '藏在语言里的自己'],
  ['growth', '变化', '我开始改变提问的方式'],
  ['notes', '拾遗', '一些有趣的小事'],
  ['ending', '尾声', '留给明年的问题'],
]
const current = ref(0)
const stage = ref(2)
const paused = ref(false)
const modal = ref<'index' | 'data'>('index')
const dialog = ref<HTMLDialogElement>()
const universe = ref<InstanceType<typeof Universe>>()
const root = ref<HTMLElement>()
const live = ref(false)
const levels = [2, 5, 10, 20]
const level = ref(0)
const selected = ref<Term>(words[0])
const included = computed(() => sum(depth.slice(level.value + 1)))
const number = (i: number) => String(i).padStart(2, '0')
const hiddenSky = ref(false)
let media: MediaQueryList
let sectionEls: HTMLElement[] = []
let markers: HTMLElement[] = []
let scrollFrame = 0
let resizeObserver: ResizeObserver | undefined
function track() {
  scrollFrame = 0
  const h = window.innerHeight
  const y = window.scrollY
  const distance = document.documentElement.scrollHeight - h
  const index = sectionEls.findLastIndex(el => el.getBoundingClientRect().top < h * .42)
  current.value = y >= distance - 3 ? 8 : Math.max(0, index)
  const focus = h * .51
  const centers = markers.map(el => {
    const box = el.getBoundingClientRect()
    return box.top + box.height / 2
  })
  const i = Math.max(0, centers.findLastIndex(center => center <= focus))
  let mix = 0
  if (i < centers.length - 1) {
    const t = (focus - centers[i]) / (centers[i + 1] - centers[i])
    const p = Math.min(1, Math.max(0, (t - .17) / .66))
    mix = p * p * (3 - 2 * p)
  }
  stage.value = i + 2 + mix
  hiddenSky.value = stage.value > 12.8 && stage.value < 13.8
  root.value!.style.setProperty('--progress', String(y / Math.max(1, distance)))
  root.value!.style.setProperty('--fade', String(Math.min(1, Math.max(0, (12.88 - stage.value) / .44))))
}
function scroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(track) }
function jump(i: number) {
  dialog.value?.close()
  const el = sectionEls[i]
  el.focus({ preventScroll: true })
  el.scrollIntoView({ behavior: paused.value ? 'instant' : 'smooth' })
}
function show(page: 'index' | 'data') {
  modal.value = page
  dialog.value?.showModal()
  if (dialog.value) dialog.value.scrollTop = 0
}
function motion() { paused.value = media.matches }
onMounted(() => {
  live.value = location.protocol !== 'file:'
  media = matchMedia('(prefers-reduced-motion: reduce)')
  motion()
  media.addEventListener('change', motion)
  sectionEls = chapters.map(([id]) => root.value!.querySelector<HTMLElement>('#' + id)!)
  markers = Array.from(root.value!.querySelectorAll<HTMLElement>('[data-scene]'))
  resizeObserver = new ResizeObserver(scroll)
  resizeObserver.observe(root.value!)
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('resize', scroll)
  track()
})
onUnmounted(() => {
  cancelAnimationFrame(scrollFrame)
  media.removeEventListener('change', motion)
  resizeObserver?.disconnect()
  window.removeEventListener('scroll', scroll)
  window.removeEventListener('resize', scroll)
})
</script>

<template>
  <main id="top" ref="root" class="year-art" :class="{ paused, beyond: stage > 2.1 }">
    <Universe ref="universe" :stage="stage" :paused="paused || hiddenSky" />
    <header class="mast">
      <button class="wordmark" aria-label="年度回响，回到序章" @click="jump(0)">
        <svg viewBox="0 0 46 46" aria-hidden="true" fill="none">
          <defs><linearGradient id="mark" x2="1" y2="1"><stop stop-color="#9ff4ff"/><stop offset=".6" stop-color="#ada7ff"/><stop offset="1" stop-color="#ffbba1"/></linearGradient></defs>
          <g transform="rotate(-32 23 23)" stroke="url(#mark)" stroke-width="1.25">
            <ellipse v-for="n in 6" :key="n" cx="23" cy="23" rx="21" :ry="3 + 2.8*n"/>
          </g>
          <circle cx="37" cy="10" r="2.5" fill="#fff"/>
        </svg>年度回响 <span>2026</span>
      </button>
      <div class="mast-controls">
        <button class="about" @click="show('data')"><Glyph icon="info" />数据说明</button>
        <button class="circle" :aria-label="paused ? '开启动效' : '暂停动效'" :title="paused ? '开启动效' : '暂停动效'" @click="paused = !paused">
          <Glyph :icon="paused ? 'play' : 'pause'" />
        </button>
        <button class="menu" @click="show('index')"><svg viewBox="0 0 20 20" stroke="currentColor" aria-hidden="true"><path d="M1 6h18M1 13h13"/></svg>目录</button>
      </div>
    </header>
    <nav class="rail" aria-label="章节">
      <button v-for="([id, label], i) in chapters" :key="id" :aria-label="label" :aria-current="current === i ? 'location' : undefined" @click="jump(i)">
        <span>{{ label }}</span><i></i>
      </button>
    </nav>

    <section id="origin" class="hero" data-scene tabindex="-1">
      <div class="headline">
        <div class="edition">2026 <i></i> A YEAR WITH AI</div>
        <h1 data-pagefind-meta="title">我和 <em>AI</em> 的这一年</h1>
        <p>关于 <b>5,602</b> 次表达，以及那些没有停下来的思考。</p>
      </div>
      <div class="cover-edge">
        <span>CURSOR <b>×</b> CODEX</span>
        <button class="start" @click="jump(1)"><Glyph icon="down" />开启回顾</button>
        <div class="forms" role="group" aria-label="粒子形态">
          <button v-for="(name, i) in ['星环', '双生', '星云']" :key="name" :aria-pressed="(universe?.shape ?? 0) === i" @click="universe?.select(i)">{{ name }}</button>
          <button class="repeat" :aria-pressed="universe?.automatic ?? true" aria-label="自动切换形态" :title="universe?.automatic ? '固定当前形态' : '自动切换形态'" @click="universe?.toggle()">
            <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" aria-hidden="true"><path d="m15 3 3 3-3 3M18 6H8a5 5 0 0 0-5 5m6 10-3-3 3-3m-3 3h10a5 5 0 0 0 5-5"/></svg>
          </button>
        </div>
      </div>
    </section>

    <Volume />
    <section class="bound chapter" id="models" data-scene tabindex="-1">
      <div class="eyebrow">02 <i>/</i> CONSTELLATIONS</div>
      <h2>陪我思考的 AI</h2>
      <p>只看发言时的设置，Cursor 里最常出现的是 Grok 4.6。再去看可以核实的工具调用，<br class="wide-only" />第一名却是 Grok 4.5。很多时候，我把选谁来回答这件事交给了自动模式。</p>
      <ModelOrbits :paused="paused" />
    </section>
    <DayRhythm data-scene="" />

    <section id="follow" class="interlude" data-scene tabindex="-1">
      <p>如果聊完第一句就离开，<br />这一年，我会错过多少答案？</p>
      <button class="next-question" @click="root?.querySelector('.depth-scene')?.scrollIntoView({ behavior: paused ? 'instant' : 'smooth', block: 'center' })">点亮 533 段对话 <Glyph icon="down" /></button>
    </section>
    <section class="bound chapter depth-scene" data-scene>
      <div class="depth-copy">
        <div class="eyebrow">04 <i>/</i> DEPTH</div>
        <h2>我很少只说一句。</h2>
        <p>533 段对话里，有 436 段，我又开了口。<br />有时是补上忘了说的条件，有时是读完第一版才意识到，自己真正想问的其实是另一个问题。</p>
        <div class="switches thresholds" role="group" aria-label="选择最低发言数">
          <button v-for="(n, i) in levels" :key="n" :aria-pressed="level === i" @click="level = i">{{ n }} 条以上</button>
        </div>
        <small>点亮了 {{ included }} 颗光点，占 {{ conversations }} 段对话的 {{ pct(included, conversations) }}。计数含首条发言。</small>
      </div>
      <DepthField :count="included" :minimum="levels[level]" :paused="paused" />
    </section>

    <section id="voice" class="bound chapter" data-scene tabindex="-1">
      <div class="eyebrow">05 <i>/</i> VOICE</div>
      <h2>藏在语言里的自己</h2>
      <p>533 条开场里，提到「帮我」的有 23 条，提到「分析」的却有 218 条。<br class="wide-only" />我常常先请 AI 帮我理清问题，读过答案，再补上那些没说清楚的边界。</p>
      <Language v-model="selected" :paused="paused" />
    </section>
    <section class="bound chapter persona" data-scene>
      <div class="eyebrow">05 <i>/</i> PORTRAIT</div>
      <h2>我的年度画像，<em>理性探索者。</em></h2>
      <p>我在意一个答案能不能经得起推敲，也越来越愿意拿它来做点东西。<br class="wide-only" />从五月到八月，每百段对话里约有 23 段提及创作或设计。到了后四个月，这个数变成了 43。</p>
      <Radar :paused="paused" />
      <small>称号是我给自己的年度注脚。六个维度只描述可观察的表达习惯，同一段对话可以命中多个维度。</small>
    </section>

    <section id="growth" class="bound chapter" data-scene tabindex="-1">
      <div class="eyebrow">06 <i>/</i> THEN &amp; NOW</div>
      <h2>我开始改变提问的方式。</h2>
      <p>回看这八个月，我找不到一条从「提问」到「协作」的直线。八月，询问分析的表达占了近四成。<br class="wide-only" />十二月，318 条发言里有 57 条提到了先后顺序、分步或暂缓执行。我开始把节奏也说给 AI 听。</p>
      <River :paused="paused" />
      <details class="extra"><summary>再看六种表达的变化</summary><Evolution /></details>
    </section>
    <section id="notes" class="bound chapter" data-scene tabindex="-1">
      <div class="eyebrow">07 <i>/</i> SMALL THINGS</div>
      <h2>一些有趣的小事</h2>
      <p>把总数放在一边，翻一翻那些容易被忽略的片刻。</p>
      <Keepsakes :paused="paused" />
    </section>

    <section id="ending" class="end-text bound chapter" data-scene tabindex="-1">
      <div class="eyebrow">08 <i>/</i> AFTERWORD</div>
      <h2>留给明年的问题</h2>
      <p>这一年，我向 AI 发出了 5,602 条消息。</p>
      <p>有些问题，我问了一遍就离开了。<br />有些问题，我们聊了很久。<br />它见过我的好奇、犹豫、固执，也见过我推翻刚做出的决定。</p>
      <p>得到一个答案越来越容易。真正费心的，依然是判断这个答案值不值得相信，想清楚自己究竟想要什么。</p>
      <p>AI 能替我完成的事情越来越多。<br />我希望自己始终保留一种能力。</p>
      <blockquote>知道为什么要做这件事。</blockquote>
    </section>
    <section id="planet" class="planet-stage bound" data-scene>
      <div class="eyebrow">2026 <i>/</i> MY PLANET</div>
      <h2>把这一年，<em>收藏成一颗星球。</em></h2>
      <Planet :paused="paused" />
    </section>
    <footer class="farewell" data-scene>
      <p>2026 · 谢谢这一年的好奇心。</p>
      <em>See you in 2027.</em>
      <button class="circle" aria-label="回到序章" @click="jump(0)"><Glyph icon="up" /></button>
    </footer>

    <dialog ref="dialog" :aria-label="modal === 'data' ? '数据说明' : '目录'" @click.self="dialog?.close()">
      <div class="dialog-inner">
        <button class="circle close" aria-label="关闭" @click="dialog?.close()"><Glyph icon="close" /></button>
        <Methods v-if="modal === 'data'" />
        <template v-else>
          <h2>目录</h2>
          <button v-for="([id, label, name], i) in chapters" :key="id" class="index-entry" :aria-current="current === i ? 'location' : undefined" @click="jump(i)">
            <span>{{ number(i) }}</span>{{ name }}<Glyph icon="right" />
          </button>
          <a v-if="previous || live" :href="previous || './year-in-ai-2026-v2.html'">对照阅读第二版 ↗</a>
        </template>
      </div>
    </dialog>
  </main>
</template>

<style lang="scss" src="./art.scss"></style>
