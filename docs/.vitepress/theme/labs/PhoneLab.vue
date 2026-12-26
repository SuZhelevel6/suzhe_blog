<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import LabFrame from './LabFrame.vue'
import ChoiceStrip from './ChoiceStrip.vue'

const layout = ref(1)
const seq = ref(0)
const offline = ref(false)
const expanded = ref(0)
const withdrawn = ref(false)
const correctionPending = ref(false)
const cancelling = ref(false)
const cancelSent = ref(false)
const stopped = ref(false)
const notice = ref('点击手机里的「开始分析」。两个界面共享同一份任务。')
const events = [
  '等待开始',
  '已收到超时记录',
  '正在查主线程栈',
  '找到同步调用',
  '正在查同版本旧案',
  '旧案查询完成',
  '草稿等待审阅',
]
const status = computed(() => {
  if (stopped.value) return '已确认停止'
  if (cancelling.value)
    return !cancelSent.value ? '取消待发送' : offline.value ? '取消已发出，待核实' : '正在请求取消'
  if (withdrawn.value) return correctionPending.value ? '撤回待同步' : '已撤回，需重新取证'
  return events[seq.value]
})
const hasStack = computed(() => seq.value >= 3 && !withdrawn.value)
const running = computed(
  () => seq.value > 0 && seq.value < 6 && !cancelling.value && !stopped.value && !withdrawn.value,
)
const draft = ['主线程', '同步等待', ' geo 返回，', '远端慢点', '待核实。']
const chunks = ref(0)
let timer: ReturnType<typeof setTimeout> | undefined

function schedule() {
  clearTimeout(timer)
  if (offline.value || stopped.value) return
  if (cancelling.value) {
    timer = setTimeout(() => {
      stopped.value = true
      cancelling.value = false
      notice.value = '模拟服务端确认停止。之前已经取得的材料仍可查阅。'
    }, 1600)
  } else if (running.value && seq.value === 5 && chunks.value < draft.length) {
    timer = setTimeout(() => {
      chunks.value++
      schedule()
    }, 330)
  } else if (running.value) {
    timer = setTimeout(advance, 1350)
  }
}
function advance() {
  if (offline.value || stopped.value || cancelling.value || withdrawn.value || seq.value === 6)
    return
  if (seq.value === 5) chunks.value = draft.length
  seq.value++
  notice.value =
    seq.value >= 3
      ? '点击第 2 行核对时间窗。试试断网后撤回它，再送入旧报告。'
      : '等待主线程记录。试着断网，观察传输和任务的状态。'
  schedule()
}
function network() {
  offline.value = !offline.value
  if (offline.value) {
    notice.value = stopped.value
      ? '已确认的终态保留。'
      : '连接已断开。当前视图保留，上游任务的进度未知。'
  } else {
    notice.value = correctionPending.value ? '撤回已同步。' : '连接已恢复。'
    correctionPending.value = false
    if (cancelling.value) {
      notice.value += cancelSent.value ? '核对之前发出的取消请求。' : '已补发取消请求，等待确认。'
      cancelSent.value = true
    }
  }
  schedule()
}
function withdraw() {
  withdrawn.value = true
  correctionPending.value = offline.value
  chunks.value = 0
  expanded.value = 0
  notice.value = offline.value
    ? '撤回记在本地。旧引用和依赖它的判断立即失效，重连后补发。'
    : '撤回已同步。保留第 1 行，移除第 2 行和关联假设。'
  schedule()
}
function cancel() {
  cancelling.value = true
  cancelSent.value = !offline.value
  chunks.value = 0
  notice.value = offline.value
    ? '仅保存了本地取消意愿。重连并收到确认后才能标记已停止。'
    : '已经发出请求，等服务端确认。'
  schedule()
}
function delayed() {
  if (stopped.value) notice.value = '已确认停止，不接受旧报告。'
  else if (withdrawn.value) notice.value = '旧报告仍引用已撤回的第 2 行，已拦截。本机纠正继续生效。'
  else if (cancelling.value) notice.value = '旧报告不能替代取消回执。'
  else notice.value = '收到较早的取栈记录。它不比当前修订新，页面保持原样。'
}
function reset() {
  clearTimeout(timer)
  seq.value = expanded.value = chunks.value = 0
  cancelSent.value = correctionPending.value = false
  offline.value = withdrawn.value = cancelling.value = stopped.value = false
  notice.value = '任务已重置。点击「开始分析」重试。'
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <LabFrame
    class="phone-lab"
    title="这条证据采错时间了"
    note="浏览器里的任务演练 · 复现 T6 的取证和待审阶段。纠正仅保留在当前页面，未连接设备或后台服务。"
  >
    <template #actions><button type="button" @click="reset">重置</button></template>
    <ChoiceStrip v-model="layout" :items="['聊天界面', '证据卡片']" label="展示方式" />
    <div class="workbench">
      <div class="handset">
        <div class="app-top">
          <b>现场诊断</b><span :class="{ offline }">{{ offline ? '离线' : '在线' }}</span>
        </div>
        <div class="screen">
          <div class="task">E06 · 主线程在等什么？</div>
          <div role="status" class="state">
            <i :class="{ busy: running && !offline }"></i>{{ status }}
          </div>
          <div v-if="!seq" class="empty-phone">
            <svg viewBox="0 0 180 90" aria-hidden="true">
              <path d="M8 45h36l10-10 12 18 16-39 20 61 12-30h57" />
              <circle cx="114" cy="45" r="6" />
            </svg>
            <span>已载入模拟日志</span>Input dispatching timed out
          </div>
          <template v-else>
            <div v-if="layout === 0" class="message">
              本次出现输入分发超时。
              <template v-if="hasStack"
                >从第 2 行看，主线程正在同步等待 geo。远端慢点有待核实。</template
              >
              <template v-else>暂时缺少可用的主线程栈。</template>
              <template v-if="seq >= 5">本次未查到同版本旧案。</template>
            </div>
            <div v-else class="message">
              <div><small>现场事实</small>输入分发超时</div>
              <div>
                <small>机制假设</small>{{ hasStack ? '同步等待 geo 返回' : '暂无可用判断' }}
              </div>
              <div>
                <small>待查证据</small>{{ hasStack ? '远端服务时间线' : '同一时窗的主线程栈' }}
              </div>
              <div v-if="seq >= 5"><small>历史对照</small>同版本查询为空</div>
            </div>
            <div v-if="hasStack && seq >= 5 && !cancelling && !stopped" class="draft">
              <b>{{ seq === 6 ? '待审草稿' : offline ? '草稿已暂停' : '草稿生成中' }}</b>
              {{ draft.slice(0, chunks).join('') }}
            </div>
            <template v-for="line in hasStack ? 2 : 1" :key="line">
              <button
                type="button"
                class="evidence"
                :aria-expanded="expanded === line"
                @click="expanded = expanded === line ? 0 : line"
              >
                <span>第 {{ line }} 行 · {{ line === 1 ? '超时原文' : '主线程采样' }}</span>
                <span aria-hidden="true">{{ expanded === line ? '−' : '＋' }}</span>
              </button>
              <div v-if="expanded === line" class="excerpt">
                {{
                  line === 1 ? 'Input dispatching timed out' : 'main sync Binder IPC to geo 6300ms'
                }}
                <template v-if="line === 2">
                  <div>核对后发现样本不在事发时窗。</div>
                  <button type="button" v-if="!stopped && !cancelling" @click="withdraw">
                    撤回这条引用
                  </button>
                </template>
              </div>
            </template>
          </template>
        </div>
        <button v-if="!seq" type="button" class="lab-main" :disabled="offline" @click="advance">
          开始分析
        </button>
        <button
          v-else-if="!stopped"
          type="button"
          class="cancel"
          :disabled="cancelling"
          @click="cancel"
        >
          {{ cancelling ? '等待取消确认' : '请求取消' }}
        </button>
        <button v-else type="button" class="lab-main" @click="reset">再试一次</button>
      </div>
      <div class="sim">
        <b>连接与事件</b>
        <div class="sim-actions">
          <button type="button" :aria-pressed="offline" @click="network">
            {{ offline ? '重新连接' : '模拟断网' }}
          </button>
          <button type="button" :disabled="seq < 3" @click="delayed">送入旧报告</button>
          <button type="button" :disabled="offline || !running" @click="advance">推进一步</button>
        </div>
        <div class="lab-feedback" role="status">{{ notice }}</div>
        <div class="flags">
          <span>证据修订</span><b>{{ seq ? 'T6 · ' + seq : '—' }}</b> <span>第 2 行</span
          ><b>{{ withdrawn ? '已撤回' : hasStack ? '在用' : '未取得' }}</b> <span>取消</span
          ><b>{{
            stopped ? '已确认' : cancelling ? (cancelSent ? '已请求' : '待发送') : '未请求'
          }}</b>
        </div>
      </div>
    </div>
  </LabFrame>
</template>

<style lang="scss" scoped>
.phone-lab {
  .workbench {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    align-items: center;
    gap: 24px;
    margin-top: 20px;
  }
  .handset {
    border: 6px solid #293546;
    border-radius: 31px;
    padding: 13px;
    background: var(--bg);
    width: min(100%, 340px);
    margin: 0 auto;
    font-size: 13px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 14px 25px var(--shadow);
    .app-top,
    .state,
    .evidence {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .app-top {
      padding: 4px 3px 13px;
      border-bottom: 1px solid var(--rule);
      b {
        font-size: 16px;
      }
      span {
        color: var(--good);
      }
      .offline {
        color: var(--caution);
      }
    }
    .screen {
      min-height: 350px;
      padding-block: 14px;
    }
    .task {
      padding: 10px 12px;
      background: var(--tint);
      border-radius: 12px 12px 2px 12px;
      width: fit-content;
      margin-left: auto;
    }
    .state {
      justify-content: flex-start;
      color: var(--blue);
      margin: 16px 0 10px;
      i {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: currentColor;
      }
      .busy {
        animation: progress 1s ease-out infinite;
      }
    }
    .empty-phone {
      text-align: center;
      color: var(--dim);
      font-size: 12px;
      svg {
        display: block;
        width: 65%;
        margin: 32px auto 18px;
        stroke: var(--blue);
        stroke-width: 1.7;
        fill: none;
      }
      circle {
        fill: var(--panel);
      }
      span {
        display: block;
        font-size: 14px;
        color: var(--ink);
        margin-bottom: 8px;
      }
    }
    .message {
      padding: 12px;
      border-radius: 2px 12px 12px 12px;
      background: var(--soft);
      margin-bottom: 6px;
      div + div {
        margin-top: 7px;
      }
      small {
        display: inline-block;
        color: var(--dim);
        font-size: 12px;
        margin-right: 10px;
      }
    }
    .draft {
      font-size: 12px;
      min-height: 4em;
      padding: 5px 0;
      b {
        color: var(--blue);
      }
    }
    .evidence {
      font-size: 13px;
      color: var(--blue);
      width: 100%;
      border-bottom: 1px solid var(--rule);
      border-radius: 0;
      padding-inline: 3px;
    }
    .excerpt {
      padding: 9px;
      color: var(--dim);
      font-size: 12px;
      button {
        padding-inline: 0;
        color: var(--caution);
      }
    }
    .cancel {
      color: var(--caution);
      border: 1px solid var(--edge);
    }
  }
  .sim {
    min-width: 0;
    .sim-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
      button {
        padding-inline: 10px;
        font-size: 13px;
        background: var(--panel);
        border: 1px solid var(--rim);
        &[aria-pressed='true'] {
          color: var(--blue);
        }
      }
    }
    .flags {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 8px;
      margin-top: 18px;
      font-size: 13px;
      color: var(--dim);
    }
    b {
      color: var(--ink);
      text-align: right;
    }
  }
  @container lab (max-width: 555px) {
    .workbench {
      grid-template-columns: 100%;
      gap: 16px;
    }
    .handset .screen {
      min-height: 300px;
    }
    .sim {
      width: min(100%, 340px);
      margin-inline: auto;
    }
    .sim .sim-actions button {
      padding-inline: 6px;
      font-size: 12px;
      flex: auto;
    }
  }
}
@keyframes progress {
  0% {
    box-shadow: 0 0 0 0 var(--wash);
  }
  95% {
    box-shadow: 0 0 0 9px transparent;
  }
}
</style>
