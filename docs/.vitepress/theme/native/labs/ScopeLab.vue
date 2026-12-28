<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { filterScope, identities } from './runtime'
const identity = ref(0)
const share = ref(false)
const revoked = ref(false)
const docs = computed(() => filterScope(identity.value, revoked.value, share.value))
function reset() {
  identity.value = 0
  share.value = false
  revoked.value = false
}
</script>
<template>
  <BookLab
    title="实验 17.1　按身份过滤知识库"
    note="使用四条完全虚构的材料演示授权谓词，全部数据均在浏览器里。真实系统应在可信服务端执行隔离。本实验不会访问真实资料或对外分享。"
    @reset="reset"
  >
    <label class="field"
      >模拟身份
      <select v-model.number="identity">
        <option v-for="(who, i) in identities" :value="i" :key="who.name">{{ who.name }}</option>
      </select>
    </label>
    <div class="knobs">
      <label class="lab-check"><input type="checkbox" v-model="share" />用途改为制作对外摘要</label>
      <label class="lab-check"
        ><input type="checkbox" v-model="revoked" />撤销当前身份的项目访问权</label
      >
    </div>
    <div class="sheet">
      <div class="logline">
        <b>范围</b
        ><span
          >{{ identities[identity].org }} · {{ identities[identity].project }} ·
          {{ identities[identity].role }}</span
        >
      </div>
      <div class="logline">
        <b>政策</b
        ><span>{{
          share
            ? '仅负责人可选择所在项目的普通资料制作摘要，实际发送另需批准。'
            : '成员可读项目普通资料，负责人还可读内部复核资料。'
        }}</span>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b>可进入本次输入的资料　{{ docs.length }} 份</b>
      <div v-for="doc in docs" :key="doc.id" class="logline">
        <span>{{ doc.id }}</span
        >{{ doc.content }}
      </div>
      <div v-if="!docs.length">没有可用于当前请求的资料，停止生成。</div>
      <div class="hint">
        审计摘要 · 用途 {{ share ? '外发准备' : '内部查询' }} ·
        {{ revoked ? '资格已撤销' : docs.length ? '允许读取筛选结果' : '用途不允许' }} · 策略 v1
      </div>
    </div>
  </BookLab>
</template>
