<script setup lang="ts">
import { computed, ref } from 'vue'
import ChoiceStrip from './ChoiceStrip.vue'
import LabFrame from './LabFrame.vue'

const props = defineProps<{ deletion?: boolean }>()

// Replays of the helper's decisions on synthetic profiles. No user data or model calls.
const playback = [
  ['unknown', 'keep_playing', 'stop'],
  ['unknown', 'stop', 'stop'],
] as const
const deletion = [
  ['require_confirmation', 'require_confirmation', 'require_confirmation'],
  ['require_confirmation', 'skip_confirmation', 'unknown'],
  ['require_confirmation', 'unknown', 'unknown'],
] as const
const labels = {
  unknown: '先补条件',
  keep_playing: '继续朗读',
  stop: '停止播放',
  require_confirmation: '需要确认',
  skip_confirmation: '免确认',
}

const row = ref(props.deletion ? 2 : 0)
const col = ref(props.deletion ? 0 : 1)
const rows = props.deletion ? ['手机', '平板', '设备未知'] : ['长篇阅读器', '发音练习器']
const cols = props.deletion ? ['299', '300', '版本未知'] : ['只说「关闭」', '收起面板', '按下停止']
const outcome = computed(() => (props.deletion ? deletion : playback)[row.value][col.value])
const why = computed(() => {
  if (props.deletion) {
    if (row.value === 0 && col.value === 0) return '手机和旧版本两个条件都能排除例外。'
    if (row.value === 0) return '手机不符合平板条件。即使不知道版本，也可以采用原规则。'
    if (col.value === 0) return '299 小于 300。即使设备是平板，也不符合新版例外。'
    if (outcome.value === 'skip_confirmation') return '设备是平板，版本码也达到了 300，两个条件都满足。'
    if (row.value === 2 && col.value === 2) return '先查设备或版本。任意一项能排除例外，就可以采用原规则。'
    if (row.value === 2) return '版本已到 300。手机要确认，平板免确认，还得查设备类型。'
    return '已经确定是平板。要选择正确的规则，还得查版本码。'
  }
  if (!col.value) return '当前缺少动作标识。先看点击回调，确定用户点的是哪个入口。'
  if (col.value === 2) return '停止按钮明确结束播放。另一条关于收起面板的约定不参与本次判断。'
  return row.value === 0
    ? '面板收起来，读者还在听书。播放由面板外的会话持有。'
    : '练习器只在面板内试听单词。关闭后结束本次试听，阅读器的约定留在原项目。'
})
function reset() {
  row.value = props.deletion ? 2 : 0
  col.value = props.deletion ? 0 : 1
}
</script>

<template>
  <LabFrame
    class="lesson-lab"
    :title="props.deletion ? '删除前，还要弹确认框吗？' : '收起面板，声音还在吗？'"
    :note="props.deletion
      ? '9 种组合 · 默认需要确认，仅版本码 ≥ 300 的平板免确认。'
      : '6 种组合 · 回放两份虚构工程的本地检索结果。页面不访问经验库，也不播放声音。'"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <div class="pick">
      <span>{{ props.deletion ? '设备' : '项目' }}</span>
      <ChoiceStrip v-model="row" :label="props.deletion ? '设备类型' : '应用项目'" :items="rows" />
    </div>
    <div class="pick">
      <span>{{ props.deletion ? '版本码' : '动作' }}</span>
      <ChoiceStrip v-model="col" :label="props.deletion ? '版本码' : '界面动作'" :items="cols" />
    </div>
    <div class="outcome lab-grid" role="status" aria-atomic="true" :data-verdict="outcome">
      <div class="summary">
        <svg viewBox="0 0 52 52" width="52" height="52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path v-if="outcome === 'unknown'" d="M19 20a7 7 0 1 1 10 6q-3 1-3 5m0 6v.2" />
          <path v-else-if="outcome === 'keep_playing'" d="M12 24v4m7-11v18m7-23v28m7-20v12m7-9v6" />
          <rect v-else-if="outcome === 'stop'" x="18" y="18" width="16" height="16" rx="3" />
          <path v-else-if="outcome === 'require_confirmation'" d="M14 16h24v17H26l-7 6v-6h-5zM26 21v4m0 4v.1" />
          <path v-else d="m15 26 7 7 15-15" />
        </svg>
        <div>
          <div class="scope">{{ rows[row] }} · {{ cols[col] }}</div>
          <strong>{{ labels[outcome] }}</strong>
        </div>
        <span class="token">{{ outcome }}</span>
      </div>
      <div class="explain">{{ why }}</div>
    </div>
  </LabFrame>
</template>

<style scoped lang="scss">
.lesson-lab {
  .pick {
    display: grid;
    grid-template-columns: 3.8em minmax(0, 1fr);
    align-items: center;
    margin-block: 10px;

    > span {
      color: var(--dim);
      font-size: 14px;
    }
  }
  .outcome {
    padding: clamp(14px, 4cqi, 24px);
    margin-top: 18px;
    --tone: var(--accent);
    &[data-verdict='unknown'] { --tone: var(--caution); }
    &[data-verdict='keep_playing'] { --tone: var(--good); }
  }
  .summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 14px;
    svg {
      flex: none;
      fill: none;
      stroke: var(--tone);
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      circle {
        fill: color-mix(in srgb, var(--tone) 8%, var(--panel));
        stroke-width: 1;
      }
    }
    strong {
      display: block;
      color: var(--tone);
      font-size: clamp(18px, 4cqi, 23px);
      line-height: 1.4;
    }
  }
  .scope { color: var(--dim); font-size: 13px; }
  .token {
    margin-inline-start: auto;
    color: var(--dim);
    font: 13px var(--vp-font-family-mono, monospace);
    overflow-wrap: anywhere;
  }
  .explain { margin-top: 12px; font-size: 14px; }
  @container lab (max-width: 425px) {
    .pick { grid-template-columns: 1fr; gap: 4px; }
    .token { width: 100%; margin: 0; }
  }
}
</style>
