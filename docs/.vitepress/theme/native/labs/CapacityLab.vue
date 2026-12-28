<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { capacity } from './runtime'
const mode = ref(0)
const heads = ref(0)
const input = ref(7168)
const batch = ref(8)
const limit = ref(24)
const result = computed(() =>
  capacity([16, 8, 4][mode.value], [8, 32][heads.value], input.value, batch.value, limit.value),
)
const scale = computed(() => Math.max(limit.value, result.value.total))
function reset() {
  mode.value = 0
  heads.value = 0
  input.value = 7168
  batch.value = 8
  limit.value = 24
}
</script>
<template>
  <BookLab
    title="实验 19.1　权重与 KV 缓存容量"
    note="7 × 10⁹ 个参数，32 层，头宽 128，KV 元素固定为 2 字节，每路预留 1,024 个输出位置。运行时假设占 3 GiB。不计量化元数据、分页和共享，结果是教学估算。"
    @reset="reset"
  >
    <div class="hint">权重精度</div>
    <ChoiceStrip label="权重精度" :items="['16 位', '8 位', '4 位']" v-model="mode" />
    <div class="hint">键值头数</div>
    <ChoiceStrip label="键值头" :items="['8 个 KV 头', '32 个 KV 头']" v-model="heads" />
    <div class="knobs">
      <label class="lab-range"
        >每路输入长度<input
          type="range"
          min="1024"
          max="16384"
          step="1024"
          v-model.number="input"
        /><output>{{ input }}</output></label
      >
      <label class="lab-range"
        >并发请求<input type="range" min="1" max="32" v-model.number="batch" /><output
          >{{ batch }} 路</output
        ></label
      >
      <label class="lab-range"
        >设备显存<input type="range" min="8" max="80" step="8" v-model.number="limit" /><output
          >{{ limit }} GiB</output
        ></label
      >
    </div>
    <div class="sheet">
      <div class="lab-row">
        <span>估计占用</span><b>{{ result.total.toFixed(2) }} / {{ limit }} GiB</b>
      </div>
      <div class="meter">
        <i :style="{ width: (100 * result.weights) / scale + '%' }" /><i
          class="positive"
          :style="{ width: (100 * result.cache) / scale + '%' }"
        /><i class="negative" :style="{ width: (100 * result.runtime) / scale + '%' }" />
      </div>
      <div class="lab-row">
        <span class="accent">权重 {{ result.weights.toFixed(2) }}</span>
        <span class="ok">缓存 {{ result.cache.toFixed(2) }}</span>
        <span class="warn">其他 {{ result.runtime }}</span>
      </div>
      <div class="muted">设备容量 {{ limit }} GiB</div>
      <div class="meter">
        <i :style="{ width: (100 * limit) / scale + '%', background: 'var(--dim)' }" />
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b
        >{{ result.total > limit ? '超出' : '剩余' }}
        {{ Math.abs(result.total - limit).toFixed(2) }} GiB · 估算上限 {{ result.fits }} 路</b
      >
      <div>
        单个缓存位置 {{ result.kvPerPosition / 1024 }} KiB，每路共
        {{ input + result.outputReserve }} 个位置，合计 {{ result.perRequest.toFixed(3) }} GiB。
      </div>
      <div>实际并发上限还需用延迟、峰值内存和吞吐压测验证。</div>
    </div>
  </BookLab>
</template>
