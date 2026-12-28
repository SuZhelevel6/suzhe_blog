<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ paused: boolean }>()
// Question, figure, unit, interpretation, tint and the line drawing on the face.
const cards = [
  ['最长的一段聊了多少？', '226', '条', '在最长的那段对话里，光是我发出的消息就有这么多。', '#87dbff',
    'M23 46a27 27 0 1 1 54 0a27 27 0 1 1-54 0M24 41C-22 81 55 56 81 35Q103 16 73 27M30 29q11-10 25-6M9 65q35-1 75-33'],
  ['连续聊了多少天？', '6', '天', '这是最长的连续活跃纪录。同一天用两款工具只算一天。', '#97baff',
    'M60 14a32 32 0 1 0 21 46A32 32 0 0 1 60 14ZM38 27Q21 53 49 69M70 23l3 11 10 3-10 3-3 11-3-11-10-3 10-3Z'],
  ['我的发言变短了吗？', '67 → 60', '', '从 5–8 月到 9–12 月，每条发言的字符数中位数。剔除空白、代码块、网址等。', '#b2a4ff',
    'M63 26A37 37 0 0 1 26 63A37 37 0 0 1 63 26ZM66 20Q10 26 19 75Q61 76 79 36M78 12 43 49M90 17 58 54M22 80 46 53M12 68 40 31'],
  ['哪个短语最常见？', '392', '条', '在 18 个候选通用短语里，含「为什么」的发言最多。', '#d09eff',
    'M20 45a30 30 0 1 1 60 0a30 30 0 1 1-60 0M50 15a14 30 0 1 1 0 60a14 30 0 1 1 0-60M20 45a30 12 0 1 1 60 0a30 12 0 1 1-60 0M50 5v80M8 45h84'],
  ['有多少发言像在质疑？', '148', '条', '含「你确定」「难道」「有没有可能」等线索。仅凭这些词无法判定是否在反驳。', '#efa4ea',
    'M14 45a24 24 0 1 1 48 0a24 24 0 1 1-48 0M38 45a24 24 0 1 1 48 0a24 24 0 1 1-48 0M50 13v64M7 45h20m46 0h20M43 34l14 22M43 56l14-22'],
  ['我常想再试一次吗？', '332', '条', '这些发言里有「重新」「再试」「再改」等表达。', '#ffa5bc',
    'M89 45a39 16 0 1 1-78 0a39 16 0 1 1 78 0M50 6a16 39 0 1 1 0 78a16 39 0 1 1 0-78M26 69A11 36 45 1 1 74 21A11 36 45 1 1 26 69M46 45a4 4 0 1 1 8 0a4 4 0 1 1-8 0'],
  ['我会请 AI 先等等吗？', '45', '条', '含「先别」「等我确认」「先讨论」等暂缓行动或先沟通的提示。', '#ffb581',
    'M10 58h80M18 65h64M29 72h42M39 79h22M26 58a24 24 0 1 1 48 0M50 7v17M23 14l9 15M77 14l-9 15M9 34l11 8M91 34l-11 8M31 58a19 19 0 0 1 19-19'],
  ['有直接的感谢或鼓励吗？', '1', '条', '直接命中「谢谢」「加油」等词表的发言。善意还有许多别的表达方式。', '#ffdb92',
    'M50 5Q54 41 89 45Q54 48 50 85Q46 48 11 45Q46 41 50 5ZM23 18 50 35 77 18 60 45 77 72 50 55 23 72 40 45ZM50 29v32M34 45h32'],
] as const

const opened = ref(new Set<number>())
const all = computed(() => opened.value.size === cards.length)
const buttons = ref<HTMLButtonElement[]>([])
function flip(i: number) {
  if (opened.value.has(i)) opened.value.delete(i)
  else opened.value.add(i)
}
function draw() {
  if (all.value) opened.value.clear()
  const left = cards.map((_, i) => i).filter(i => !opened.value.has(i))
  const index = left[Math.floor(Math.random() * left.length)]
  opened.value.add(index)
  const button = buttons.value[index]
  button.focus({ preventScroll: true })
  const bounds = button.getBoundingClientRect()
  if (bounds.top < 100 || bounds.bottom > window.innerHeight)
    button.scrollIntoView({ block: 'center', behavior: props.paused ? 'instant' : 'smooth' })
}
</script>

<template>
  <div class="keepsakes" :class="{ still: paused }">
    <div class="deck-tools">
      <span aria-live="polite">已揭晓 {{ opened.size }} / {{ cards.length }}</span>
      <button type="button" @click="draw">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M8 9V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v11H8ZM5 14 2 4l8-2" stroke-linejoin="round" />
        </svg>{{ all ? '重新抽一张' : '抽一张' }}
      </button>
      <button type="button" @click="opened = new Set(all ? [] : cards.keys())">{{ all ? '全部收起' : '全部揭晓' }}</button>
    </div>
    <div class="deck">
      <button v-for="([question, value, unit, answer, tone, art], i) in cards"
        :key="question" ref="buttons" type="button" :style="{ '--tone': tone }"
        :aria-expanded="opened.has(i)" @click="flip(i)">
        <span class="face">
          <small>0{{ i + 1 }}</small>
          <svg viewBox="0 0 100 90" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="50" cy="45" r="40" stroke-dasharray="1 5.28" opacity=".55" />
            <path :d="art" stroke-width="1.5" />
            <path d="M13 12v10m-5-5h10M86 68v8m-4-4h8"/>
          </svg>
          <span>{{ question }}</span>
        </span>
        <span class="reverse" :aria-hidden="!opened.has(i)">
          <b>{{ value }}<small>{{ unit }}</small></b>
          <span>{{ answer }}</span>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.keepsakes { margin-top: 36px; }
.keepsakes button { font: inherit; color: var(--ink); padding: 0; border: 0; background: none; cursor: pointer; }
.keepsakes button:focus-visible { outline: 2px solid var(--cyan); outline-offset: 3px; }
.deck-tools, .deck-tools button { display: flex; gap: 10px; align-items: center; }
.deck-tools { margin-bottom: 20px; font-size: 14px; }
.deck-tools > span { margin-right: auto; color: var(--dim); font-variant-numeric: tabular-nums; }
.deck-tools button { border: 1px solid #d8ddff42; border-radius: 24px; padding: 8px 16px; gap: 7px; }
.deck-tools button:hover { background: #dfdbff17; }
.deck { display: grid; grid-template-columns: repeat(4, 1fr); gap: clamp(12px, 1.45vw, 22px); }
.deck button { display: grid; perspective: 900px; border-radius: 18px; }
.deck button > span {
  grid-area: 1 / 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: clamp(210px, 19vw, 265px); padding: 22px 16px; gap: 16px; border-radius: inherit;
  background: radial-gradient(ellipse at 50% 34%, color-mix(in srgb, var(--tone) 14%, transparent), transparent 76%), #0b0c1dc9;
  border: 1px solid color-mix(in srgb, var(--tone) 27%, transparent);
  backface-visibility: hidden; transition: transform .62s cubic-bezier(.2,.65,.16,1), border-color .25s;
}
.deck button:hover > span { border-color: var(--tone); }
.face { position: relative; font-size: clamp(14px, 1.24vw, 17px); line-height: 1.55; text-wrap: balance; }
.face small { position: absolute; left: 16px; top: 14px; color: var(--tone); font: 12px/1.3 monospace; letter-spacing: .14em; }
.face svg { width: clamp(75px, 8vw, 118px); color: var(--tone); filter: drop-shadow(0 0 7px var(--tone)); }
.deck .reverse { transform: rotateY(180deg); font-size: 14px; color: var(--dim); text-wrap: pretty; line-height: 1.75; }
.reverse b { font-size: clamp(28px, 3.1vw, 46px); color: var(--tone); font-weight: 550; line-height: 1.2; }
.reverse small { font-size: 14px; margin-left: 4px; }
[aria-expanded=true] .face { transform: rotateY(-180deg); }
[aria-expanded=true] .reverse { transform: rotateY(0); }
.keepsakes.still * { transition: none; }
@media (max-width: 800px) {
  .deck { grid-template-columns: repeat(2, 1fr); }
  .deck button > span { min-height: 216px; padding: 18px 11px; gap: 10px; }
  .deck .face { padding-top: 32px; }
  .deck .reverse { font-size: 13px; }
  .deck-tools { gap: 6px; font-size: 12px; }
  .deck-tools button { padding: 9px 11px; gap: 4px; }
  .face small { left: 12px; top: 10px; }
}
@media (max-width: 370px) {
  .deck-tools button { padding-inline: 8px; }
  .deck .reverse { font-size: 12px; }
}
</style>
