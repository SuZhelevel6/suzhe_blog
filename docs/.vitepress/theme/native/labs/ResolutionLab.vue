<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { raster, recognise, type Digit } from './foundation'
const level = ref(1)
const focus = ref(0)
const crop = ref(false)
const table: Digit[] = ['8', '4', '1', '6']
const batch = computed(() =>
  table.map((x, i) => recognise(x, crop.value && focus.value === i ? 0 : level.value)),
)
const item = computed(() => batch.value[focus.value])
function reset() {
  level.value = 1
  focus.value = 0
  crop.value = false
}
</script>
<template>
  <BookLab
    class="resolution-lab"
    title="实验 7.1　表格分辨率与数字歧义"
    note="合成 4 × 6 点阵。对每个采样块求平均，至少一半为墨点就置 1。对十个模板使用相同变换再精确匹配。仅模拟视觉信息损失，不调用 OCR 服务。"
    @reset="reset"
  >
    <ChoiceStrip label="单格分辨率" v-model="level" :items="['4 × 6', '2 × 3', '1 × 2']" />
    <div class="table-grid">
      <small>原表</small><small>甲列</small><small>乙列</small>
      <template v-for="line in [0, 1]" :key="line">
        <span>{{ line + 1 }} 行</span>
        <button
          type="button"
          v-for="i in [2 * line, 2 * line + 1]"
          :key="i"
          :aria-pressed="focus === i"
          :aria-label="line + 1 + ' 行' + '甲乙'[i % 2] + '列，原值 ' + table[i]"
          @click="focus = i"
        >
          <span>{{ table[i] }}</span
          ><small :class="batch[i].candidates.length === 1 ? 'ok' : 'warn'">{{
            batch[i].candidates.length === 1 ? '唯一' : batch[i].candidates.length + ' 种'
          }}</small>
        </button>
      </template>
    </div>
    <label class="lab-check"
      ><input type="checkbox" v-model="crop" />从原图补取选中单元格的高清裁剪</label
    >
    <div class="pixels sheet">
      <div class="sprite" :style="{ '--cols': 4 }">
        <i v-for="(p, i) in raster(table[focus], 0).pixels" :key="i" :class="{ ink: p }" />
      </div>
      <span>→</span>
      <div class="sprite" :style="{ '--cols': item.cols }">
        <i v-for="(p, i) in item.pixels" :key="i" :class="{ ink: p }" />
      </div>
      <span>原始点阵</span><span></span><span>{{ item.cols }} × {{ item.rows }} 采样</span>
    </div>
    <div class="lab-feedback" role="status">
      <b>原值 {{ table[focus] }} · 候选 {{ item.candidates.join('、') }}</b>
      <div>
        全表共使用 {{ batch.reduce((a, x) => a + x.pixels.length, 0) }} 个采样点，{{
          batch.filter((x) => x.candidates.length === 1).length
        }}
        / 4 个单元格有唯一匹配。
      </div>
      <div v-if="item.candidates.length > 1">
        这些模板在当前采样下完全相同。仅放大右图无法还原已经丢失的差异。
      </div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.resolution-lab {
  .table-grid,
  .pixels {
    display: grid;
    align-items: center;
    text-align: center;
    gap: 5px;
    margin-top: 14px;
  }
  .table-grid {
    grid-template-columns: auto 1fr 1fr;
    button {
      display: flex;
      justify-content: center;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      background: var(--panel);
      span {
        font-size: 19px;
      }
      &[aria-pressed='true'] {
        box-shadow: inset 0 0 0 2px var(--blue);
      }
    }
  }
  .pixels {
    grid-template-columns: 1fr auto 1fr;
    color: var(--dim);
    font-size: 13px;
  }
  .sprite {
    display: grid;
    grid-template-columns: repeat(var(--cols), 1fr);
    gap: 2px;
    width: min(78px, 100%);
    aspect-ratio: 2/3;
    margin: auto;
    i {
      background: var(--soft);
      &.ink {
        background: var(--blue);
      }
    }
  }
}
</style>
