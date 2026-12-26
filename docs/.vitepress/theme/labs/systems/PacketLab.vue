<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from '../LabFrame.vue'
import ChoiceStrip from '../ChoiceStrip.vue'
import { fields, hex, packet } from './models'

const variant = ref(0)
const offset = ref(1)
const bytes = computed(() => packet(variant.value))
const header = computed(() => fields(bytes.value))
const windowStart = computed(() => Math.floor(offset.value / 16) * 16)
const visible = computed(() =>
  Array.from(bytes.value.slice(windowStart.value, windowStart.value + 16)),
)
const bits = computed(() => bytes.value[offset.value].toString(2).padStart(8, '0'))
function area(i: number) {
  return i < 4 ? 'head' : i < header.value.payload ? 'adapt' : 'payload'
}
function meaning(i: number) {
  const h = header.value
  if (i === 0) return '同步字节 0x47。连续检查多个相隔 188 字节的位置，能减少误判包起点的机会。'
  if (i === 1)
    return (
      '最高三位依次为错误指示、载荷单元起始指示和优先级。当前 PUSI 为 ' +
      h.pusi +
      '，低五位属于 PID。'
    )
  if (i === 2) return '这里是 PID 的低八位，与上一个字节的低五位合成 13 位 PID。'
  if (i === 3)
    return '高两位表示加扰控制，接着两位是适配字段控制（AFC），低四位是连续计数器（CC）。'
  if (area(i) === 'adapt') {
    if (i === 4) return '适配字段长度是 ' + bytes.value[4] + ' 字节，不包含长度字节本身。'
    if (i === 5) return '适配字段的标志字节。这个样本没有附加的时钟或扩展字段。'
    return '适配字段中的填充字节。这里的 0xFF 不属于有效载荷。'
  }
  if (variant.value === 0 && i < 7) return '载荷从偏移 4 开始，00 00 01 是示例中的 PES 起始码前缀。'
  if (variant.value === 0 && i === 7) return '0xE0 是这个示例的 PES 视频流标识。'
  return (
    '这是有效载荷的第 ' +
    (i - h.payload + 1) +
    ' 个字节。载荷具体含义还需要结合 PID 和上层格式判断。'
  )
}
function choose(i: number) {
  variant.value = i
  offset.value = i === 0 ? 1 : 4
}
</script>
<template>
  <LabFrame
    title="拆开一个 188 字节的 TS 包"
    class="packet-lab"
    note="三个独立的合成样本。偏移从 0 开始，数字格使用十六进制，载荷内容仅供观察包结构。"
  >
    <ChoiceStrip
      :model-value="variant"
      @update:model-value="choose"
      label="包结构"
      :items="['含载荷', '适配与载荷', '仅适配']"
    />
    <div class="lab-metrics">
      <div>
        PID<b>0x{{ hex(header.pid).padStart(4, '0') }}</b>
      </div>
      <div>
        AFC / CC<b>{{ header.afc }} / {{ header.counter }}</b>
      </div>
      <div>
        载荷<b>{{ 188 - header.payload }} B</b>
      </div>
    </div>
    <div class="packet-regions">
      <button class="head" @click="offset = 0">包头 · 4</button>
      <button class="adapt" v-if="header.payload > 4" @click="offset = 4">
        适配 · {{ header.payload - 4 }}
      </button>
      <button class="payload" v-if="header.payload < 188" @click="offset = header.payload">
        载荷 · {{ 188 - header.payload }}
      </button>
    </div>
    <div class="packet-bytes">
      <button
        v-for="(value, i) in visible"
        :key="windowStart + i"
        :class="area(windowStart + i)"
        :aria-label="'字节 ' + (windowStart + i) + '，0x' + hex(value)"
        :aria-pressed="offset === windowStart + i"
        @click="offset = windowStart + i"
      >
        {{ hex(value) }}
      </button>
    </div>
    <div class="packet-offset">
      <button :disabled="offset === 0" aria-label="上一个字节" @click="offset--">←</button>
      <input type="range" min="0" max="187" aria-label="字节偏移" v-model.number="offset" />
      <button :disabled="offset === 187" aria-label="下一个字节" @click="offset++">→</button>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <b
        >偏移 {{ offset }} · 0x{{ hex(bytes[offset]) }} · {{ bits.slice(0, 4) }}
        {{ bits.slice(4) }}</b
      >
      <div>{{ meaning(offset) }}</div>
    </div>
  </LabFrame>
</template>
<style lang="scss" scoped>
.packet-regions,
.packet-bytes,
.packet-offset {
  display: grid;
  gap: 5px;
  margin-top: 12px;
  font-size: 13px;
  button {
    padding: 5px 2px;
    font-size: 14px;
    border-radius: 7px;
  }
  button[aria-pressed='true'] {
    color: var(--bg);
    background: var(--blue);
    font-weight: 700;
  }
  .head {
    background: var(--tint);
    color: var(--blue);
  }
  .adapt {
    background: color-mix(in srgb, var(--caution) 12%, var(--panel));
    color: var(--caution);
  }
  .payload {
    background: color-mix(in srgb, var(--good) 10%, var(--panel));
    color: var(--good);
  }
}
.packet-regions {
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  button {
    font-size: 13px;
  }
}
.packet-bytes {
  grid-template-columns: repeat(8, 1fr);
}
.packet-offset {
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
  button {
    background: var(--panel);
    font-size: 18px;
    color: var(--blue);
  }
}
@container lab (max-width:390px) {
  .packet-bytes {
    grid-template-columns: repeat(4, 1fr);
  }
  .packet-regions button {
    font-size: 12px;
  }
}
</style>
