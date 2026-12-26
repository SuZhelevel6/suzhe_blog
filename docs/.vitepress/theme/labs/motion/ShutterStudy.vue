<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import MotionFrame from './MotionFrame.vue'
import { useStage } from './playhead'

const cases = [
  { key: 'A', n: 2, span: 0.48, hint: '只取两次，尾扣在曝光里留下两个分离的位置。' },
  { key: 'B', n: 4, span: 0.48, hint: '加到四次，每个位置淡了一点，尾扣和发条钥匙仍有重影。' },
  { key: 'C', n: 10, span: 0.48, hint: '曝光仍为 8 毫秒。轨迹更连续，尾巴还比较宽。' },
  { key: 'D', n: 10, span: 0.281, hint: '保留十个时刻，缩短曝光。尾巴颜色更实，运动模糊也更少。' },
]
const area = ref<HTMLElement>(),
  video = ref<HTMLVideoElement>()
const { active } = useStage(area)
const index = ref(0),
  seen = ref(false),
  failed = ref(false),
  full = ref(false),
  playing = ref(false)
function pause() {
  video.value?.pause()
  playing.value = false
}
function reset() {
  pause()
  index.value = 0
  full.value = false
}
async function play() {
  const el = video.value
  if (!el || !active.value) return
  if (playing.value) {
    pause()
    return
  }
  if (!full.value || el.ended) el.currentTime = 0
  full.value = true
  el.playbackRate = 0.25
  try {
    await el.play()
  } catch (error) {
    if ((error as DOMException).name !== 'AbortError') {
      failed.value = true
      full.value = false
    }
  }
}
function still() {
  pause()
  full.value = false
}
watch(active, (x) => {
  if (!x) pause()
  else seen.value = true
})
onBeforeUnmount(() => {
  pause()
  if (video.value) {
    video.value.removeAttribute('src')
    video.value.load()
  }
})
function failedClip() {
  pause()
  failed.value = true
  full.value = false
}
</script>
<template>
  <MotionFrame
    class="shutter-study"
    title="多拍几次，还是早点关快门？"
    task="先从 A 点到 C，观察尾扣的重影。再在 C、D 间切换，比较模糊的宽度。下方短线表示曝光窗口，圆点表示取样时刻。"
    note="写文章时用原工程补渲的四组对照。静帧是 1080p 的 F420 局部，慢放看 F398–445 全幅，每组从 896 × 504 缩到 640 × 360。动作、布景、空间采样数均相同。"
    @reset="reset"
  >
    <div ref="area">
      <div
        class="motion-stage detail"
        :style="{
          '--sx': index % 2,
          '--sy': Math.floor(index / 2),
          backgroundImage: seen ? 'url(' + withBase('/ai-video/shutter.webp') + ')' : undefined,
        }"
        role="img"
        :aria-label="cases[index].key + ' 组翻身' + (full ? '慢放' : '局部')"
      >
        <video
          ref="video"
          :src="withBase('/ai-video/shutter.mp4')"
          preload="none"
          muted
          playsinline
          v-show="full"
          @playing="playing = true"
          @pause="playing = false"
          @ended="playing = false"
          @error="failedClip"
        />
        <span>{{ cases[index].key }} · {{ full ? '全幅 0.25×' : 'F420 局部' }}</span>
      </div>
      <div class="motion-buttons modes">
        <button type="button" :disabled="failed || !active" class="lab-main" @click="play">
          {{ playing ? '暂停' : full ? '继续慢放' : '慢放整段' }}
        </button>
        <button type="button" @click="still" :disabled="!full">回到静帧</button>
      </div>
    </div>
    <div class="shutters" role="group" aria-label="固定动作，只改曝光和采样">
      <button
        v-for="(row, i) in cases"
        :key="row.key"
        type="button"
        :aria-pressed="i === index"
        @click="index = i"
      >
        <b>{{ row.key }}</b>
        <span>{{ row.n }} 次</span>
        <i>
          <em :style="{ width: (row.span / 0.48) * 100 + '%' }">
            <u v-for="n in row.n" :key="n" :style="{ left: ((n - 0.5) / row.n) * 100 + '%' }" />
          </em>
        </i>
        <span>{{ ((row.span / 60) * 1000).toFixed(2) }} ms</span>
      </button>
    </div>
    <div class="motion-status" aria-live="polite">{{ cases[index].hint }}</div>
    <div v-if="failed" role="status">慢放片段读取失败，仍可以比较四组静帧。</div>
  </MotionFrame>
</template>
<style scoped lang="scss">
.detail {
  background-size: 200% 200%;
  background-position: calc(100% * var(--sx)) calc(100% * var(--sy));
  video {
    position: absolute;
    max-width: none;
    width: 200%;
    height: 200%;
    left: calc(-100% * var(--sx));
    top: calc(-100% * var(--sy));
    pointer-events: none;
  }
  span {
    position: absolute;
    right: 7px;
    top: 7px;
    background: #081526b8;
    border-radius: 7px;
    padding: 3px 8px;
    color: white;
    font-size: 12px;
  }
}
.modes {
  margin-block: 10px;
}
.shutters {
  display: grid;
  gap: 4px;
  margin: 12px 0;
}
.shutter-study .shutters button {
  display: grid;
  grid-template-columns: 1.6em 3.9em minmax(0, 1fr) 5.8em;
  white-space: nowrap;
  gap: 6px;
  align-items: center;
  background: var(--panel);
  border: 1px solid var(--edge);
  font-size: 13px;
  padding: 7px 8px;
  color: var(--dim);
  text-align: left;
  font-weight: 500;
  span:last-child {
    text-align: right;
  }
  b {
    color: var(--blue);
  }
  &[aria-pressed='true'],
  &:hover {
    color: var(--blue);
    background: var(--wash);
    border-color: currentColor;
  }
  i {
    height: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--soft);
    border-radius: 7px;
  }
  em {
    display: block;
    position: relative;
    height: 2px;
    background: currentColor;
  }
  u {
    position: absolute;
    top: 50%;
    width: clamp(4px, 1.05cqi, 8px);
    aspect-ratio: 1;
    background: currentColor;
    border-radius: 50%;
    transform: translate(-50%, -50%);
  }
}
@container motion (max-width:340px) {
  .shutter-study .shutters button {
    font-size: 12px;
    padding-inline: 4px;
    gap: 3px;
    grid-template-columns: 1.1em 3.9em 1fr 5.5em;
  }
}
</style>
