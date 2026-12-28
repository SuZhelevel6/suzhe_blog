<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { newer, previous, correction, removal, memoryInput, type MemoryRecord } from './context'
const record = ref<MemoryRecord>()
const session = ref(0)
const read = ref(false)
const log = ref('尚未保存跨会话记录。')
const info = computed(() =>
  memoryInput(record.value, session.value === 0, session.value !== 2, read.value),
)
function save(change: MemoryRecord) {
  const old = record.value
  record.value = newer(old, change)
  log.value =
    record.value === old
      ? '忽略 v' + change.revision + '。版本不新于当前记录。'
      : change.value
        ? '写入 v' + change.revision + '，可按青禾项目读取。'
        : '登记 v3 撤销标记，阻止旧版本复活。'
}
function reset() {
  record.value = undefined
  session.value = 0
  read.value = false
  log.value = '尚未保存跨会话记录。'
}
</script>
<template>
  <BookLab
    class="memory-lab"
    title="实验 10.1　更正信息的生命周期"
    note="三个视图共用一个页面内的模拟存储，刷新即清空。操作按钮代表青禾项目独立的存储事件。撤销只影响这条外部记录，不删除原对话。"
    @reset="reset"
  >
    <div class="sheet">
      <b>青禾项目 · 会议时间</b>
      <div>原对话中的更正为“周会改到周四 14:00”。</div>
      <div class="lab-buttons">
        <button type="button" @click="save(previous)">回放 v1 旧值</button>
        <button type="button" class="lab-main" @click="save(correction)">保存 v2 更正</button>
        <button type="button" @click="save(removal)">撤销 v3</button>
      </div>
      <div class="lab-row">
        存储状态
        <strong>{{
          record ? 'v' + record.revision + ' · ' + (record.value || '已撤销') : '空'
        }}</strong>
      </div>
      <div class="muted" role="status">{{ log }}</div>
    </div>
    <div class="hint">选择本次请求</div>
    <ChoiceStrip
      label="会话范围"
      :items="['青禾原对话', '青禾新对话', '其他项目']"
      v-model="session"
    />
    <label class="lab-check"><input type="checkbox" v-model="read" />读取当前项目的会议时间</label>
    <div class="sheet">
      <div class="logline">
        <span>历史消息</span><span>{{ info.local || '无相关历史' }}</span>
      </div>
      <div class="logline">
        <span>外部记录</span
        ><span>{{
          !read ? '未读取' : session === 2 ? '没有同项目的匹配记录' : info.retrieved || '无有效记录'
        }}</span>
      </div>
      <div class="logline"><span>用户请求</span><span>本项目每周何时开会？</span></div>
    </div>
    <div class="lab-feedback" role="status">
      <b>{{ info.effective ? '可供参考的时间为 ' + info.effective : '本次输入没有可用时间' }}</b>
      <div v-if="info.conflict">
        原对话有明确更新，旧的 v1 仅作冲突提示。本例按已知的修订顺序处理。
      </div>
      <div v-else>
        {{
          session === 2
            ? '青禾的记录不能用于当前项目。'
            : '模型参数未更新。可见范围由历史选择与存储读取共同决定。'
        }}
      </div>
    </div>
  </BookLab>
</template>
