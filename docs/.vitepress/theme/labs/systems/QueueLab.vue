<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from '../LabFrame.vue'
import ChoiceStrip from '../ChoiceStrip.vue'
import { enqueue, nextMessage, type Message } from './models'

const now = ref(0)
const delay = ref(16)
const kind = ref(0)
const queue = ref<Message[]>([])
const history = ref<string[]>([])
const barrier = computed(() => queue.value.find((m) => m.kind === 'barrier'))
const next = computed(() => nextMessage(queue.value))
let serial = 0
const label = (msg: Message) =>
  msg.kind === 'barrier' ? '同步屏障' : (msg.kind === 'sync' ? '同步' : '异步') + ' #' + msg.id
function reset() {
  now.value = 0
  kind.value = 0
  delay.value = 16
  serial = 3
  queue.value = [
    { id: 1, kind: 'sync', due: 16 },
    { id: 2, kind: 'async', due: 32 },
    { id: 3, kind: 'sync', due: 48 },
  ]
  history.value = []
}
function toggleBarrier() {
  if (barrier.value) queue.value = queue.value.filter((m) => m.kind !== 'barrier')
  else queue.value = enqueue(queue.value, { id: ++serial, kind: 'barrier', due: now.value })
}
function add() {
  queue.value = enqueue(queue.value, {
    id: ++serial,
    kind: kind.value ? 'async' : 'sync',
    due: now.value + delay.value,
  })
}
function dispatch() {
  const item = next.value
  if (!item) return
  now.value = Math.max(now.value, item.due)
  queue.value = queue.value.filter((m) => m.id !== item.id)
  history.value = [...history.value.slice(-3), label(item) + ' · ' + now.value + ' ms']
}
reset()
</script>
<template>
  <LabFrame
    class="queue-lab"
    title="哪条消息会先执行？"
    note="模拟一条 Looper 的普通定时入队，不计回调执行时长。屏障只用于演示系统内部的队列行为。"
  >
    <template #actions><button @click="reset">重置队列</button></template>
    <ChoiceStrip v-model="kind" :items="['同步消息', '异步消息']" label="新消息类型" />
    <label class="lab-range"
      >延迟<input
        type="range"
        aria-label="消息延迟"
        v-model.number="delay"
        min="0"
        max="160"
        step="16"
      /><output>{{ delay }} ms</output></label
    >
    <div class="queue-controls">
      <button class="lab-main" :disabled="queue.length >= 8" @click="add">加入队列</button>
      <button :aria-pressed="!!barrier" @click="toggleBarrier">
        {{ barrier ? '移除屏障' : '插入同步屏障' }}
      </button>
    </div>
    <div class="lab-grid messages">
      <div class="queue-caption">
        <span>队首 → 队尾</span><strong>时钟 {{ now }} ms</strong>
      </div>
      <div class="tiles">
        <div v-for="item in queue" :key="item.id" :class="[item.kind, { selected: next === item }]">
          <strong>{{ label(item) }}</strong>
          <small
            >{{ item.due }} ms ·
            {{
              item === next
                ? '下一条'
                : item.kind === 'barrier'
                  ? '屏障'
                  : item.due <= now
                    ? '已到期'
                    : '未到期'
            }}</small
          >
        </div>
        <span v-if="!queue.length">队列已清空</span>
      </div>
    </div>
    <div class="lab-feedback" aria-live="polite">
      <template v-if="next"
        >将分发 <b>{{ label(next) }}</b
        >，{{ next.due > now ? '再等 ' + (next.due - now) + ' ms。' : '无需等待。' }}</template
      >
      <template v-else-if="barrier">屏障挡住了同步消息。加入异步消息或移除屏障再试。</template>
      <template v-else>没有待处理的消息，试试再加一条。</template>
      <div v-if="history.length" class="history">最近分发　{{ history.join(' → ') }}</div>
    </div>
    <div class="lab-buttons">
      <button @click="now += 16">前进 16 ms</button>
      <button class="lab-main" :disabled="!next" @click="dispatch">分发下一条</button>
    </div>
  </LabFrame>
</template>
<style scoped lang="scss">
.queue-controls,
.queue-caption {
  display: flex;
  gap: 6px;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
}
.queue-controls button:not(.lab-main) {
  color: var(--blue);
  background: var(--wash);
}
.messages {
  margin-top: 14px;
  padding: 14px;
}
.queue-caption {
  font-size: 13px;
  margin-bottom: 12px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(114px, 1fr));
  gap: 8px;
  > div {
    background: var(--paper);
    border: 1px solid var(--rim);
    padding: 11px 8px;
    border-radius: 9px;
    display: grid;
    font-size: 13px;
    gap: 3px;
    min-width: 0;
  }
  .async {
    color: var(--good);
  }
  .barrier {
    background: repeating-linear-gradient(
      45deg,
      var(--panel),
      var(--panel) 6px,
      var(--wash) 6px,
      var(--wash) 12px
    );
    color: var(--caution);
    border-style: dashed;
  }
  .selected {
    box-shadow: inset 0 0 0 1.5px var(--blue);
    background: var(--frost);
  }
}
.history {
  margin-top: 7px;
  color: var(--dim);
  font-size: 13px;
}
</style>
