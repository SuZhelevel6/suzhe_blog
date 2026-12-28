<script setup lang="ts">
import { computed, ref } from 'vue'
import { conversations, days, fmt, messages, pct, sources, sum, threads, total } from '../year-review/data'

const mode = ref(0)
const platform = ref(0)
const scope = ref(0)
const cache = ref(true)
const month = ref(7)
const buttons = ref<HTMLButtonElement[]>([])
const monthly = computed(() => platform.value ? sources[platform.value - 1] : { messages, threads })
const peak = computed(() => Math.max(...monthly.value.messages))
const count = computed(() => monthly.value.messages[month.value])
const chats = computed(() => monthly.value.threads[month.value])
function source(i: number) {
  platform.value = i
  month.value = monthly.value.messages.indexOf(peak.value)
}
function move(i: number) {
  month.value = Math.max(0, Math.min(i, 11))
  buttons.value[month.value]?.focus({ preventScroll: true })
}
function scrub(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  if (e.type === 'pointerdown' && e.button === 0) el.setPointerCapture(e.pointerId)
  if (!el.hasPointerCapture(e.pointerId)) return
  const { left, width } = el.getBoundingClientRect()
  month.value = Math.max(0, Math.min(11, Math.floor((e.clientX - left) * 12 / width)))
}

// Cursor rounds its dashboard total and components separately. Use the
// published total for the combined estimate, never their reconstructed sum.
const cursorTotal = 1050e6
const usage = [
  { input: 4272536411, cached: 4169100458, output: 6383296 },
  { input: 1298475539, cached: 1282648617, output: 2464022 },
]
const codexTotal = sum(usage.map(row => row.input + row.output))
const combined = cursorTotal + codexTotal
const hundredMillions = (v: number) => (v / 1e8).toFixed(1)
const colors = ['#a58aff', '#79e9fa', '#ffb2e4', '#ffcb90']
const tokenData = computed(() => {
  const rows = scope.value ? [usage[scope.value - 1]] : usage
  const cached = sum(rows.map(row => row.cached))
  const input = sum(rows.map(row => row.input)) - cached
  const output = sum(rows.map(row => row.output))
  return { cached, input, output, total: input + output + (cache.value ? cached : 0) }
})
type Part = { name: string, n: number, amount: string, hidden?: boolean }
const parts = computed<Part[]>(() => {
  if (!platform.value) return [
    { name: 'Codex', n: codexTotal, amount: '约 ' + hundredMillions(codexTotal) + ' 亿' },
    { name: 'Cursor', n: cursorTotal, amount: '约 ' + hundredMillions(cursorTotal) + ' 亿' },
  ]
  if (platform.value === 1) return [
    { name: '读缓存', n: 1e9, amount: '10.0 亿' },
    { name: '输入', n: 32495000, amount: '3,249.5 万' },
    { name: '写缓存', n: 9569000, amount: '956.9 万' },
    { name: '输出', n: 4290000, amount: '429.0 万' },
  ]
  const { cached, input, output } = tokenData.value
  return [
    { name: '缓存输入', n: cached, amount: fmt(cached), hidden: !cache.value },
    { name: '未缓存输入', n: input, amount: fmt(input) },
    { name: '输出', n: output, amount: fmt(output) },
  ]
})
const partTotal = computed(() => sum(parts.value.map(p => p.hidden ? 0 : p.n)))
const amount = computed(() => [
  hundredMillions(combined), hundredMillions(cursorTotal), (tokenData.value.total / 1e8).toFixed(2),
][platform.value])
const note = computed(() => [
  'Cursor 取年度看板显示的约数，Codex 取截至统计日可核验的主对话和子代理累计值。两端分别计量，合计仅供参考。',
  'Cursor 看板对总量和分项分别取整。色条按各分项的比例绘制，总量采用看板显示值。',
  '缓存输入已包含在原始输入中，图中单独列出。切换缓存只影响当前 Codex 视图，全年合计始终包含缓存。',
][platform.value])
</script>

<template>
  <section class="bound chapter" id="volume" data-scene tabindex="-1">
    <div class="eyebrow">01 <i>/</i> BY THE NUMBERS</div>
    <h2>这一年，我说了多少话？</h2>
    <div class="figures">
      <div class="primary"><strong>{{ fmt(total) }}</strong><span>条发言</span></div>
      <div><strong>{{ conversations }}</strong><span>段对话</span></div>
      <div><strong>{{ sum(days) }}</strong><span>天有发言</span></div>
      <div><strong>{{ (total / conversations).toFixed(1) }}</strong><span>平均每段（条）</span></div>
      <div><strong>{{ hundredMillions(combined) }}</strong><span>亿 Token · 约数</span></div>
    </div>
    <p>八月，我的话最多。比起七月，对话少了 42 段，发言却多了 289 条。<br class="wide-only" />平均每段从 7.5 条聊到 15.5 条，翻了一倍多。</p>
    <div class="explorer">
      <div class="controls">
        <div class="views" role="group" aria-label="切换年度用量图表">
          <button v-for="(name, i) in ['逐月发言', 'Token 用量']" :key="name" type="button"
            :aria-pressed="mode === i" @click="mode = i">{{ name }}</button>
        </div>
        <div class="switches" role="group" aria-label="选择用量来源">
          <button v-for="(name, i) in ['全部', 'Cursor', 'Codex']" :key="name" type="button"
            :aria-pressed="platform === i" @click="source(i)">{{ name }}</button>
        </div>
      </div>

      <template v-if="mode === 0">
        <div class="month-grid">
          <div class="bars" role="group" aria-label="逐月发言，点选或拖动查看月份"
            @pointerdown="scrub" @pointermove="scrub"
            @keydown.left.prevent="move(month - 1)" @keydown.right.prevent="move(month + 1)"
            @keydown.home.prevent="move(0)" @keydown.end.prevent="move(11)">
            <button v-for="(n, i) in monthly.messages" :key="i" type="button" ref="buttons"
              :aria-label="(i + 1) + ' 月，' + (n ? n + ' 条发言' : '未检出记录')"
              :aria-pressed="month === i" :tabindex="month === i ? 0 : -1"
              @click="e => { if (!e.detail) month = i }">
              <span class="bar" :class="{ empty: !n }" :style="{ height: n ? 'max(3px,' + (80 * n / peak) + '%)' : '2px' }">
                <b v-if="n && month === i">{{ fmt(n) }}</b>
              </span>
              <span class="tick">{{ i + 1 }}<span>月</span></span>
            </button>
          </div>
          <div class="snapshot" aria-live="polite">
            <div class="stamp">{{ month + 1 }} 月 <span>／</span> {{ platform ? sources[platform - 1].name : '两端合计' }}</div>
            <template v-if="count">
              <div><strong>{{ fmt(count) }}</strong> 条发言</div>
              <div>{{ chats }} 段对话 <i></i> 平均每段 {{ (count / chats).toFixed(1) }} 条</div>
            </template>
            <div v-else class="missing">这个月没有可核验的记录。</div>
          </div>
        </div>
        <small v-if="platform">全年在 {{ sources[platform - 1].name }} 的 {{ sources[platform - 1].conversations }} 段对话里，我发了 {{ fmt(sum(monthly.messages)) }} 条消息。跨月对话在各活跃月份分别计入，全年按对话去重。</small>
        <small v-else>点选或拖动查看每月变化。短横线表示未检出记录，12 月统计至 28 日。跨月对话在各活跃月份分别计入，全年按对话去重。</small>
      </template>

      <template v-else>
        <div class="token-grid">
          <div>
            <div class="stamp">{{ platform ? sources[platform - 1].name : '两端合计' }} <span>／</span> {{ platform !== 2 || cache ? '含缓存' : '不含缓存' }}</div>
            <div class="amount">约 <strong>{{ amount }}</strong> 亿 Token</div>
            <small v-if="platform === 2">{{ fmt(tokenData.total) }} Token</small>
            <div v-if="platform === 2" class="switches scope" role="group" aria-label="选择 Codex 用量范围">
              <button v-for="(name, i) in ['合计', '主对话', '子代理']" :key="name" type="button"
                :aria-pressed="scope === i" @click="scope = i">{{ name }}</button>
            </div>
          </div>
          <div aria-live="polite">
            <div class="stack" aria-hidden="true">
              <i v-for="(part, i) in parts" :key="part.name"
                :style="{ background: colors[i], width: part.hidden ? '0%' : part.n * 100 / partTotal + '%' }"></i>
            </div>
            <div v-for="(part, i) in parts" :key="part.name" class="part" :class="{ hidden: part.hidden }">
              <i :style="{ background: colors[i] }"></i>{{ part.name }}<b>{{ part.amount }}</b>
              <span v-if="platform !== 1">{{ part.hidden ? '未计入' : pct(part.n, partTotal) }}</span>
            </div>
            <button v-if="platform === 2" type="button" role="switch" :aria-checked="cache"
              class="toggle" @click="cache = !cache">计入缓存输入<i></i></button>
          </div>
        </div>
        <small>{{ note }}</small>
      </template>
    </div>
  </section>
</template>

<style scoped>
#volume { font-variant-numeric: tabular-nums; }
.figures {
  display: grid; grid-template-columns: 2fr repeat(4, 1fr); align-items: end;
  gap: 2vw; margin: clamp(36px, 4vw, 62px) 0 34px;
}
.figures strong, .amount strong, .snapshot strong {
  font: 400 clamp(40px, 4.6vw, 76px)/1 'Helvetica Neue', Helvetica, sans-serif;
  font-variant-numeric: tabular-nums; letter-spacing: -.055em;
}
.figures strong { display: block; }
.figures .primary strong, .amount strong, .snapshot strong {
  background: linear-gradient(118deg, #a0f2ff 5%, #aeb3ff 52%, #f5caff);
  background-clip: text; color: transparent; -webkit-background-clip: text;
}
.figures .primary strong {
  display: inline-block;
  font-size: clamp(84px, 10.4vw, 166px);
  line-height: .93;
  margin-left: -.05em;
  padding-right: .06em;
}
.figures span { display: block; margin-top: 12px; font-size: clamp(14px, 1.2vw, 18px); color: var(--dim); }
.explorer { border-top: 1px solid var(--hair); margin-top: 40px; padding-top: 24px; }
.controls, .views { display: flex; align-items: center; }
.controls { justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.views { gap: clamp(20px, 2.6vw, 48px); }
.views button {
  color: var(--muted); font-size: clamp(17px, 1.5vw, 22px); line-height: 2.1;
  border-bottom: 2px solid transparent;
}
.views button[aria-pressed=true] { border-color: var(--cyan); color: var(--ink); }
.month-grid, .token-grid { display: grid; align-items: center; gap: 7%; margin-block: 26px; min-height: 202px; }
.month-grid { grid-template-columns: minmax(0, 1fr) minmax(220px, 25%); }
.bars {
  display: flex; height: 202px; position: relative;
  user-select: none; -webkit-user-select: none; touch-action: pan-y;
  padding-bottom: 34px;
}
.bars button { display: flex; flex: 1; position: relative; align-items: flex-end; justify-content: center; min-width: 0; }
.bars button::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(transparent, #acabff17);
  opacity: 0; transition: opacity .2s;
}
.bars button:hover::before { opacity: 1; }
.bar {
  width: 44%; max-width: 38px; position: relative; border-radius: 3px 3px 0 0;
  background: linear-gradient(#a399fc, #7761fd28); transition: height .38s;
  border-top: 2px solid #c4bef8;
}
.bar.empty { border-color: #75758f; background: none; }
.bars button[aria-pressed=true] .bar {
  background: linear-gradient(#7ef2ff, #4199fc33); border-color: #ddffff;
  box-shadow: 0 -9px 38px #61daff32;
}
.bar b, .tick { position: absolute; left: 50%; transform: translateX(-50%); color: var(--cyan); white-space: nowrap; }
.bar b { bottom: calc(100% + 6px); font-size: 14px; font-weight: 500; }
.tick { top: 100%; font-size: 13px; padding-block: 10px; color: var(--muted); }
.bars button[aria-pressed=true] .tick { color: var(--cyan); }
.snapshot, .part, .toggle { color: var(--dim); font-size: 14px; }
.stamp { color: var(--dim); font-size: 15px; }
.stamp span { color: var(--violet); margin-inline: 4px; }
.snapshot strong { display: inline-block; margin: 12px 8px 16px 0; padding-right: .04em; }
.snapshot i { display: inline-block; width: 3px; height: 3px; vertical-align: middle; margin: 0 8px; border-radius: 50%; background: var(--muted); }
.missing { margin-top: 14px; }
.explorer small { display: block; }
.token-grid { grid-template-columns: 38% 1fr; }
.amount { font-size: 18px; color: var(--dim); margin: 12px 0; white-space: nowrap; }
.amount strong { font-size: clamp(48px, 5vw, 72px); padding-inline: .06em; }
.scope { margin-top: 16px; }
.stack { display: flex; height: 9px; border-radius: 9px; overflow: hidden; box-shadow: 0 0 30px #906aff42; margin-bottom: 18px; }
.stack i { transition: width .35s; }
.part, .toggle { display: flex; align-items: center; gap: 12px; min-height: 36px; }
.part i { width: 8px; height: 8px; border-radius: 50%; }
.part b { color: var(--ink); font-weight: 500; margin-left: auto; }
.part span { color: var(--muted); min-width: 58px; text-align: right; }
.part.hidden b { color: var(--muted); text-decoration: line-through; }
.toggle { margin-top: 12px; }
.toggle i { height: 20px; width: 34px; border-radius: 20px; background: #555779; padding: 3px; }
.toggle i::before { content: ''; display: block; height: 14px; width: 14px; border-radius: 50%; background: white; transition: transform .2s; }
.toggle[aria-checked=true] i { background: #7769d7; }
.toggle[aria-checked=true] i::before { transform: translateX(14px); }
@media (max-width: 940px) {
  .figures { gap: 20px; grid-template-columns: 1.6fr repeat(4, 1fr); }
  .figures .primary strong { font-size: 8.9vw; }
  .figures span { font-size: 13px; }
  #volume .switches button { padding-inline: 12px; }
  .tick span { display: none; }
}
@media (max-width: 760px) {
  .figures { grid-template-columns: 1fr 1fr; gap: 25px 44px; margin-block: 32px; }
  .figures .primary { grid-column: 1 / -1; display: flex; align-items: baseline; gap: 15px; }
  .figures .primary strong { font-size: clamp(86px, 21vw, 126px); }
  .figures strong { font-size: 40px; }
  .figures span { margin-top: 5px; font-size: 14px; }
  .month-grid, .token-grid { grid-template-columns: minmax(0,1fr); gap: 18px; }
  .bars { height: 180px; }
  .snapshot { min-height: 124px; }
  .snapshot strong { font-size: 40px; margin-block: 8px; }
  .explorer { margin-top: 26px; padding-top: 16px; }
  .controls { gap: 20px; }
  .stamp { font-size: 14px; }
  .token-grid { gap: 26px; }
}
@media (max-width: 475px) {
  #volume h2 { font-size: clamp(23px, 7.2vw, 34px); }
  .controls { align-items: flex-start; flex-direction: column; }
  .part, .toggle { font-size: 13px; gap: 8px; }
  .tick { font-size: 12px; }
  .bar b { font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .bar, .toggle i::before, .stack i { transition: none; }
}
</style>
