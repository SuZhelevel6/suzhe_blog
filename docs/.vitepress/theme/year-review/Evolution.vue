<script setup lang="ts">
import { computed, ref } from 'vue'
import { fmt, messages, pct, sum } from './data'

const months = messages.slice(4)
const samples = [sum(months.slice(0, 4)), sum(months.slice(4))]
const series = [
  { name: '为什么', values: [11, 53, 75, 121, 40, 43, 39, 10],
    note: '八月，我有 121 条发言提到「为什么」。后面四个月加在一起是 132 条。有意思的是，「分析」在两个阶段的占比几乎没动，分别是 13.2% 和 13.5%。' },
  { name: '优化', values: [4, 9, 5, 13, 63, 26, 20, 29],
    note: '光是九月，提到「优化」的发言就有 63 条，已经超过前四个月的总和。得到第一版之后，我更愿意再花一轮，想想哪里还可以做得更好。' },
  { name: '建议', values: [10, 15, 11, 15, 34, 34, 24, 28],
    note: '前四个月平均每 56 条消息里有一条提到「建议」，后四个月约每 23 条就有一条。比起直接拿到一个答案，有时我更想多听一种想法。' },
  { name: '验证', values: [8, 10, 5, 4, 6, 17, 14, 13],
    note: '「验证」在两个阶段都不算高频。我更在意它出现的时机。听到一个很有说服力的解释之后，还有什么办法能自己检查一遍？' },
  { name: '带问号', values: [24, 150, 263, 362, 156, 267, 211, 74],
    note: '只看标点，两段时间相差不到两个百分点。有些追问其实是一句补充，一次纠正，或者一个新条件，用不到问号。' },
  { name: '后续发言', values: [114, 584, 763, 1096, 648, 830, 757, 277],
    note: '把每段对话里第一条消息拿掉，后四个月还剩 2,512 条。对我来说，读完第一版、指出差在哪儿，再看它怎么改，已经占了聊天的大半。' },
]
const which = ref(0)
const metric = computed(() => series[which.value])
const counts = computed(() => [sum(metric.value.values.slice(0, 4)), sum(metric.value.values.slice(4))])
const rates = computed(() => metric.value.values.map((n, i) => n / months[i]))
const delta = computed(() => 100 * (counts.value[1] / samples[1] - counts.value[0] / samples[0]))
</script>

<template>
  <section class="bound chapter" id="changes" tabindex="-1">
    <div class="eyebrow">06 <i>/</i> THEN &amp; NOW</div>
    <h2>「为什么」少了，「优化」多了。</h2>
    <p>我把有记录的八个月从中间分开。前四个月，我常追着一个问题问原因。后四个月，<br class="wide-only" />我更常让 AI 提建议，或者拿着第一版接着改。最能看出这种变化的，是下面这几个词。</p>
    <div class="panel evolution">
      <div class="switches" role="group" aria-label="选择要对比的习惯">
        <button v-for="(s, i) in series" :key="s.name" :aria-pressed="i === which" @click="which = i">{{ s.name }}</button>
      </div>
      <div class="evolution-main">
        <div aria-live="polite">
          <div class="periods">
            <div v-for="(n, i) in counts" :key="i">
              <span>{{ i ? '9 — 12 月' : '5 — 8 月' }}</span>
              <strong>{{ pct(n, samples[i]) }}</strong>
              <small>{{ fmt(n) }} / {{ fmt(samples[i]) }} 条</small>
            </div>
          </div>
          <div class="delta">{{ which < 4 ? '「' + metric.name + '」' : metric.name }}的占比{{ delta < 0 ? '下降' : '上升' }}了 {{ Math.abs(delta).toFixed(2) }} 个百分点</div>
          <p>{{ metric.note }}</p>
        </div>
        <div class="history-bars" :aria-label="metric.name + '的逐月占比'" role="list">
          <div v-for="(value, i) in rates" :key="i" role="listitem" :title="metric.values[i] + ' / ' + months[i] + ' 条'">
            <span>{{ pct(metric.values[i], months[i]) }}</span>
            <i :style="{ height: 75 * value / Math.max(...rates) + '%' }"></i>
            <small>{{ i + 5 }}月</small>
          </div>
        </div>
      </div>
      <small>占比以当期发言总数为分母，先算差值再四舍五入。柱高随指标调整。用词按字面统计，话题和工具的变化也可能影响结果。</small>
    </div>
  </section>
</template>

<style scoped lang="scss">
.evolution-main { display: grid; grid-template-columns: 40% 55%; gap: 5%; align-items: center; padding: 38px 0 32px; }
.periods {
  display: flex; justify-content: space-between;
  div { width: 50%; }
  span { color: var(--dim); font-size: 15px; }
  strong { display: block; font-weight: 550; color: var(--violet); font-size: clamp(35px, 4vw, 56px); line-height: 1.3; }
  div + div strong { color: var(--cyan); }
}
.delta { margin: 24px 0 8px; color: var(--ink); font-size: 16px; }
.evolution-main p { font-size: 15px; line-height: 1.9; }
.history-bars {
  display: flex; height: 248px; position: relative;
  &::after { position: absolute; content: ''; left: 50%; inset-block: 0 38px; border-left: 1px dashed var(--hair); }
  div { width: 12.5%; display: flex; justify-content: end; align-items: center; flex-direction: column; gap: 10px; }
  span { font: 14px var(--mono); letter-spacing: -.04em; color: #e4e0ff; }
  i { display: block; min-height: 2px; width: 44%; border-radius: 12px 12px 3px 3px; background: linear-gradient(#b6a2ff, #6146bc); transition: height .55s ease; }
  div:nth-child(n+5) i { background: linear-gradient(#85ecff, #4281c8); }
}
@media (max-width: 980px) {
  .evolution-main { grid-template-columns: 43% 54%; gap: 3%; }
  .history-bars span { font-size: 11px; }
}
@media (max-width: 760px) {
  .evolution-main { display: block; padding: 22px 0; }
  .evolution .switches {
    display: grid; grid-template-columns: repeat(3, 1fr); border-radius: 18px;
    button { padding: 11px 2px; font-size: 13px; }
  }
  .periods { text-align: center; }
  .history-bars { margin-top: 18px; height: 184px; }
  .history-bars span { font: 11px 'Helvetica Neue', sans-serif; }
  .history-bars small { font-size: 11px; }
  .evolution-main p { font-size: 14px; }
}
@media (max-width: 375px) {
  .history-bars span { font-size: 10px; }
}
</style>
