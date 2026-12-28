<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { policies, comparePlans } from './design'
const scenario = ref(1)
const errors = ref(10)
const caught = ref(75)
const allowed = ref(true)
const policy = computed(() => policies[scenario.value])
const plan = computed(() =>
  comparePlans(errors.value, policy.value.loss, caught.value, allowed.value, policy.value.approval),
)
const span = computed(() => Math.max(plan.value.review, plan.value.direct))
function reset() {
  scenario.value = 1
  errors.value = 10
  caught.value = 75
  allowed.value = true
}
</script>
<template>
  <BookLab
    title="实验 2.1　执行权与复核成本"
    note="每批 100 次独立操作。一次复核耗费 2 个代价单位，假定它不引入新错误。场景与数值均为教学假设。"
    @reset="reset"
  >
    <ChoiceStrip label="操作" :items="policies.map((x) => x.name)" v-model="scenario" />
    <div class="hint">
      一次错误的代价为 {{ policy.loss }} 单位 ·
      {{ policy.approval ? '外发前强制复核' : '允许按代价选择' }}
    </div>
    <div class="knobs">
      <label class="lab-range"
        >每百次错误数<input type="range" min="0" max="40" v-model.number="errors" /><output
          >{{ errors }} 次</output
        ></label
      >
      <label class="lab-range"
        >复核拦截率<input type="range" min="0" max="100" step="5" v-model.number="caught" /><output
          >{{ caught }}%</output
        ></label
      >
      <label class="lab-check"
        ><input type="checkbox" v-model="allowed" />执行者具备该操作权限</label
      >
    </div>
    <div class="sheet">
      <div class="lab-row">
        <span>直接执行</span><b>{{ plan.direct }} 单位</b>
      </div>
      <div class="meter">
        <i class="negative" :style="{ width: (100 * plan.direct) / span + '%' }" />
      </div>
      <div class="lab-row">
        <span>逐项复核</span><b>{{ Number(plan.review.toFixed(2)) }} 单位</b>
      </div>
      <div class="meter">
        <i :style="{ width: (100 * plan.check) / span + '%' }" /><i
          class="negative"
          :style="{ width: (100 * plan.residual) / span + '%' }"
        />
      </div>
      <div class="hint">
        <span class="accent">复核 {{ plan.check }}</span> ＋
        <span class="warn">残余损失 {{ Number(plan.residual.toFixed(2)) }}</span>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b>{{ plan.recommendation }}</b>
      <div v-if="!allowed">两条执行路径都不可用。复核意见不能替代资源授权。</div>
      <div v-else-if="policy.approval">
        直接执行的成本仅供比较。复核者未作决定前，应用只保留草稿。
      </div>
      <div v-else>
        每百次预计拦截 {{ Number(((errors * caught) / 100).toFixed(2)) }} 次错误。复核使总期望代价{{
          plan.direct >= plan.review ? '减少' : '增加'
        }}
        {{ Number(Math.abs(plan.direct - plan.review).toFixed(2)) }} 单位。
      </div>
    </div>
  </BookLab>
</template>
