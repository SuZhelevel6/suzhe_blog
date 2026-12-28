<script setup lang="ts">
import { computed, ref } from 'vue'
import { fmt, pct, sources, sum } from './data'

// The dashboard rounds its total and each component independently. Do not
// reconstruct a supposedly exact total by summing its four displayed figures.
const cursorMillions = 1050
const usage = [
  { input: 4272536411, cached: 4169100458, output: 6383296 },
  { input: 1298475539, cached: 1282648617, output: 2464022 },
]
const codexTotal = sum(usage.map(row => row.input + row.output))
const combined = cursorMillions * 1e6 + codexTotal
const platform = ref(0)
const scope = ref(0)
const cache = ref(true)
const tokens = computed(() => {
  const rows = scope.value ? [usage[scope.value - 1]] : usage
  const cached = sum(rows.map(row => row.cached))
  const input = sum(rows.map(row => row.input)) - cached
  const output = sum(rows.map(row => row.output))
  return { cached, input, output, total: input + output + (cache.value ? cached : 0) }
})
const amount = computed(() => [
  (combined / 1e8).toFixed(1), (cursorMillions / 100).toFixed(1), (tokens.value.total / 1e8).toFixed(2),
][platform.value])
type Segment = { label: string, value: number, caption: string, hidden?: boolean }
const colors = ['#9e89ff', '#74e6ff', '#f8a6e5', '#ffca8d']
const segments = computed<Segment[]>(() => {
  if (platform.value === 0) return [
    { label: 'Codex', value: codexTotal, caption: '约 55.8 亿' },
    { label: 'Cursor', value: cursorMillions * 1e6, caption: '约 10.5 亿' },
  ]
  if (platform.value === 1) return [
    { label: '读缓存', value: 1e9, caption: '10.0 亿' },
    { label: '输入', value: 32495000, caption: '3,249.5 万' },
    { label: '写缓存', value: 9569000, caption: '956.9 万' },
    { label: '输出', value: 4290000, caption: '429.0 万' },
  ]
  const { cached, input, output } = tokens.value
  return [
    { label: '缓存输入', value: cached, caption: fmt(cached), hidden: !cache.value },
    { label: '未缓存输入', value: input, caption: fmt(input) },
    { label: '输出', value: output, caption: fmt(output) },
  ]
})
const segmentTotal = computed(() => sum(segments.value.map(s => s.hidden ? 0 : s.value)))

// One personal message can occur in both Cursor views. Keep them separate.
const rankings = [
  {
    name: 'Cursor 执行', source: 0,
    rows: [['Grok 4.5', 1393], ['Composer 2.5', 851], ['Grok 4.6', 677], ['Grok 4.7', 226],
      ['GPT-5 系列', 94], ['Kimi K3', 49], ['其他', 50]],
    note: '只看能完整关联工具调用且模型唯一的发言，每条最多计一次。第一名占可识别样本的 41.7%。',
  },
  {
    name: 'Cursor 配置', source: 0,
    rows: [['Grok 4.6', 483], ['Kimi K3', 243], ['GPT-5.6 系列', 162], ['Gemini 4 系列', 68],
      ['Grok 4.5', 29], ['Grok 4.7', 22], ['Claude 系列', 21], ['Composer 2.5', 11]],
    note: '按发言当时记录的配置统计。未指定、自动选择及无法确认的标签不参与排名。',
  },
  {
    name: 'Codex 配置', source: 1,
    rows: [['GPT-6 系列', 314], ['GPT-5 系列', 34]],
    note: '取发言所在轮次的配置，按可辨认的模型系列归类。另有 11 条无法确认。',
  },
] as const
const tool = ref(0)
const ranking = computed(() => rankings[tool.value])
const population = computed(() => sum(sources[ranking.value.source].messages))
const known = computed(() => sum(ranking.value.rows.map(row => row[1])))
</script>

<template>
  <section id="usage" class="bound chapter" tabindex="-1">
    <div class="eyebrow">01 <i>/</i> TOKENS &amp; MODELS</div>
    <h2>约 66.3 亿 Token，花在哪儿了？</h2>
    <p>我发了 5,602 条消息，两个工具记录的用量加起来约 66.3 亿 Token。这个数字里，缓存占了大头。<br class="wide-only" />光是 Codex，97.7% 的用量就来自缓存输入。把这一项拿掉，它的输入和输出合起来约 1.28 亿。</p>
    <div class="usage-grid">
      <article class="panel token-panel">
        <div class="chart-head">
          <strong>Token 用量</strong>
          <button v-if="platform === 2" role="switch" :aria-checked="cache" class="cache" @click="cache = !cache">计入缓存<i></i></button>
          <span v-else>含缓存</span>
        </div>
        <div class="switches" role="group" aria-label="选择 Token 来源">
          <button v-for="(name, i) in ['两端合计', 'Cursor', 'Codex']" :key="name" :aria-pressed="platform === i" @click="platform = i">{{ name }}</button>
        </div>
        <div class="token-value" aria-live="polite">
          <strong>{{ amount }}</strong> 亿
          <span v-if="platform === 2">{{ fmt(tokens.total) }} Token</span>
          <span v-else>{{ platform === 1 ? 'Cursor 年度用量 · 约数' : '年度用量估算 · 2026' }}</span>
        </div>
        <div class="token-bar" aria-hidden="true">
          <div v-for="(part, i) in segments" :key="part.label"
            :style="{ width: part.hidden ? 0 : part.value * 100 / segmentTotal + '%', background: colors[i] }"></div>
        </div>
        <div v-for="(part, i) in segments" :key="part.label" class="breakdown" :class="{ excluded: part.hidden }">
          <i :style="{ background: colors[i] }"></i>{{ part.label }}
          <b>{{ part.caption }}</b>
          <span v-if="platform !== 1">{{ part.hidden ? '未计入' : pct(part.value, segmentTotal) }}</span>
        </div>
        <div v-if="platform === 2" class="switches scope" role="group" aria-label="选择 Codex 统计范围">
          <button v-for="(name, i) in ['合计', '主对话', '子代理']" :key="name" :aria-pressed="scope === i" @click="scope = i">{{ name }}</button>
        </div>
        <small v-if="platform === 0">Cursor 取年度看板显示值，Codex 取本机主对话和子代理的累计值。两端分别计量，合计仅作参考。</small>
        <small v-else-if="platform === 1">看板对总量和各分项分别取整显示。色条按分项比例绘制，合计采用看板总量。</small>
        <small v-else>缓存已包含在原始输入中。这里单独列出，切换开关只影响当前 Codex 视图。</small>
      </article>

      <article class="panel model-panel">
        <div class="chart-head"><strong>常用模型</strong><span>按发言条数</span></div>
        <div class="switches" role="group" aria-label="选择模型来源">
          <button v-for="(item, i) in rankings" :key="item.name" :aria-pressed="tool === i" @click="tool = i">{{ item.name }}</button>
        </div>
        <div class="ranking" aria-live="polite">
          <div v-for="[name, count] in ranking.rows" :key="name" class="rank">
            <span>{{ name }}</span>
            <div><i :style="{ width: count * 100 / ranking.rows[0][1] + '%' }"></i></div>
            <b>{{ fmt(count) }}</b>
          </div>
          <div class="identified">可识别 {{ fmt(known) }} / {{ fmt(population) }} 条 · {{ pct(known, population) }}</div>
        </div>
        <small>{{ ranking.note }}</small>
      </article>
    </div>
    <p class="chart-note">我在 Cursor 里最常看到的明确配置是 Grok 4.6。可一旦把自动选择也考虑进来，从工具调用往回看，出现最多的却是 Grok 4.5。换到 Codex，能确认的配置主要是 GPT-6 系列。</p>
  </section>
</template>

<style scoped lang="scss">
.usage-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.usage-grid .panel { display: flex; align-items: stretch; flex-direction: column; padding: clamp(24px, 2.7vw, 40px); min-width: 0; }
.usage-grid .switches { margin: 22px 0 26px; align-self: flex-start; }
.usage-grid .switches.scope { margin: 12px 0 0; }
.chart-head > span, .cache { font-size: 14px; color: var(--dim); }
.cache {
  i { display: block; width: 34px; height: 20px; background: #434460; border-radius: 20px; padding: 3px; }
  i::after { content: ''; display: block; height: 14px; width: 14px; border-radius: 50%; background: white; transition: transform .25s; }
  &[aria-checked=true] i { background: #7760e9; }
  &[aria-checked=true] i::after { transform: translateX(14px); }
}
.usage-grid .token-panel { background: radial-gradient(ellipse at 12% 41%, #30286266, transparent 62%), #101124c4; }
.token-value {
  font-size: 24px; color: #c3bcff; line-height: 1.2;
  strong {
    display: inline-block; font-size: clamp(62px, 5.6vw, 84px); font-weight: 550; letter-spacing: -.045em;
    background: linear-gradient(115deg, #94f6ff, #b49cff); background-clip: text; color: transparent;
  }
  span { display: block; margin-top: 8px; color: var(--dim); font-size: 15px; }
}
.token-bar {
  width: 100%; height: 10px; border-radius: 12px; margin: 24px 0 14px; display: flex; overflow: hidden;
  box-shadow: 0 0 24px #955fff40;
  div { transition: width .4s ease; }
}
.breakdown, .rank, .identified {
  display: flex; align-items: center; gap: 12px; font-size: 15px; color: var(--dim); font-variant-numeric: tabular-nums;
  b { font-weight: 500; color: var(--ink); }
}
.breakdown {
  padding: 9px 0;
  i { height: 9px; width: 9px; border-radius: 50%; }
  b { margin-left: auto; }
  span { font-size: 14px; color: var(--muted); width: 50px; text-align: right; }
  &.excluded b { text-decoration: line-through; color: var(--muted); }
}
.ranking { flex: 1; }
.rank {
  min-height: 34px;
  span { width: 114px; }
  b { width: 40px; text-align: right; }
  div { background: #23253b; height: 7px; border-radius: 20px; flex: 1; }
  i { display: block; height: 100%; border-radius: 20px; background: linear-gradient(90deg,#7c65e9,#afa0ff); transition: width .35s; }
  &:first-child i { background: linear-gradient(90deg,#5889f3,#75e7fa); box-shadow: 0 0 18px #80dbff40; }
  &:first-child span { color: var(--cyan); }
}
.identified { color: #d8d6f1; margin: 20px 0 0; }
.usage-grid .panel small { margin-top: 22px; border-top: 1px solid var(--hair); padding-top: 17px; }
@media (max-width: 1000px) {
  .usage-grid { gap: 15px; }
  .usage-grid .panel { padding: 22px 18px; }
  .rank, .breakdown, .identified { font-size: 14px; gap: 9px; }
  .rank span { width: 104px; }
  .chart-head strong { font-size: 17px; }
  .usage-grid .switches button { padding-inline: 11px; font-size: 13px; }
}
@media (max-width: 760px) {
  .usage-grid { grid-template-columns: 100%; }
  .usage-grid .model-panel { margin-top: 0; }
  .usage-grid .switches { margin: 18px 0; }
  .token-value strong { font-size: 55px; }
}
@media (max-width: 380px) {
  .usage-grid .switches button { padding-inline: 7px; font-size: 12px; }
  .rank, .breakdown, .identified, .breakdown span { font-size: 13px; gap: 6px; }
}
</style>
