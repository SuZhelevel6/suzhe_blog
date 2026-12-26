<script setup lang="ts">
import { computed, ref, onBeforeUnmount, onMounted, watch } from 'vue'
import { withBase } from 'vitepress'
import MotionFrame from './MotionFrame.vue'
import Transport from './Transport.vue'
import { usePlayhead, useStage } from './playhead'
import { defaults, entrance, readCard } from './model'
import { drawCard, recordingType } from './card'

const canvas = ref<HTMLCanvasElement>()
const { active } = useStage(canvas)
const spec = ref(defaults())
const fps = 30
const { frame, count, playing, elapsed, pause, seek, toggle, play } = usePlayhead(
  active,
  computed(() => spec.value.duration),
  ref(fps),
  62,
)
const conf = computed(() =>
  JSON.stringify({ ...spec.value, width: 960, height: 540, fps }, null, 2),
)
const paint = () => {
  if (active.value && canvas.value) drawCard(canvas.value, spec.value, elapsed.value, image)
}
const pos = computed(() => entrance(spec.value, elapsed.value, 'title'))
let image: HTMLImageElement | undefined
const ready = ref(false),
  issue = ref(''),
  text = ref(''),
  code = ref<HTMLElement>(),
  mime = ref('')
const recording = ref(false),
  saved = ref(''),
  file = ref('')
const input = ref(''),
  showImport = ref(false),
  importError = ref('')
function apply() {
  const result = readCard(input.value)
  if (!result) {
    importError.value = '未能导入。请粘贴这里复制的完整配置，检查尺寸、颜色和数值范围。'
    return
  }
  spec.value = result
  seek(Math.ceil(result.duration * fps * 0.9))
  importError.value = ''
  showImport.value = false
  input.value = ''
}
let recorder: MediaRecorder | undefined
let live = true

function discard() {
  if (saved.value) URL.revokeObjectURL(saved.value)
  saved.value = ''
  file.value = ''
}
function save(blob: Blob, ext: string) {
  if (!live) return
  discard()
  saved.value = URL.createObjectURL(blob)
  file.value = 'almost-card.' + ext
}
function png() {
  pause()
  canvas.value?.toBlob((blob) => {
    if (blob) save(blob, 'png')
  }, 'image/png')
}
function terminate(cancel: boolean) {
  const rec = recorder
  if (cancel) {
    recorder = undefined
    recording.value = false
  }
  if (rec && rec.state !== 'inactive') rec.stop()
  if (cancel) rec?.stream.getTracks().forEach((t) => t.stop())
}
function cancel() {
  if (!recording.value) return
  terminate(true)
  pause()
  issue.value = '录制已取消，返回画面后可以重试。'
}
function record() {
  if (!canvas.value || !active.value || !mime.value || recording.value) return
  pause()
  discard()
  issue.value = ''
  let stream: MediaStream | undefined
  try {
    seek(0)
    paint()
    stream = canvas.value.captureStream(fps)
    const rec = new MediaRecorder(stream, { mimeType: mime.value, videoBitsPerSecond: 3600000 })
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    rec.onstop = () => {
      rec.stream.getTracks().forEach((t) => t.stop())
      if (!live || rec !== recorder) return
      recorder = undefined
      recording.value = false
      if (!chunks.length) {
        issue.value = '录制没有返回画面，可以导出 PNG。'
        return
      }
      save(new Blob(chunks, { type: rec.mimeType }), rec.mimeType.includes('mp4') ? 'mp4' : 'webm')
    }
    rec.onerror = () => {
      if (rec === recorder) {
        cancel()
        issue.value = '当前浏览器无法录制，可导出静帧或复制配置。'
      }
    }
    recorder = rec
    recording.value = true
    rec.start()
    play(true)
  } catch {
    stream?.getTracks().forEach((t) => t.stop())
    terminate(true)
    pause()
    issue.value = '当前浏览器无法启动录制，请导出静帧。'
  }
}
watch(playing, (v) => {
  if (!v && recording.value) {
    if (active.value) terminate(false)
    else cancel()
  }
})
watch(active, (visible) => {
  if (!visible) {
    cancel()
    return
  }
  if (!image) {
    image = new Image()
    image.onload = () => {
      ready.value = true
      paint()
    }
    image.onerror = () => {
      issue.value = '角色素材未加载，仍可修改标题。'
    }
    image.src = withBase('/ai-video/mouse.webp')
  }
  paint()
})
watch([frame, spec], paint, { deep: true, flush: 'post' })
watch(
  spec,
  () => {
    discard()
    text.value = ''
  },
  { deep: true },
)
function reset() {
  pause()
  spec.value = defaults()
  seek(62)
  issue.value = ''
  text.value = ''
  showImport.value = false
  input.value = ''
  importError.value = ''
}
async function copy() {
  try {
    await navigator.clipboard.writeText(conf.value)
    text.value = '配置已复制'
  } catch {
    if (code.value) {
      const range = document.createRange()
      range.selectNodeContents(code.value)
      getSelection()?.removeAllRanges()
      getSelection()?.addRange(range)
    }
    text.value = '请复制选中的配置'
  }
}
onMounted(() => {
  mime.value = recordingType()
})
onBeforeUnmount(() => {
  live = false
  terminate(true)
  discard()
  if (image) {
    image.onload = null
    image.onerror = null
  }
})
</script>
<template>
  <MotionFrame
    class="card-lab"
    title="试着重新拍一张片尾"
    :busy="recording"
    task="把副标题改成一句自己的话，再交换鼠和标题的入场顺序。按播放查看完整过程。"
    note="教学改编。发条鼠是从作品模型单独渲染的透明素材。画布固定为 960 × 540，过长的文字会横向压缩。录制使用浏览器实时采集，不带音轨，帧数和时长可能有小幅偏差。离开画面会取消录制。"
    @reset="reset"
  >
    <div class="hold-shot">
      <div class="motion-stage">
        <canvas ref="canvas" width="960" height="540" aria-label="可编辑片尾预览" />
      </div>
    </div>
    <Transport
      :fps="fps"
      :frame="frame"
      :count="count"
      :playing="playing"
      :disabled="recording"
      @toggle="toggle"
      @seek="seek"
    />
    <div class="motion-buttons exports">
      <button type="button" @click="png" :disabled="recording">导出 PNG</button>
      <button v-if="recording" class="lab-main" type="button" @click="cancel">取消录制</button>
      <button
        v-else-if="mime"
        class="lab-main"
        type="button"
        :disabled="!active || !ready"
        @click="record"
      >
        录制 {{ spec.duration }} 秒
      </button>
      <a v-if="saved" class="vp-raw" :href="saved" :download="file"
        >下载 {{ file.split('.').pop()?.toUpperCase() }}</a
      >
      <span v-if="!mime" class="motion-hint">浏览器不支持视频录制。</span>
    </div>
    <div v-if="issue" class="motion-hint" role="status">{{ issue }}</div>
    <fieldset :disabled="recording">
      <div class="motion-group fields">
        <label
          >标题
          <input
            type="text"
            aria-label="标题"
            v-model="spec.title"
            maxlength="24"
            spellcheck="false"
        /></label>
        <label
          >副标题 <input type="text" aria-label="副标题" v-model="spec.subtitle" maxlength="24"
        /></label>
        <label
          >文字颜色
          <span
            ><input type="color" v-model="spec.ink" aria-label="文字颜色" />{{ spec.ink }}</span
          ></label
        >
        <label
          >背景颜色
          <span
            ><input type="color" v-model="spec.bg" aria-label="背景颜色" />{{ spec.bg }}</span
          ></label
        >
        <label
          >入场动作
          <select v-model="spec.move" aria-label="入场动作">
            <option value="slide">两侧滑入</option>
            <option value="pop">弹出</option>
            <option value="lift">从下升起</option>
            <option value="fade">淡入</option>
          </select></label
        >
        <label
          >入场顺序
          <select v-model="spec.order" aria-label="入场顺序">
            <option value="mouse">发条鼠在先</option>
            <option value="title">文字在先</option>
            <option value="together">同时出现</option>
          </select></label
        >
      </div>
      <div class="motion-group">
        <label class="lab-range"
          ><span>标题字号</span
          ><input
            type="range"
            aria-label="标题字号"
            min="42"
            max="168"
            v-model.number="spec.size"
          /><output>{{ spec.size }} px</output></label
        >
        <label class="lab-range"
          ><span>时长</span
          ><input
            type="range"
            aria-label="时长"
            min="1"
            max="6"
            step=".5"
            v-model.number="spec.duration"
          /><output>{{ spec.duration }} s</output></label
        >
        <label v-if="spec.order !== 'together'" class="lab-range"
          ><span>错开比例</span
          ><input
            type="range"
            aria-label="错开比例"
            min="0"
            max=".45"
            step=".01"
            v-model.number="spec.delay"
          /><output>{{ Math.round(spec.duration * spec.delay * 1000) }} ms</output></label
        >
      </div>
    </fieldset>
    <div class="motion-status">
      <b>标题</b><span>Δx {{ Math.round(pos.x) }} px</span><span>Δy {{ Math.round(pos.y) }} px</span
      ><span>缩放 {{ pos.scale.toFixed(2) }}</span
      ><span>α {{ pos.alpha.toFixed(2) }}</span>
    </div>
    <div class="lab-row">
      当前配置 · {{ count }} 帧 <span role="status">{{ text }}</span>
      <div class="motion-buttons">
        <button
          type="button"
          :disabled="recording"
          :aria-expanded="showImport"
          @click="showImport = !showImport"
        >
          {{ showImport ? '收起导入' : '导入配置' }}
        </button>
        <button type="button" @click="copy">复制配置</button>
      </div>
    </div>
    <div v-if="showImport" class="recipe">
      <textarea
        v-model="input"
        rows="5"
        maxlength="1800"
        aria-label="粘贴片尾配置"
        placeholder="粘贴之前复制的 JSON 配置"
      ></textarea>
      <div class="lab-row">
        <span role="status">{{ importError }}</span
        ><button type="button" :disabled="recording" @click="apply">应用配置</button>
      </div>
    </div>
    <div class="motion-code" ref="code">{{ conf }}</div>
  </MotionFrame>
</template>
<style scoped lang="scss">
.card-lab fieldset {
  border: 0;
  margin: 14px 0;
  padding: 0;
  min-width: 0;
}
.recipe textarea {
  display: block;
  width: 100%;
  min-height: 108px;
  resize: vertical;
  border: 1px solid var(--rim);
  border-radius: 10px;
  background: var(--panel);
  color: var(--ink);
  padding: 10px;
  font-size: 14px;
}
.fields label,
.fields span {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
}
.fields label {
  min-height: 48px;
  justify-content: space-between;
}
.fields input:is([type='text'], [type='color']),
.fields select,
.fields span {
  width: 65%;
  min-width: 0;
}
.fields input[type='text'] {
  background: var(--panel);
  border-radius: 9px;
  border: 1px solid var(--rim);
  padding: 6px 9px;
  height: 42px;
}
.fields input[type='color'] {
  max-width: 48px;
  background: transparent;
  height: 36px;
  cursor: pointer;
}
.card-lab .motion-code {
  margin-top: 0;
}
.card-lab .lab-row button,
.exports a {
  font-size: 13px;
  color: var(--blue);
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--wash);
}
</style>
