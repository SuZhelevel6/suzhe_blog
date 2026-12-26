<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
const groups = [
  {
    title: '先过一遍故事',
    items: [
      ['read', '原速看一次，能说出主角想干什么、哪里变了、结果怎样。'],
      ['quiet', '静音再看，视线和行动方向接得上，关键表情和接触点没有被遮住。'],
      ['join', '逐帧检查所有切点、最快的动作和最后一帧，确认没有误入的黑帧、跳位和重影。'],
    ],
  },
  {
    title: '把声音和字单独验一次',
    items: [
      ['listen', '戴耳机再用手机外放。动作和声效对齐，没有削波、突响、截尾或左右颠倒。'],
      ['text', '在最小目标屏幕读完文案，核对错字、片名、署名、对比度和播放控件遮挡。'],
      ['color', '看暗部、亮边、渐变和快速运动，检查压缩后的色带、偏色与细线闪动。'],
    ],
  },
  {
    title: '拿交付文件测试',
    items: [
      ['probe', '核对宽高、帧率、帧数、时长、色彩标记、音频采样率、声道和编码。'],
      ['play', '完整解码一次，目标设备从头播、跳播、暂停、全屏、拖到片尾都正常。'],
      ['regress', '用相同的帧号对照上一轮，未要求改的镜头、音轨和片尾仍然一致。'],
    ],
  },
  {
    title: '发出去之前',
    items: [
      ['rights', '逐项核对音乐、音效、字体、图片、人物和参考素材的授权范围与署名。'],
      ['privacy', '检查导出元数据、画面、压缩包、路径、账号和密钥，成品与工作文件分开。'],
      ['rebuild', '留存可编辑源文件、输入清单、版本、随机种子和构建命令，用干净目录抽样重跑。'],
    ],
  },
]
const keys = groups.flatMap((g) => g.items.map(([id]) => id))
const checked = ref<string[]>([])
const remaining = computed(() => keys.length - checked.value.length)
const storage = 'suzhe:almost:deliver:v1'
const local = ref(true)
const markdown = computed(() =>
  [
    '# 视频交付检查',
    '',
    ...groups.flatMap((g) => [
      '## ' + g.title,
      '',
      ...g.items.map(([k, t]) => '- [' + (checked.value.includes(k) ? 'x' : ' ') + '] ' + t),
      '',
    ]),
  ].join('\n'),
)
let url = ''
function release() {
  if (url) URL.revokeObjectURL(url)
  url = ''
}
function download() {
  release()
  const link = document.createElement('a')
  url = URL.createObjectURL(new Blob([markdown.value], { type: 'text/markdown;charset=utf-8' }))
  link.download = 'video-delivery.md'
  link.href = url
  link.click()
}
onMounted(() => {
  try {
    const list = JSON.parse(localStorage.getItem(storage) || '[]')
    if (Array.isArray(list)) checked.value = keys.filter((k) => list.includes(k))
  } catch {
    local.value = false
  }
})
watch(checked, (v) => {
  try {
    localStorage.setItem(storage, JSON.stringify(v))
  } catch {
    local.value = false
  }
})
onBeforeUnmount(release)
</script>
<template>
  <section class="delivery" aria-label="视频交付检查">
    <div class="progress">
      <strong role="status">{{ remaining ? '还剩 ' + remaining + ' 项' : '已逐项检查' }}</strong>
      <progress :max="keys.length" :value="checked.length" aria-label="交付检查进度" />
    </div>
    <div v-for="group in groups" class="batch" :key="group.title">
      <b>{{ group.title }}</b>
      <label v-for="[id, description] in group.items" :key="id">
        <input v-model="checked" type="checkbox" :value="id" />
        <span>{{ description }}</span>
      </label>
    </div>
    <div class="actions" data-pagefind-ignore="all">
      <button type="button" @click="download">下载清单（Markdown）</button>
      <button type="button" :disabled="!checked.length" @click="checked = []">清空勾选</button>
      <small>{{ local ? '勾选记录保存在当前浏览器。' : '此浏览器仅保留本页进度。' }}</small>
    </div>
  </section>
</template>
<style lang="scss" scoped>
.delivery {
  padding: clamp(14px, 3vw, 26px);
  border-radius: 16px;
  background: linear-gradient(135deg, var(--sky), var(--paper));
  border: 1px solid var(--rim);
  margin-block: 22px;
  font-size: 15px;
  line-height: 1.7;
  color: var(--ink);
}
.progress,
.actions {
  display: flex;
  gap: 10px 15px;
  align-items: center;
  flex-wrap: wrap;
}
.progress {
  padding-bottom: 12px;
}
.progress strong {
  color: var(--blue);
  font-size: 16px;
}
progress {
  accent-color: var(--blue);
  height: 10px;
  flex: 1;
  min-width: 72px;
}
.batch {
  padding: 15px 0;
  border-top: 1px solid var(--rule);
  b {
    display: block;
    font-size: 16px;
    font-weight: 650;
    margin-bottom: 4px;
  }
  label {
    display: flex;
    align-items: baseline;
    gap: 12px;
    min-height: 44px;
    padding: 7px 0;
    cursor: pointer;
    color: var(--body-ink);
  }
  input {
    width: 18px;
    height: 18px;
    flex: none;
    accent-color: var(--blue);
    margin: 0;
    position: relative;
    top: 3px;
  }
  input:checked + span {
    color: var(--dim);
  }
}
.actions {
  button {
    padding: 8px 13px;
    min-height: 44px;
    font: 550 14px/1.5 var(--sz-font);
    background: var(--panel);
    color: var(--blue);
    border: 1px solid var(--edge);
    border-radius: 9px;
    cursor: pointer;
    &:hover {
      background: var(--wash);
    }
    &:disabled {
      opacity: 0.55;
      cursor: default;
    }
  }
  small {
    color: var(--dim);
    font-size: 13px;
  }
}
</style>
