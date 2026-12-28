<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { initialReview, review, type Edit } from './runtime'
const state = ref(initialReview())
const online = ref(false)
const pending = computed(() => state.value.base !== undefined)
function act(event: Edit) {
  if (!online.value && ['send', 'update', 'old'].includes(event)) return
  state.value = review(state.value, event)
}
function reset() {
  state.value = initialReview()
  online.value = false
}
</script>
<template>
  <BookLab
    class="revision-lab"
    title="实验 16.1　离线撤回与快照冲突"
    note="撤回只解除证据 E2 与判断的关联，原文不变。页面内模拟两个版本和一次修订，重新加载会清空。切换在线后可手动控制到达顺序。"
    @reset="reset"
  >
    <label class="lab-check"
      ><input type="checkbox" v-model="online" />连接服务端 · 当前{{
        online ? '在线' : '离线'
      }}</label
    >
    <div class="sheet">
      <div class="lab-row">
        <b>会议草稿</b><span>服务端 v{{ state.revision }}</span>
      </div>
      <div class="quote">E2　“周宁可以考虑接手测试报告。”</div>
      <div class="finding">
        <div class="muted">本机显示的负责人</div>
        <strong v-if="state.supported && !pending">周宁 · 引用 E2</strong>
        <strong v-else>待确认 · 缺少有效指派</strong>
      </div>
      <div class="muted">服务端关联　{{ state.supported ? '仍引用 E2' : '已解除' }}</div>
      <div class="lab-buttons">
        <button
          v-if="!pending"
          type="button"
          :disabled="!state.supported"
          class="lab-main"
          @click="act('remove')"
        >
          撤回 E2
        </button>
        <template v-else>
          <button type="button" @click="act('undo')">放弃本机变更</button>
          <button v-if="state.conflict" type="button" class="lab-main" @click="act('rebase')">
            确认按新版重提
          </button>
          <button v-else type="button" class="lab-main" :disabled="!online" @click="act('send')">
            提交 C1
          </button>
        </template>
      </div>
    </div>
    <div class="lab-buttons">
      <button type="button" :disabled="!online" @click="act('old')">接收旧报告 v6</button>
      <button type="button" :disabled="!online || state.revision >= 8" @click="act('update')">
        接收后台更新 v8
      </button>
    </div>
    <div class="lab-feedback" role="status">
      <b>{{
        pending
          ? state.conflict
            ? '待解决冲突'
            : '待提交 · 基于 v' + state.base
          : state.supported
            ? '无待提交操作'
            : '已同步'
      }}</b>
      <div>{{ state.notice }}</div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.revision-lab {
  .quote {
    font-size: 14px;
    border-left: 3px solid var(--blue);
    padding: 4px 10px;
    color: var(--dim);
  }
  .finding {
    margin-top: 14px;
    padding: 12px;
    background: var(--tint);
    border-radius: 10px;
    margin-bottom: 6px;
  }
}
</style>
