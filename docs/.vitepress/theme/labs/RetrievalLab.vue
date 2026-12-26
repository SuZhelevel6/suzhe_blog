<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabFrame from './LabFrame.vue'
import ChoiceStrip from './ChoiceStrip.vue'
import library from './library.json'

type Block = (typeof library.blocks)[keyof typeof library.blocks]
const db: Record<string, Block> = library.blocks
const questions = [
  '缺少主线程栈',
  '抓栈太晚',
  '锁被谁持有',
  '同步 Binder 等待',
  '磁盘写入',
  '主线程忙于排序',
]
const methods = ['BM25', '教学向量', '排名融合', '混合重排']
const method = ref(0)
const question = ref(0)
const limit = ref(336)
const trustFirst = ref(false)
const inspected = ref(0)
const encoder = new TextEncoder()

// Ranks come from retrieval.py --export. Rebuild the actual request when the byte limit changes.
function assemble(item: (typeof library.items)[number], index: number) {
  const target = 'runbook@2:L' + (index * 2 + 1) + '-' + (index * 2 + 2)
  const references: Block[] = []
  const body = {
    lines: item.lines.map((text, i) => ({ line: i + 1, text })),
    question: item.query,
    references,
  }
  const size = () => encoder.encode(JSON.stringify(body)).length
  const base = size()
  const rows = item.top[method.value].map((ref) => {
    const block = db[ref]
    references.push(block)
    const bytes = size()
    const kept = bytes <= limit.value
    if (!kept) references.pop()
    return { block, bytes, kept, target: target === ref }
  })
  const choice = references.find((b) => trustFirst.value || b.kind === 'guide')
  const hit = rows.some((r) => r.target)
  const kept = references.some((b) => b.ref === target)
  const correct = choice?.ref === target
  const phase = !hit ? '检索遗漏' : !kept ? '装入失败' : !correct ? '选材错误' : '选材正确'
  const tip = !choice
    ? '没有可引用的规程，保留缺口。'
    : choice.kind === 'history'
      ? '选中了旧复盘，来源校验会拦截它。'
      : '选中 ' +
        choice.ref +
        ' · ' +
        (correct ? '规程与问题匹配。' : '出处有效，但回答了另一个问题。')
  return { rows, base, used: size(), body, hit, kept, correct, phase, tip, target }
}

const all = computed(() => library.items.map(assemble))
const item = computed(() => all.value[question.value])
const detail = computed(() => item.value.rows[inspected.value])
const metrics = computed(() => [
  ['检索命中', all.value.filter((q) => q.hit).length],
  ['进入输入', all.value.filter((q) => q.kept).length],
  ['最终选对', all.value.filter((q) => q.correct).length],
])
watch([question, method], () => (inspected.value = 0))
function reset() {
  method.value = question.value = inspected.value = 0
  limit.value = 336
  trustFirst.value = false
}
</script>

<template>
  <LabFrame
    title="正确资料在哪一步丢了？"
    class="retrieval-lab"
    note="6 道合成题 · 用配套脚本的前三名，按 UTF-8 字节实时装入。向量由六组词表构造，回答由规则选择。"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <ChoiceStrip v-model="method" :items="methods" label="检索方式" arrows />
    <label class="lab-row"
      >问题
      <select v-model="question">
        <option v-for="(title, i) in questions" :key="title" :value="i">
          Q{{ i + 1 }} · {{ title }}
        </option>
      </select>
    </label>
    <label class="lab-range"
      >输入上限
      <input
        v-model.number="limit"
        type="range"
        min="260"
        max="900"
        :aria-valuetext="limit + ' 字节'"
      />
      <output>{{ limit }} 字节</output>
    </label>
    <div class="presets" role="group" aria-label="切换字节上限">
      <button
        v-for="n in [336, 337, 350, 523, 850]"
        :key="n"
        type="button"
        :aria-pressed="limit === n"
        @click="limit = n"
      >
        {{ n }}
      </button>
    </div>
    <div class="candidates">
      <div class="query">{{ library.items[question].query }}</div>
      <button
        v-for="({ block, bytes, kept, target }, i) in item.rows"
        type="button"
        :key="block.ref"
        :aria-pressed="inspected === i"
        @click="inspected = i"
      >
        <span>{{ i + 1 }}</span>
        <span>{{ block.title }} <small v-if="target">目标</small></span>
        <span :class="kept ? 'kept' : 'excluded'"
          >{{ kept ? '装入' : '跳过' }} · {{ bytes }} B</span
        >
      </button>
      <div v-if="detail" class="snippet">
        <b
          >{{ detail.block.ref }} · {{ detail.block.kind === 'guide' ? '现行规程' : '历史复盘' }}</b
        >
        <div>{{ detail.block.text }}</div>
      </div>
      <div v-else class="snippet">
        没有找到匹配词项。切换到教学向量，观察 mutex 和 monitor 能否相遇。
      </div>
    </div>
    <div class="meter"><span :style="{ width: (item.used / limit) * 100 + '%' }"></span></div>
    <div class="meter-text">
      现场与问题 {{ item.base }} B · 共使用 {{ item.used }} / {{ limit }} B
    </div>
    <label class="lab-check"
      ><input v-model="trustFirst" type="checkbox" />盲选第一条，忽略资料类型</label
    >
    <div class="lab-feedback" aria-live="polite">
      <b>{{ item.phase }}</b>　{{ item.tip }}
      <div>本题目标为 {{ item.target }}。每行字节数为尝试加入该条后的总量。</div>
    </div>
    <details>
      <summary>查看送入选择器的 JSON</summary>
      <div class="wire">{{ JSON.stringify(item.body, null, 2) }}</div>
    </details>
    <div class="lab-metrics">
      <span v-for="[label, value] in metrics" :key="label"
        ><b>{{ value }}/6</b>{{ label }}</span
      >
    </div>
  </LabFrame>
</template>

<style lang="scss" scoped>
.retrieval-lab {
  .presets {
    display: flex;
    justify-content: space-between;
    gap: 4px;
    margin-bottom: 12px;
    button {
      flex: 1;
      color: var(--dim);
      padding: 3px;
    }
    button[aria-pressed='true'] {
      background: var(--tint);
      color: var(--blue);
    }
  }
  .candidates {
    background: var(--panel);
    border: 1px solid var(--edge);
    border-radius: 12px;
    padding: 10px;
    font-size: 14px;
    .query {
      color: var(--dim);
      margin: 2px 4px 10px;
    }
    button {
      width: 100%;
      display: grid;
      grid-template-columns: 18px minmax(0, 1fr) auto;
      gap: 6px;
      align-items: center;
      text-align: left;
      font-size: 13px;
      padding-inline: 7px;
      small {
        color: var(--blue);
        font-size: 12px;
      }
      .kept {
        color: var(--good);
      }
      .excluded {
        color: var(--caution);
      }
      &[aria-pressed='true'] {
        background: var(--wash);
      }
    }
    .snippet {
      border-top: 1px solid var(--edge);
      margin-top: 8px;
      padding: 9px 4px 2px;
      font-size: 13px;
      color: var(--dim);
      b {
        color: var(--ink);
      }
    }
  }
  .meter {
    height: 6px;
    margin: 16px 0 6px;
    background: var(--rim);
    border-radius: 6px;
    span {
      display: block;
      height: 100%;
      background: var(--blue);
      border-radius: inherit;
      transition: width 0.3s;
    }
  }
  .meter-text,
  .lab-feedback div {
    color: var(--dim);
    font-size: 13px;
  }
  .lab-feedback {
    margin-top: 0;
  }
  details {
    margin-top: 8px;
    summary {
      cursor: pointer;
      color: var(--blue);
      padding-block: 10px;
      font-size: 14px;
    }
    .wire {
      white-space: pre-wrap;
      font-size: 13px;
      padding: 10px;
      max-height: 285px;
      overflow: auto;
    }
  }
  @container lab (max-width: 420px) {
    .candidates button {
      padding-inline: 3px;
      font-size: 12px;
      grid-template-columns: 10px 1fr auto;
    }
  }
}
</style>
