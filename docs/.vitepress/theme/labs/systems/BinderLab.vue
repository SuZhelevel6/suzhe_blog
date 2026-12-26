<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from '../LabFrame.vue'
import ChoiceStrip from '../ChoiceStrip.vue'
import Playback from '../Playback.vue'
const stage = ref(0)
const bytes = ref(64)
const mode = ref(0)
const player = ref<InstanceType<typeof Playback>>()
const steps = computed(() => [
  ['准备请求', '进程 A 的代理将参数写入 Parcel。进程 B 已通过驱动建立接收映射。'],
  ['请求拷贝', '驱动把请求数据从 A 的用户空间拷贝到 B 映射的接收缓冲区。A 不能直接写 B 的地址。'],
  [
    '服务端处理',
    mode.value
      ? 'B 的 Binder 线程收到单向请求。A 不需要等待业务结果。'
      : 'B 从映射区读取请求。同步调用方 A 仍在等待返回。',
  ],
  ...(mode.value
    ? [['单向调用结束', '这里没有业务回复。单向调用仍有提交事务的开销。']]
    : [
        ['回复拷贝', '驱动把 16 字节的回复拷贝到 A 的接收缓冲区。这是反方向的另一次传输。'],
        ['调用返回', 'A 从自己的映射区读取返回值。请求和回复各传输一次。'],
      ]),
])
const reply = computed(() => !mode.value && stage.value >= 3)
const copies = computed(() => Number(stage.value >= 1) + Number(reply.value))
function change(v: number) {
  player.value?.stop()
  mode.value = v
  stage.value = 0
}
function reset() {
  change(0)
  bytes.value = 64
}
</script>
<template>
  <LabFrame
    class="binder-lab"
    title="一次 Binder 调用，拷贝了几次？"
    note="只统计跨进程传递普通数据时的有效载荷拷贝。忽略序列化、元数据、文件描述符等额外开销。"
  >
    <template #actions>
      <button type="button" @click="reset">重置</button>
    </template>
    <ChoiceStrip
      :model-value="mode"
      @update:model-value="change"
      label="调用类型"
      :items="['同步调用', '单向调用']"
    />
    <div class="lab-grid binder-grid" :class="{ reverse: reply, sent: stage > 0 }">
      <div class="endpoints">
        <div
          v-for="(name, i) in ['进程 A', '进程 B']"
          :key="name"
          :class="{ recipient: reply ? i === 0 : i === 1 }"
        >
          <b>{{ name }}</b>
          <span>{{ (reply ? i === 0 : i === 1) ? '接收映射区' : '发送区' }}</span>
          <small>{{
            (reply ? i === 0 : i === 1) && stage === 0 ? '等待读入' : (reply ? 16 : bytes) + ' B'
          }}</small>
        </div>
      </div>
      <svg viewBox="0 0 320 64" preserveAspectRatio="none" aria-hidden="true">
        <path d="M72 1v44h176V1" class="route" />
        <path :d="reply ? 'M66 10l6-8 6 8' : 'M242 10l6-8 6 8'" class="arrow" />
        <circle
          r="6"
          cx="72"
          :cy="stage === 0 ? 6 : 45"
          :style="{ transform: 'translateX(' + (stage === 0 || reply ? 0 : 176) + 'px)' }"
        />
      </svg>
      <div class="driver">Binder 驱动 · {{ reply ? '回复 B → A' : '请求 A → B' }}</div>
    </div>
    <label class="lab-range"
      >请求大小<input
        type="range"
        min="16"
        max="512"
        step="16"
        v-model.number="bytes"
        aria-label="请求大小"
      /><output>{{ bytes }} B</output></label
    >
    <div class="lab-metrics">
      <div>
        载荷拷贝<b>{{ copies }} 次</b>
      </div>
      <div>
        累计传输<b>{{ stage > 0 ? bytes + Number(reply) * 16 : 0 }} B</b>
      </div>
      <div>
        当前步骤<b>{{ stage + 1 }} / {{ steps.length }}</b>
      </div>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <b>{{ steps[stage][0] }}。</b>{{ steps[stage][1] }}
    </div>
    <Playback ref="player" v-model="stage" :count="steps.length" />
  </LabFrame>
</template>
<style lang="scss" scoped>
.binder-grid {
  margin: 14px 0;
  padding: 20px 4% 14px;
  text-align: center;
  .endpoints {
    display: flex;
    justify-content: space-between;
  }
  .endpoints > div {
    border: 1px solid var(--edge);
    padding: 10px 4px;
    width: 45%;
    display: grid;
    gap: 2px;
    border-radius: 12px;
    background: var(--bg);
    font-size: 14px;
    span {
      font-size: 12px;
      color: var(--dim);
    }
    &.recipient {
      border: 1.5px dashed var(--azure);
    }
    small {
      font-size: 13px;
    }
  }
  &.sent .recipient {
    background: var(--frost);
    color: var(--blue);
  }
  svg {
    width: 100%;
    display: block;
    height: clamp(46px, 15cqi, 100px);
    transform: scaleX(1);
  }
  path {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
    stroke-linejoin: round;
  }
  .route {
    stroke-dasharray: 5 4;
  }
  circle {
    fill: var(--accent);
    transition: transform 0.45s var(--ease-out);
  }
  .driver {
    font-size: 13px;
    color: var(--accent);
    font-weight: 600;
  }
}
</style>
