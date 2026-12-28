<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { accept, authorize, replies } from './execution'
const mode = ref(1)
const canWrite = ref(false)
const approved = ref(false)
const current = ref(true)
const sent = ref(false)
const reply = ref(-1)
const reason = computed(() =>
  authorize({
    write: mode.value === 1,
    canWrite: canWrite.value,
    approved: approved.value,
    current: current.value,
  }),
)
const payload = computed(() => ({
  jsonrpc: '2.0',
  id: 41,
  method: 'tools/call',
  params:
    mode.value === 1
      ? { name: 'create_ticket', arguments: { draft_id: 'D9', revision: 3 } }
      : { name: 'read_meeting', arguments: { meeting_id: 'M-02', revision: 3 } },
}))
const outcome = computed(() => (reply.value === -1 ? null : accept(reply.value, mode.value === 1)))
function clear() {
  sent.value = false
  reply.value = -1
}
function reset() {
  mode.value = 1
  canWrite.value = false
  approved.value = false
  current.value = true
  clear()
}
watch([mode, canWrite, approved, current], clear)
</script>
<template>
  <BookLab
    title="实验 12.1　宿主授权与回执配对"
    note="本地模拟。身份默认可读会议，写入需另外授权。模型调用编号 call_7 映射到 MCP 请求 41。改变条件即开始一次独立试验，只有模拟回执会变化。"
    @reset="reset"
  >
    <ChoiceStrip v-model="mode" :items="['读取会议', '创建工单']" label="模型提议" />
    <div class="hint">候选调用 · 尚需宿主核验</div>
    <div class="mono sheet">{{ JSON.stringify(payload, null, 2) }}</div>
    <div class="knobs">
      <label class="lab-check"><input type="checkbox" v-model="current" />目标仍为第 3 版</label>
      <template v-if="mode === 1">
        <label class="lab-check"
          ><input type="checkbox" v-model="canWrite" />执行者具备创建工单的权限</label
        >
        <label class="lab-check"
          ><input type="checkbox" v-model="approved" />批准人确认 D9 第 3 版</label
        >
      </template>
    </div>
    <div class="lab-feedback" role="status">
      <b>{{ reason || (sent ? '已提交请求 41' : '允许发送请求 41') }}</b>
      <div v-if="outcome">{{ outcome.message }}</div>
      <div v-else-if="sent">从下方选择一份回执交给宿主。</div>
    </div>
    <div class="lab-buttons">
      <button type="button" class="lab-main" :disabled="!!reason || sent" @click="sent = true">
        发送请求
      </button>
      <button type="button" :disabled="!sent" @click="clear">重新试验</button>
    </div>
    <div v-if="sent" class="lab-buttons">
      <button
        type="button"
        v-for="(r, i) in replies"
        :key="i"
        :disabled="outcome?.matched"
        @click="reply = i"
      >
        {{ r.id }} · {{ r.failed ? '工具失败' : '返回成功' }}
      </button>
    </div>
  </BookLab>
</template>
