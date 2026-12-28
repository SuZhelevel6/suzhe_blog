<script setup lang="ts">
import { computed, ref } from 'vue'
import Glyph from './Glyph.vue'
import DepthField from './DepthField.vue'
import DayRhythm from './DayRhythm.vue'
import { conversations, depth, fmt, messages, pct, sources, sum, threads, total, words, type Term } from './data'

defineProps<{ paused: boolean }>()
const term = defineModel<Term>({ required: true })
const month = ref(7)
const source = ref(0)
const monthly = computed(() => source.value === 0 ? { messages, threads } : sources[source.value - 1])
const peak = computed(() => Math.max(...monthly.value.messages))
const count = computed(() => monthly.value.messages[month.value])
const chats = computed(() => monthly.value.threads[month.value])
function switchSource(i: number) {
  source.value = i
  month.value = monthly.value.messages.indexOf(peak.value)
}

const thresholds = [2, 5, 10, 20]
const level = ref(0)
const included = computed(() => sum(depth.slice(level.value + 1)))
// Positions in a 620 x 414 typographic composition.
const layout = [
  [281, 199], [195, 103], [440, 290], [474, 164],
  [288, 323], [154, 256], [348, 82], [384, 200],
  [171, 183], [164, 324], [339, 384], [457, 101],
  [231, 385], [478, 227], [86, 177], [240, 33],
  [520, 350], [575, 197], [47, 232], [319, 139],
  [125, 34], [397, 26], [432, 346], [282, 261],
  [550, 105],
]
const colors = ['#bda6ff', '#72dfff', '#d89aff', '#99acff', '#71e5d1']
const comparison = computed(() => [
  { name: '开场', count: term.value[2], base: conversations },
  { name: '后续', count: term.value[1] - term.value[2], base: total - conversations },
])
function nextTerm() {
  const index = words.findIndex(([w]) => w === term.value[0])
  term.value = words[(index + 7) % words.length]
}
</script>

<template>
  <section id="rhythm" class="bound chapter" tabindex="-1">
    <div class="eyebrow">02 <i>/</i> RHYTHM</div>
    <h2>八月，对话少了，话却多了。</h2>
    <p>七月，我在 117 段对话里发了 876 条消息。到了八月，对话少了 42 段，发言却多了 289 条。<br class="wide-only" />平均算下来，每段从 7.5 条变成了 15.5 条。那个月，我更常留在同一段对话里接着聊。</p>
    <div class="panel timeline">
      <div class="chart-head">
        <strong>每月发言</strong>
        <div class="switches" role="group" aria-label="选择工具">
          <button v-for="(name, i) in ['全部', 'Cursor', 'Codex']" :key="name" :aria-pressed="source === i" @click="switchSource(i)">{{ name }}</button>
        </div>
      </div>
      <div class="chart-body">
        <div class="bars" role="group" aria-label="选择月份">
          <button v-for="(n, i) in monthly.messages" :key="i" :aria-pressed="i === month"
            :aria-label="(i + 1) + ' 月，' + (n ? n + ' 条发言' : '无可核验记录')"
            @click="month = i" @pointerenter="e => { if (e.pointerType === 'mouse') month = i }" @focus="month = i">
            <span class="column" :class="{ empty: !n }" :style="{ height: n ? 85 * n / peak + '%' : '2px' }">
              <span v-if="n && (n === peak || i === month)">{{ fmt(n) }}</span>
            </span>
            <span class="month">{{ i + 1 }}<span>月</span></span>
          </button>
        </div>
        <div class="readout" aria-live="polite">
          <div class="change-month">
            <button class="circle" aria-label="上一个月" @click="month = (month + 11) % 12"><Glyph icon="left" /></button>
            {{ month + 1 }} 月
            <button class="circle" aria-label="下一个月" @click="month = (month + 1) % 12"><Glyph icon="right" /></button>
          </div>
          <template v-if="count">
            <strong>{{ fmt(count) }} <small>条发言</small></strong>
            <div class="pair">参与对话 <b>{{ chats }} 段</b></div>
            <div class="pair">平均每段 <b>{{ (count / chats).toFixed(1) }} 条</b></div>
          </template>
          <p v-else>该月没有可核验的记录。</p>
        </div>
      </div>
      <small>点选月份查看详情 · 短横线表示未检出记录，12 月统计至 28 日。</small>
    </div>
    <p class="chart-note">把两个工具分开看，还有个小转折。八月的 1,165 条发言都在 Cursor 里。到了十二月，能找到的 318 条发言里，有 314 条留在了 Codex。</p>
  </section>

  <DayRhythm />

  <section id="depth" class="bound chapter split" tabindex="-1">
    <div>
      <div class="eyebrow">04 <i>/</i> DEPTH</div>
      <h2>我很少只说一句。</h2>
      <p>533 段对话里，只有 97 段停在我的第一条消息。其余的 436 段，我都又开了口。有时是补上忘了说的条件，有时是看过答案，才知道自己真正想问什么。</p>
      <p>如果把门槛再抬高一点，还剩多少段？</p>
      <div class="switches thresholds" role="group" aria-label="选择每段的最低发言数">
        <button v-for="(n, i) in thresholds" :key="n" :aria-pressed="i === level" @click="level = i">{{ n }} 条以上</button>
      </div>
      <small>每颗光点代表一段对话，计数含首条发言。</small>
    </div>
    <DepthField :count="included" :minimum="thresholds[level]" :paused="paused" />
  </section>

  <section id="terms" class="bound chapter" tabindex="-1">
    <div class="eyebrow">05 <i>/</i> VOCABULARY</div>
    <h2>我常用「分析」开场。</h2>
    <p>533 条开场里，提到「帮我」的有 23 条，提到「分析」的却有 218 条。<br class="wide-only" />再看「不要」，开场时占 2.8%，后续却升到了 4.6%。我常常是看过一个答案，才想起要把边界说清楚。</p>
    <div class="panel language">
      <div>
        <div class="cloud" role="group" aria-label="选择一个词，对比开场和后续">
          <button v-for="(entry, i) in words" :key="entry[0]" :aria-pressed="term[0] === entry[0]"
            :style="{ left: layout[i][0] / 6.2 + '%', top: layout[i][1] / 4.14 + '%',
              fontSize: (17 + Math.sqrt(entry[1]) * 1.61) / 6.2 + 'cqw', color: colors[i % colors.length] }"
            @click="term = entry">{{ entry[0] }}</button>
        </div>
        <small>点击词语查看对比 · 字越大，包含这个词的发言越多。</small>
      </div>
      <div class="word-detail" aria-live="polite">
        <div class="word-title">
          <strong>{{ term[0] }}</strong>
          <button class="circle" aria-label="换一个词" title="换一个词" @click="nextTerm"><Glyph icon="shuffle" /></button>
        </div>
        <p>{{ fmt(term[1]) }} 条发言中出现过，占全部的 {{ pct(term[1], total) }}。</p>
        <div v-for="item in comparison" :key="item.name" class="compare">
          <div class="pair">{{ item.name }} <span>{{ fmt(item.count) }} / {{ fmt(item.base) }}</span><b>{{ pct(item.count, item.base) }}</b></div>
          <div><i :style="{ width: pct(item.count, item.base) }"></i></div>
        </div>
        <small>占比分别以全部开场、全部后续发言为分母。</small>
      </div>
    </div>
  </section>
</template>
