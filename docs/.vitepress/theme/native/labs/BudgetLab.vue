<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { assemble } from './context'
const allocation = ref(1024)
const mode = ref(0)
const recover = ref(false)
const batch = computed(() => assemble(allocation.value, mode.value, recover.value))
function reset() {
  allocation.value = 1024
  mode.value = 0
  recover.value = false
}
</script>
<template>
  <BookLab
    title="实验 9.1　有限窗口内的材料选择"
    note="总窗口 4,096 个位置，历史与资料合计可用 2,048 个。各段长度是固定教学计量，非对界面短句的实时分词。材料按整段装入。"
    @reset="reset"
  >
    <ChoiceStrip label="历史策略" :items="['连续近文', '关键优先', '压缩讨论']" v-model="mode" />
    <label class="lab-range"
      >历史配额<input
        type="range"
        min="0"
        max="2048"
        step="64"
        v-model.number="allocation"
      /><output>{{ allocation }}</output></label
    >
    <label class="lab-check"
      ><input type="checkbox" v-model="recover" />将未用的历史配额归还给资料区</label
    >
    <div class="meter">
      <i :style="{ width: (batch.historyUsed / 2048) * 100 + '%' }" />
      <i class="positive" :style="{ width: (batch.referenceUsed / 2048) * 100 + '%' }" />
    </div>
    <div class="lab-row">
      <span class="accent">历史 {{ batch.historyUsed }}</span
      ><span class="ok">资料 {{ batch.referenceUsed }} / {{ batch.remaining }}</span
      ><span>空余 {{ batch.unused }}</span>
    </div>
    <div class="sheet">
      <div v-for="item in batch.items" :key="item.id" class="logline">
        <b :class="item.selected ? 'accent' : 'muted'">{{ item.id }}</b>
        <div>
          {{ item.content }} <small v-if="item.required">（必需）</small>
          <div :class="item.selected ? 'ok' : item.required ? 'warn' : 'muted'">
            {{ item.cost }} · {{ item.selected ? '已装入' : '未装入' }}
          </div>
        </div>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b
        >最终顺序　{{
          batch.items
            .filter((x) => x.selected)
            .map((x) => x.id)
            .join(' → ') || '无材料'
        }}</b
      >
      <div>
        {{
          batch.missing.length
            ? '缺少 ' + batch.missing.join('、') + '，暂停生成，调整配额或选择策略。'
            : '项目、修订与规则均已进入输入。仍需检查输出是否遵守这些材料。'
        }}
      </div>
    </div>
  </BookLab>
</template>
