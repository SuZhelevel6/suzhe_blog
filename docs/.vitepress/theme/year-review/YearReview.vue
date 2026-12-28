<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Glyph from './Glyph.vue'
import Orbit from './Orbit.vue'
import Chapters from './Chapters.vue'
import Usage from './Usage.vue'
import Evolution from './Evolution.vue'
import { fmt, indicators, sources, sum, total, words, type Term } from './data'
import { saveCard } from './card'

const sections = [
  ['opening', '序章', '序章'], ['usage', '用量与模型', '用量'],
  ['rhythm', '对话节奏', '节奏'], ['hours', '一天之中', '时段'],
  ['depth', '追问深度', '追问'], ['terms', '年度词云', '词云'],
  ['changes', '提问变化', '变化'], ['ending', '尾声', '尾声'],
]
const current = ref('opening')
const paused = ref(false)
const shape = ref(0)
const term = ref<Term>(words[0])
const info = ref<HTMLDialogElement>()
const root = ref<HTMLElement>()
let media: MediaQueryList
let targets: HTMLElement[] = []
function motion() { paused.value = media.matches }
function track() {
  const h = window.innerHeight
  current.value = targets.filter(el => el.getBoundingClientRect().top < h * 0.42).at(-1)?.id || 'opening'
  if (window.scrollY + h > document.documentElement.scrollHeight - 4) current.value = 'ending'
}
function jump(id: string) {
  const section = targets.find(el => el.id === id)
  section?.focus({ preventScroll: true })
  section?.scrollIntoView({ behavior: paused.value ? 'instant' : 'smooth' })
}
onMounted(() => {
  media = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion()
  media.addEventListener('change', motion)
  targets = sections.map(([id]) => root.value!.querySelector<HTMLElement>('#' + id)!)
  track()
  window.addEventListener('scroll', track, { passive: true })
  window.addEventListener('resize', track)
})
onUnmounted(() => {
  media.removeEventListener('change', motion)
  window.removeEventListener('scroll', track)
  window.removeEventListener('resize', track)
})

function sparkline(series: number[]) {
  const points = series.filter(n => n > 0)
  const peak = Math.max(...points)
  return points.map((n, i) => [2 + 90 * i / (points.length - 1), 34 - 30 * n / peak].join(',')).join(' ')
}
</script>

<template>
  <main ref="root" class="ai-year" :class="{ paused }" id="top">
    <header>
      <div class="bar bound">
        <button class="brand" @click="jump('opening')" aria-label="年度回响，回到序章">
          <svg viewBox="0 0 44 44" aria-hidden="true">
            <defs>
              <linearGradient id="orbit-mark" x1="0" y1="0" x2="1" y2="1">
                <stop stop-color="#83f6ff" /><stop offset=".53" stop-color="#9094ff" /><stop offset="1" stop-color="#ef9bfa" />
              </linearGradient>
            </defs>
            <ellipse v-for="i in 10" :key="i" cx="22" cy="22" rx="19" ry="12" :transform="'rotate(' + i * 18 + ' 22 22)'" stroke="url(#orbit-mark)" stroke-width="1.3" fill="none"/>
          </svg>
          年度回响
        </button>
        <nav aria-label="年报章节">
          <button v-for="[id, title, short] in sections" :aria-label="title" :key="id" :aria-current="current === id ? 'location' : undefined" @click="jump(id)"><span>{{ title }}</span><span>{{ short }}</span></button>
        </nav>
        <div class="tools">
          <button class="about" @click="info?.showModal()"><Glyph icon="info" />数据说明</button>
          <button class="circle" :aria-label="paused ? '开启动效' : '暂停动效'" :title="paused ? '开启动效' : '暂停动效'" @click="paused = !paused">
            <Glyph :icon="paused ? 'play' : 'pause'" />
          </button>
        </div>
      </div>
    </header>

    <section id="opening" class="bound cover" tabindex="-1">
      <div class="intro">
        <div class="eyebrow"><span></span>2026 <i>/</i> YEAR IN AI</div>
        <h1 data-pagefind-meta="title">我和 <span>AI</span> 的<br /><em>这一年</em></h1>
        <p>我在 Cursor 和 Codex 里发了 <b>{{ fmt(total) }}</b> 条消息。<br />回头看，我更好奇自己为什么会再问一句。</p>
        <button class="cta" @click="jump('usage')">开始回顾 <Glyph icon="down" /></button>
      </div>
      <Orbit v-model="shape" :paused="paused" />
      <div class="indicators">
        <div v-for="(item, i) in indicators" :key="item.name" class="metric">
          <span><Glyph :icon="item.icon" />{{ item.name }}</span>
          <div class="metric-value">{{ fmt(item.value) }}<small>{{ item.unit }}</small></div>
          <svg class="spark" viewBox="0 0 96 42" aria-hidden="true">
            <defs>
              <linearGradient :id="'trend-' + i" x1="0" x2="0" y1="0" y2="1">
                <stop stop-color="currentColor" stop-opacity=".26" /><stop offset="1" stop-color="currentColor" stop-opacity="0" />
              </linearGradient>
            </defs>
            <polygon :points="'2,42 ' + sparkline(item.series) + ' 92,42'" :fill="'url(#trend-' + i + ')'" />
            <polyline :points="sparkline(item.series)" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none" />
          </svg>
        </div>
      </div>
    </section>
    <Usage />
    <Chapters v-model="term" :paused="paused" />
    <Evolution />
    <section class="bound closing" id="ending" tabindex="-1">
      <div class="eyebrow">07 <i>/</i> AFTERWORD</div>
      <h2>下一次，我想这样问。</h2>
      <p>写这篇回顾的时候，我在想，如果只能留下一条消息，我会选哪一条？</p>
      <p>以前我大概会挑一条写得很完整的开场。现在我想留下一句追问。开场时，我常常连自己卡在哪里都说不清。等一个回答摆在面前，我就能指出哪一点说服了我，哪一步跳得太快，哪个假设还得再想想。</p>
      <p>明年，遇到一个听起来很顺的答案，我想多问一句。</p>
      <blockquote>如果这个判断错了，<br />我最先会从哪里看出来？</blockquote>
      <div class="closing-buttons">
        <button class="cta" @click="saveCard(shape, term)"><Glyph icon="save" />保存年度卡片</button>
        <button class="back" @click="jump('opening')">回到序章 <Glyph icon="up" /></button>
      </div>
      <small>卡片会带上你选的「{{ ['星环', '双生', '星云'][shape] }}」和「{{ term[0] }}」。</small>
    </section>

    <dialog ref="info" aria-labelledby="data-title" @click.self="info?.close()">
      <div class="modal-body">
        <button class="circle" aria-label="关闭数据说明" @click="info?.close()"><Glyph icon="close" /></button>
        <h2 id="data-title">数据说明</h2>
        <p>统计 2026 年 1 月 1 日至 12 月 28 日在本机能核验的 Cursor 和 Codex 历史记录，含本地归档。无法核验已删除、仅存云端或未保存的内容。空白月份表示缺少记录。</p>
        <div v-for="s in sources" :key="s.name" class="source-row">
          <strong>{{ s.name }}</strong><span>{{ s.conversations }} 段对话</span><span>{{ fmt(sum(s.messages)) }} 条发言</span>
        </div>
        <h3>怎样算一条发言？</h3>
        <p>按消息和会话标识去重，统计可识别的个人输入，含交互问答中的回复。排除 AI 回答、子代理、已识别的系统消息和自动执行指令。Cursor 以数据库为准，转写副本不重复计入。</p>
        <h3>怎样算活跃？</h3>
        <p>按本地日期计算，有可定位发言的日子算一天。196 条缺少时间的发言按同月的前后记录归月，不能确定日期的仅计入月份和全年。跨月对话在各活跃月分别计数，全年只算一次。首页折线展示 5 至 12 月的月度变化。</p>
        <p>时段分布只纳入 5,406 条有明确时间的发言，以本地小时汇总。没有从消息间隔推算使用时长。提问变化对比 5 至 8 月与 9 至 12 月，带问号指包含中文或英文问号的发言。</p>
        <h3>Token 统计了哪些用量？</h3>
        <p>Codex 以每段会话截止时的累计值为准，按增量复核，去掉不变的重复快照。合计包含 49 段主对话及其 185 个子代理线程。8 轮任务没有用量记录，未单独补估。缓存已包含在输入里，推理已包含在输出里。用量不能直接换算成费用。</p>
        <p>Cursor 取独立年度看板显示的约 10.5 亿，其中包含读写缓存。已确认范围为本年度，且不含 Codex。总量和分项各有舍入，两端的缓存分类也不同，因此合计保留一位小数，分项分别展示。</p>
        <h3>模型按什么排名？</h3>
        <p>每个视图里，一条个人发言最多计一次。配置取发言时可辨认的型号或系列。Cursor 执行视图从发言后的助手记录中关联工具调用，排除跨轮复用、匹配不完整、存在多种型号或标签不明的记录。剩余 3,340 条可用于比较。</p>
        <p>配置和执行视图可能覆盖同一条消息，不能相加。执行样本偏向使用工具的对话，排名不能代表所有请求次数或 Token 份额。</p>
        <h3>词云里有什么？</h3>
        <p>只展示预先选取的通用词。按字面包含统计，一条消息里同一词最多算一次，不同词可以同时命中。「开场」是每段对话中本年最早的个人发言，其余为后续。文中的回顾为重新撰写，页面和卡片均不含对话原文。</p>
      </div>
    </dialog>
  </main>
</template>

<style lang="scss" src="./review.scss"></style>
