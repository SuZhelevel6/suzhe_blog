<script setup lang="ts">
import { computed, ref, onBeforeUnmount, shallowRef, watch } from 'vue'
import { withBase } from 'vitepress'
import MotionFrame from './MotionFrame.vue'
import { useStage } from './playhead'
import { tailProjection } from './project'

const frames = [65, 144, 194, 314, 386, 420, 470, 577, 578, 662, 747, 770, 775, 795, 860, 919]
const frame = ref(11),
  tap = ref(5),
  area = ref<HTMLElement>()
const data = shallowRef<DataView>()
const attempt = ref(false),
  failed = ref(false)
const { active } = useStage(area)
const file = withBase('/ai-video/probe.bin')
let controller: AbortController | undefined
async function read() {
  failed.value = false
  attempt.value = true
  controller = new AbortController()
  try {
    const response = await fetch(file, { signal: controller.signal })
    if (!response.ok) throw Error()
    const bytes = await response.arrayBuffer()
    if (bytes.byteLength !== frames.length * 10 * 320) throw Error()
    data.value = new DataView(bytes)
  } catch {
    failed.value = true
  }
}
watch(active, (value) => {
  if (value && !attempt.value) void read()
})
onBeforeUnmount(() => controller?.abort())
const position = computed(
  () => ((frame.value % 4) / 3) * 100 + '% ' + (Math.floor(frame.value / 4) / 3) * 100 + '%',
)
function field(offset: number, j = tap.value) {
  return data.value!.getFloat32((10 * frame.value + j) * 320 + offset * 4, true)
}
const val = (n: number) => field(n).toFixed(4)
const showTip = ref(true)
const tip = computed(() => (data.value ? tailProjection(field) : undefined))
const branch = computed(() => {
  if (!data.value) return ''
  const scene = field(9)
  return scene === 6 ? 'credits()' : scene === 4 ? 'eyeWorld()' : 'rayColor()'
})
const mark = computed(() => {
  const f = frames[frame.value]
  if (f === 194 || f === 386 || f === 578 || f === 662)
    return '切点。前五次采样原本越过了场界，时间被截到本帧起点。'
  if (f === 577) return '鼠身已经关掉，黑洞仍由场景程序绘制。'
  if (f >= 841) return '这次走贴图分支，三维几何的可见标记不决定整幅画面。'
  if (f === 420) return '翻滚太快，快门比常规帧短。比较首尾两个采样时刻的间隔。'
  if (f >= 770) return '对比 F770、F775 和 F795。鼠身往前冲，尾扣的世界横坐标一直不变。'
  return '从第 1 次拖到第 10 次。小数帧决定同一次曝光里，物体和相机各自走了多远。'
})
function reset() {
  frame.value = 11
  tap.value = 5
  showTip.value = true
}
</script>
<template>
  <MotionFrame
    class="frame-probe"
    title="翻一翻终版的帧数据"
    task="选一张成片截图，检查它对应的 10 份输入。把 F577 和 F578 的第 1 次采样放在一起看，为什么后者恰好是整数？"
    note="截图固定在这一整帧。白圈按原相机重新投影尾扣原点，不考虑遮挡、溶解和景深。读数来自终版 sub.bin。实例关闭时不展示残留坐标。场景编号和镜头序号分开。"
    @reset="reset"
  >
    <div ref="area">
      <div class="scope">
        <div
          class="still"
          role="img"
          :aria-label="'终版第 ' + frames[frame] + ' 帧'"
          :style="{
            backgroundPosition: position,
            backgroundImage: attempt ? 'url(' + withBase('/ai-video/slices.webp') + ')' : undefined,
          }"
        >
          <i
            v-if="tip?.inside && showTip"
            :style="{ left: tip.left * 100 + '%', top: tip.top * 100 + '%' }"
          ></i>
        </div>
        <div class="marks" role="group" aria-label="成片采样帧">
          <button
            v-for="(f, i) in frames"
            :key="f"
            type="button"
            :aria-pressed="frame === i"
            @click="frame = i"
          >
            F{{ f }}
          </button>
        </div>
      </div>
      <template v-if="data">
        <label class="lab-check"
          ><input type="checkbox" v-model="showTip" />标出尾扣投影 ·
          {{
            tip?.inside
              ? '离左边 ' + (100 * tip.left).toFixed(2) + '%'
              : tip
                ? '在画外'
                : '模型已关'
          }}</label
        >
        <label class="lab-range"
          ><span>快门采样</span
          ><input
            aria-label="快门采样"
            type="range"
            v-model.number="tap"
            :min="0"
            :max="9"
            :aria-valuetext="'第 ' + (tap + 1) + ' 次'"
          /><output>{{ tap + 1 }} / 10</output></label
        >
        <div class="motion-status">
          <b>F{{ frames[frame] }}</b> <span>实际求值 {{ val(8) }}</span>
          <span>scene {{ field(9) }} → {{ branch }}</span>
        </div>
        <div class="readouts">
          <span
            >原文件偏移 <b>{{ (frames[frame] * 10 + tap) * 34816 }} B</b></span
          >
          <span
            >拟音采样起点 <b>{{ frames[frame] * 800 }}</b></span
          >
          <span
            >相机 X <b>{{ branch === 'rayColor()' ? val(0) : '不使用' }}</b></span
          >
          <span
            >鼠身根节点 X <b>{{ field(47) ? val(12) : '关闭' }}</b></span
          >
          <span
            >尾扣 X <b>{{ field(63) ? val(60) : '关闭' }}</b></span
          >
          <span
            >爪子 Y <b>{{ field(79) ? val(77) : '关闭' }}</b></span
          >
        </div>
        <div class="motion-hint">{{ mark }}</div>
      </template>
      <button v-else-if="failed" @click="read">读取失败，点此重试</button>
      <a :href="file" download="probe.bin">下载这 160 条记录 · 50 KiB</a>
    </div>
  </MotionFrame>
</template>
<style scoped lang="scss">
.scope {
  display: grid;
  grid-template-columns: 1.48fr 1fr;
  gap: 12px;
  align-items: center;
}
.still {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  background: var(--night) no-repeat;
  background-size: 400% 400%;
  aspect-ratio: 16/9;
  i {
    position: absolute;
    width: 6%;
    min-width: 16px;
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    border: 2px solid white;
    box-shadow:
      0 0 5px #0009,
      inset 0 0 4px #0008;
  }
}
.marks,
.readouts {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
}
.frame-probe .marks button {
  background: var(--panel);
  padding: 2px 0;
  border: 1px solid var(--edge);
  font-size: 13px;
  min-width: 0;
  &[aria-pressed='true'],
  &:hover {
    color: var(--blue);
    border-color: currentColor;
    background: var(--wash);
  }
}
.readouts {
  grid-template-columns: 1fr 1fr;
  column-gap: 20px;
  margin: 8px 3px;
  font-size: 13px;
  color: var(--dim);
  span {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 5px;
    flex-wrap: wrap;
  }
  b {
    font-weight: 600;
    color: var(--ink);
  }
}
.frame-probe a {
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}
@container motion (max-width:600px) {
  .scope {
    grid-template-columns: 1fr;
  }
  .readouts {
    grid-template-columns: 1fr;
  }
}
</style>
