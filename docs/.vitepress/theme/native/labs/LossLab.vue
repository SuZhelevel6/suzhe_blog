<script setup lang="ts">
import { computed, ref } from 'vue'
import BookLab from './BookLab.vue'
import ChoiceStrip from '../../labs/ChoiceStrip.vue'
import { binaryStep } from './foundation'
const percent = ref(10)
const label = ref(0)
const rate = ref(1)
const y = computed(() => 1 - label.value)
const update = computed(() => binaryStep(percent.value / 100, y.value, rate.value))
const path = computed(() =>
  Array.from({ length: 99 }, (_, i) => {
    const x = (i + 1) / 100
    return (i === 0 ? 'M' : 'L') + x * 100 + ' ' + (100 - 20 * binaryStep(x, y.value, 0).loss)
  }).join(' '),
)
const after = computed(() => binaryStep(update.value.next, y.value, 0))
function reset() {
  percent.value = 10
  label.value = 0
  rate.value = 1
}
</script>
<template>
  <BookLab
    class="loss-lab"
    title="实验 5.1　交叉熵与一步梯度下降"
    note="词表仅有 A、B，B 的分数固定为零。曲线横轴为 A 的概率，纵轴为以自然对数计算的损失。更新的是 A 的分数。"
    @reset="reset"
  >
    <ChoiceStrip label="目标词元" :items="['目标为 A', '目标为 B']" v-model="label" />
    <div class="knobs">
      <label class="lab-range"
        >A 的概率<input type="range" min="1" max="99" step="1" v-model.number="percent" /><output
          >{{ percent }}%</output
        ></label
      >
      <label class="lab-range"
        >学习率<input type="range" min="0" max="3" step="0.1" v-model.number="rate" /><output>{{
          rate.toFixed(1)
        }}</output></label
      >
    </div>
    <div class="plot" role="img" aria-label="负对数损失曲线，圆点为更新前，方点为更新后">
      <span
        v-for="n in [0, 1, 2, 3, 4, 5]"
        :key="n"
        class="tick"
        :style="{ bottom: n * 20 + '%' }"
        >{{ n }}</span
      >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path
          v-for="n in [20, 40, 60, 80, 100]"
          :key="n"
          :d="'M0 ' + n + 'H100'"
          stroke="var(--rule)"
        />
        <path :d="path" stroke="var(--blue)" stroke-width="2.3" />
      </svg>
      <i :style="{ left: percent + '%', bottom: update.loss * 20 + '%' }" />
      <i class="after" :style="{ left: update.next * 100 + '%', bottom: after.loss * 20 + '%' }" />
      <div class="axis"><span>0</span><span>0.5</span><span>1.0</span></div>
    </div>
    <div class="duo">
      <div class="sheet">
        <b class="accent">● 更新前</b>
        <div>P(A) = {{ (percent / 100).toFixed(4) }}</div>
        <div>损失 {{ update.loss.toFixed(4) }}</div>
      </div>
      <div class="sheet">
        <b class="ok">■ 更新后</b>
        <div>P(A) = {{ update.next.toFixed(4) }}</div>
        <div>损失 {{ after.loss.toFixed(4) }}</div>
      </div>
    </div>
    <div class="lab-feedback" role="status">
      <b>分数梯度 {{ update.gradient.toFixed(4) }}</b>
      <div>
        新分数 = {{ update.score.toFixed(4) }} − {{ rate.toFixed(1) }} × ({{
          update.gradient.toFixed(4)
        }}) ≈ {{ update.nextScore.toFixed(4) }}
      </div>
      <div>
        {{
          !rate
            ? '学习率为零，参数没有变化。'
            : y
              ? '梯度为负，减去它会提高 A 的分数。'
              : '梯度为正，降低 A 的分数会提高 B 的概率。'
        }}
      </div>
    </div>
  </BookLab>
</template>
<style scoped lang="scss">
.loss-lab .plot {
  margin: 22px 10px 40px 26px;
  position: relative;
  height: 152px;
  font-size: 12px;
  color: var(--dim);
  border-left: 1px solid var(--rim);
  svg {
    width: 100%;
    height: 100%;
    fill: none;
    path {
      vector-effect: non-scaling-stroke;
    }
  }
  .tick {
    position: absolute;
    right: calc(100% + 8px);
    transform: translateY(50%);
  }
  .axis {
    display: flex;
    justify-content: space-between;
    position: absolute;
    inset: calc(100% + 4px) 0 auto;
  }
  i {
    position: absolute;
    transform: translate(-50%, 50%);
    border-radius: 50%;
    width: 14px;
    height: 14px;
    background: var(--blue);
    box-shadow: 0 0 0 2px var(--panel);
  }
  i.after {
    background: var(--good);
    border-radius: 1px;
    width: 9px;
    height: 9px;
  }
}
</style>
