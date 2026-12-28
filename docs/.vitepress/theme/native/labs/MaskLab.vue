<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import { attend, queries } from './foundation'
const row = ref(1)
const last = ref(2)
const causal = ref(true)
const rows = computed(() => attend(causal.value, last.value))
const selected = computed(() => rows.value[row.value])
function reset() {
  row.value = 1
  last.value = 2
  causal.value = true
}
</script>

<template>
  <BookLab
    class="mask-lab"
    title="实验 4.1　因果掩码与信息流"
    note="三行分别是三个查询位置，列为键的位置。数值为每行独立归一化后的注意力权重。Q 与 K 固定相同，仅改变 V₃ 的第一维。"
    @reset="reset"
  >
    <label class="lab-check"><input type="checkbox" v-model="causal" />启用因果掩码</label>
    <div class="attention-map">
      <small>查询 / 键</small>
      <span v-for="i in 3" :key="i">K{{ i }}</span>
      <button
        v-for="({ weights }, i) in rows"
        :key="i"
        type="button"
        :aria-pressed="row === i"
        @click="row = i"
      >
        <b>Q{{ i + 1 }}</b>
        <span
          v-for="(w, j) in weights"
          :key="j"
          :class="{ hiddenCell: !w }"
          :style="{ '--density': w * 46 + '%' }"
        >
          {{ w ? (w * 100).toFixed(1) + '%' : '遮挡' }}
        </span>
      </button>
    </div>
    <label class="lab-range"
      >V₃ 第一维<input type="range" min="0" max="10" v-model.number="last" /><output>{{
        last
      }}</output></label
    >
    <div class="sheet">
      <div class="muted">
        选中 Q{{ row + 1 }} = [{{ queries[row].join(', ') }}]，各项对输出的贡献
      </div>
      <div
        v-for="(v, i) in [
          [2, 0],
          [0, 4],
          [last, 4],
        ]"
        :key="i"
        class="contribution"
      >
        <span>{{ selected.weights[i].toFixed(4) }} × [{{ v.join(', ') }}]</span
        ><span>[{{ v.map((x) => (x * selected.weights[i]).toFixed(4)).join(', ') }}]</span>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b>输出 [{{ selected.output.map((n) => n.toFixed(4)).join(', ') }}]</b>
      <div>
        V₃ 第一维每增加 1，当前输出的第一维增加 {{ selected.weights[2].toFixed(4) }}。{{
          row < 2 && !causal ? '此时允许读取未来位置，不能用于普通自回归训练。' : ''
        }}
      </div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.mask-lab {
  .attention-map {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    text-align: center;
    align-items: center;
    gap: 4px;
    margin: 12px 0;
    button {
      display: grid;
      grid-template-columns: subgrid;
      grid-column: 1/-1;
      padding: 3px 0;
      align-items: center;
      &[aria-pressed='true'] {
        outline: 2px solid var(--blue);
        outline-offset: 0;
      }
      span {
        padding: 12px 0;
        border-radius: 6px;
        background: color-mix(in srgb, var(--azure) var(--density), var(--panel));
        color: var(--ink);
      }
      .hiddenCell {
        background: repeating-linear-gradient(135deg, transparent 0 4px, var(--rule) 4px 5px);
        color: var(--dim);
      }
    }
  }
  .contribution {
    display: flex;
    justify-content: space-between;
    gap: 2px 12px;
    flex-wrap: wrap;
    font-family: ui-monospace, monospace;
    font-size: 14px;
    margin-top: 8px;
  }
}
</style>
