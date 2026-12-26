<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import MotionFrame from './MotionFrame.vue'
import Transport from './Transport.vue'
import ChoiceStrip from '../ChoiceStrip.vue'
import { clamp } from './model'
import { useStage } from './playhead'

const shots = [
  {
    id: 'horn',
    name: '进圆号',
    start: 112,
    count: 60,
    at: 144,
    notes: [
      '首版在号口外也能看到下一场的蓝墙。第二版增添了盘管和活塞，并限定了看向下一场的射线。',
      '首版会在跳进圆号之前露出钟表。成片保留歌剧院的暖色，只有穿过号口才能看见齿轮。',
      '第二版已遮住舞台外的齿轮。成片把对焦距离从构图中心改为随鼠身变化。看第 133 帧的耳朵。',
    ],
    code: 'stage.mjs · frenchHorn()  /  light.metal · rayColor()',
  },
  {
    id: 'clock',
    name: '飞出表盘',
    start: 300,
    count: 96,
    at: 369,
    notes: [
      '看 F369，前两版都有一枚金色齿轮掠过眼睛。提高分辨率以后，它依然挡着脸。',
      'F369 有一枚齿轮压住眼睛。终版调整碎片飞行方向，同时改了取景宽度。看鼠脸，还要看上下边缘。',
      '终版让数字和表环分段飞出，并抬高了一枚擦过鼠脸的齿轮。对比第 370 帧。',
    ],
    code: 'time.mjs · needle()  /  escape.mjs · play()',
  },
  {
    id: 'flight',
    name: '星环翻身',
    start: 398,
    count: 48,
    at: 420,
    notes: [
      '首版每帧 2 次时间采样，第二版增加到 4 次。停在 F420，留意尾巴会不会分成几条。',
      '先让镜头跟住身体，再缩短快门、增加时间采样。盯着尾尖，看它还能不能跟得上老鼠。',
      '第二版每帧取 4 个时刻，终版取 10 个，快速翻滚时又缩短了曝光。注意红尾巴的重影。',
    ],
    code: 'universe.mjs · beyond()  /  film.mjs · shutter',
  },
  {
    id: 'exit',
    name: '回头',
    start: 820,
    count: 62,
    at: 858,
    notes: [
      '第一版是贴近地面的正面猫脸，画幅两侧仍能看到前爪。第二版换成了从地板向上看的近景。',
      '猫爪还在压尾巴。换一个低机位，让观众从老鼠的高度看到猫，和前一个镜头接起来。',
      '这里的构图在第二版就定下了。逐帧找差异时，把编码带来的锐度变化和机位变化分开。',
    ],
    code: 'eye.metal · eyeWorld()  /  F841 切换机位',
  },
]
const pairs = [
  [0, 1],
  [0, 2],
  [1, 2],
]
const labels = ['首版', '第二版', '终版']
const chosen = ref(0),
  pair = ref(1),
  mode = ref(0),
  split = ref(50)
const clip = computed(() => shots[chosen.value])
const frame = ref(clip.value.at - clip.value.start)
const left = ref<HTMLCanvasElement>(),
  right = ref<HTMLCanvasElement>(),
  video = ref<HTMLVideoElement>()
const area = ref<HTMLElement>(),
  playing = ref(false),
  ready = ref(false),
  failed = ref(false),
  seen = ref(false)
const speed = ref(0.5)
const { active } = useStage(area)
let callback = 0
function paint(v = video.value) {
  if (!v || v.readyState < 2 || v.seeking || !active.value) return
  const planes = [left.value, right.value]
  const width = v.videoWidth / 3
  planes.forEach((c, i) =>
    c
      ?.getContext('2d')
      ?.drawImage(
        v,
        pairs[pair.value][i] * width,
        0,
        width,
        v.videoHeight,
        0,
        0,
        c.width,
        c.height,
      ),
  )
  ready.value = true
}
function stop() {
  const v = video.value
  if (callback) v?.cancelVideoFrameCallback?.(callback)
  callback = 0
  playing.value = false
  v?.pause()
}
function seek(n: number) {
  stop()
  frame.value = clamp(Math.round(n), 0, clip.value.count - 1)
  const v = video.value
  if (v && v.readyState >= 1) {
    // Aim a quarter-frame inside the sample to avoid the preceding timestamp.
    v.currentTime = (frame.value + 0.25) / 60
  }
}
function playback(v: HTMLVideoElement, seconds: number) {
  if (v !== video.value || !playing.value || !active.value || v.seeking) return
  frame.value = clamp(Math.round(seconds * 60), 0, clip.value.count - 1)
  paint(v)
}
function follow(v: HTMLVideoElement) {
  if (typeof v.requestVideoFrameCallback !== 'function') return
  callback = v.requestVideoFrameCallback((_, info) => {
    callback = 0
    if (v !== video.value || !playing.value) return
    playback(v, info.mediaTime)
    follow(v)
  })
}
function sync(e: Event) {
  const v = e.target as HTMLVideoElement
  if (typeof v.requestVideoFrameCallback !== 'function') playback(v, v.currentTime)
}
async function toggle() {
  const v = video.value
  if (!v || !ready.value || !active.value) return
  if (playing.value) {
    seek(frame.value)
    return
  }
  if (frame.value >= clip.value.count - 1) seek(0)
  try {
    v.playbackRate = speed.value
    playing.value = true
    follow(v)
    await v.play()
  } catch (error) {
    if (v === video.value && playing.value && (error as DOMException).name !== 'AbortError') {
      stop()
      failed.value = true
    }
  }
}
watch(speed, (v) => {
  if (video.value) video.value.playbackRate = v
})
watch(active, (v) => {
  if (v) {
    seen.value = true
    paint()
  } else stop()
})
watch(pair, () => paint())
watch(chosen, () => {
  stop()
  ready.value = false
  failed.value = false
  frame.value = clip.value.at - clip.value.start
})
function reset() {
  chosen.value = 0
  speed.value = 0.5
  pair.value = 1
  split.value = 50
  mode.value = 0
  nextTick(() => seek(shots[0].at - shots[0].start))
}
onBeforeUnmount(() => {
  stop()
  const v = video.value
  if (v) {
    v.removeAttribute('src')
    v.load()
  }
})
</script>
<template>
  <MotionFrame
    class="compare-lab"
    title="同一帧，改了什么？"
    task="选一个镜头，拖动白线。再点「并排」慢放，判断问题在一帧里，还是在连续动作里。"
    note="均为实际留存的两轮样片与成片。只取所选时段，去声、等比例缩小，三栏一次编码，按原片的 60 fps 对齐。几轮修改同时发生，不能把画面差异全归到一个参数上。"
    @reset="reset"
  >
    <div class="motion-tabs" role="group" aria-label="对比镜头">
      <button v-for="(s, i) in shots" :key="s.id" :aria-pressed="i === chosen" @click="chosen = i">
        {{ s.name }}
      </button>
    </div>
    <div class="lab-row">
      <select v-model.number="pair" aria-label="对比版本">
        <option v-for="([a, b], j) in pairs" :key="j" :value="j">
          {{ labels[a] }} / {{ labels[b] }}
        </option>
      </select>
      <ChoiceStrip label="比较方式" :items="['分割', '并排']" v-model="mode" />
    </div>
    <div ref="area">
      <div
        class="motion-stage panels"
        :class="{ dual: mode === 1 }"
        :style="{ '--position': split + '%' }"
      >
        <video
          v-if="seen"
          :key="clip.id"
          ref="video"
          :src="withBase('/ai-video/' + clip.id + '.mp4')"
          preload="auto"
          muted
          playsinline
          aria-hidden="true"
          @loadedmetadata="seek(frame)"
          @seeked="paint()"
          @loadeddata="paint()"
          @timeupdate="sync"
          @ended="seek(clip.count - 1)"
          @error="failed = true"
        />
        <canvas ref="left" width="448" height="252" :aria-label="labels[pairs[pair][0]]" />
        <canvas ref="right" width="448" height="252" :aria-label="labels[pairs[pair][1]]" />
        <div class="captions">
          <span>{{ labels[pairs[pair][0]] }}</span
          ><span>{{ labels[pairs[pair][1]] }}</span>
        </div>
        <template v-if="mode === 0 && ready"
          ><i class="split" aria-hidden="true">‹ ›</i>
          <input type="range" min="0" max="100" aria-label="画面对比分割线" v-model.number="split"
        /></template>
        <div v-if="failed || !ready" class="wait" role="status">
          {{ failed ? '浏览器未能解码片段，请查看下方的成片说明。' : '正在准备同帧对照…' }}
        </div>
      </div>
      <Transport
        :frame="frame"
        :origin="clip.start"
        :fps="60"
        :count="clip.count"
        :disabled="!ready || failed"
        :playing="playing"
        @toggle="toggle"
        @seek="seek"
      />
    </div>
    <div class="lab-row">
      <button class="inspect" @click="seek(clip.at - clip.start)">回到 F{{ clip.at }}</button>
      <select v-model.number="speed" aria-label="对比速度">
        <option v-for="r in [0.25, 0.5, 1]" :value="r" :key="r">{{ r }} × 速度</option>
      </select>
    </div>
    <div class="lab-feedback">
      <b>F{{ clip.start }}–{{ clip.start + clip.count - 1 }}</b
      >　{{ clip.notes[pair] }}
      <div class="motion-hint">{{ clip.code }}</div>
    </div>
  </MotionFrame>
</template>
<style scoped lang="scss">
.panels {
  video {
    width: 1px;
    height: 1px;
    position: absolute;
    pointer-events: none;
    opacity: 0;
  }
  canvas {
    position: absolute;
    inset: 0;
  }
  &:not(.dual) canvas + canvas {
    clip-path: inset(0 0 0 var(--position));
  }
  &.dual {
    --stage-aspect: 32 / 9;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: 100%;
    canvas {
      position: relative;
      min-width: 0;
      min-height: 0;
    }
  }
  .captions {
    display: flex;
    justify-content: space-between;
    position: absolute;
    inset: 8px 8px auto;
    pointer-events: none;
    span {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 6px;
      background: #060e1dbb;
      color: white;
    }
  }
  .split {
    position: absolute;
    inset: 0 auto 0 var(--position);
    display: grid;
    place-items: center;
    width: 2px;
    font-style: normal;
    font-size: 0;
    background: white;
    pointer-events: none;
    box-shadow: 0 0 5px #0006;
    &:after {
      content: '‹　›';
      font: 600 16px/1 var(--body-font);
      display: grid;
      width: 35px;
      aspect-ratio: 1;
      place-content: center;
      background: white;
      color: #192233;
      border-radius: 100%;
      transform: translateX(-48%);
      white-space: pre;
      box-shadow: 0 1px 4px #0019;
    }
  }
  &:focus-within {
    outline: 2px solid var(--blue);
  }
  input[type='range'] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100% !important;
    opacity: 0;
    touch-action: pan-y;
  }
  .wait {
    display: grid;
    place-items: center;
    text-align: center;
    position: absolute;
    inset: 0;
    padding: 10px;
    background: var(--night);
    color: #e5eeff;
  }
}
.compare-lab .lab-row select {
  flex: 1 1 124px;
}
.compare-lab .lab-switch {
  flex: 1 0 124px;
}
.compare-lab .lab-row .inspect {
  background: var(--panel);
  color: var(--blue);
}
@container motion (max-width:460px) {
  .panels.dual {
    --stage-aspect: 8 / 9;
    grid-template-columns: 100%;
    grid-template-rows: repeat(2, minmax(0, 1fr));
    .captions {
      bottom: 8px;
      flex-direction: column;
      align-items: flex-start;
      span + span {
        position: absolute;
        top: calc(50% + 8px);
      }
    }
  }
}
</style>
