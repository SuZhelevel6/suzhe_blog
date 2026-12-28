<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { inspectCandidate, sampleCandidates } from './context'
const text = ref(sampleCandidates[2])
const checks = computed(() => inspectCandidate(text.value))
function reset() {
  text.value = sampleCandidates[2]
}
</script>
<template>
  <BookLab
    title="实验 8.1　从 JSON 到证据核验"
    note="可直接修改候选。解析使用 JSON.parse，字段规则对应正文中的固定模式，事实核对采用两行原文的人工标注，不处理任意文本。内容仅在本页计算。"
    @reset="reset"
  >
    <div class="sheet">
      <div class="logline"><span class="muted">L1</span>林溪原定周五提交测试报告。</div>
      <div class="logline">
        <span class="muted">L2</span>会议决定改由周宁提交测试报告，期限另定。
      </div>
    </div>
    <div class="lab-buttons">
      <button
        type="button"
        v-for="(s, i) in sampleCandidates"
        :key="i"
        :aria-pressed="text === s"
        :class="{ 'lab-main': text === s }"
        @click="text = s"
      >
        {{ ['语法残缺', '字段错型', '沿用旧值', '正确样例'][i] }}
      </button>
    </div>
    <label class="field"
      >候选内容
      <textarea spellcheck="false" v-model="text" rows="7" maxlength="2400"></textarea>
    </label>
    <div class="lab-feedback" role="status">
      <div class="logline" v-for="(name, i) in ['JSON 解析', '字段约束', '业务证据']" :key="name">
        <span>{{ i + 1 }}　{{ name }}</span>
        <strong :class="i < checks.stage ? 'ok' : i === checks.stage ? 'warn' : 'muted'">{{
          i < checks.stage ? '通过' : i === checks.stage ? '未通过' : '未执行'
        }}</strong>
      </div>
      <div v-for="problem in checks.problems" :key="problem">{{ problem }}</div>
      <div v-if="checks.stage === 3">候选与标注相符，可以交付草稿。此处没有申请或执行派单。</div>
    </div>
  </BookLab>
</template>
