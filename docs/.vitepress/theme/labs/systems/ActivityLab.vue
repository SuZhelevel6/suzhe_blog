<script setup lang="ts">
import { computed, ref } from 'vue'
import LabFrame from '../LabFrame.vue'
import { initialActivity, activity, type ActivityAction } from './models'

const state = ref(initialActivity())
const current = computed(() => state.value.screens.at(-1)!)
const action = ref('打开列表')
function run(type: ActivityAction) {
  action.value = {
    open: '打开详情',
    back: '返回列表',
    rotate: '旋转屏幕',
    leave: '进入后台',
    resume: '回到前台',
  }[type]
  state.value = activity(state.value, type)
}
function reset() {
  state.value = initialActivity()
  action.value = '打开列表'
}
</script>
<template>
  <LabFrame
    class="activity-lab"
    title="返回和旋转，回调一样吗？"
    note="模拟两个不透明的全屏页面，进程一直存活。仅在列表页旋转，使用默认的配置变更重建行为。忽略保存状态等其他回调。"
  >
    <template #actions><button type="button" @click="reset">重新打开</button></template>
    <div class="activity-board lab-grid">
      <div class="stage">
        <div class="phone" :class="{ landscape: state.landscape, sleep: state.away }">
          <div class="toolbar"></div>
          <div v-if="state.away" class="home">桌面</div>
          <template v-else>
            <b>{{ current.name }} #{{ current.id }}</b>
            <div v-if="state.screens.length === 1" class="rows">
              <i v-for="i in 3" :key="i"></i>
            </div>
            <div v-else class="detail"><i></i><i></i></div>
          </template>
        </div>
      </div>
      <div class="events" aria-live="polite">
        <b>{{ action }}</b>
        <div
          v-for="(event, i) in state.events"
          :key="i"
          :class="{ new: event.includes('onCreate') }"
        >
          {{ event }}
        </div>
      </div>
    </div>
    <div class="lab-buttons">
      <button
        v-if="state.screens.length === 1"
        :disabled="state.away"
        class="lab-main"
        @click="run('open')"
      >
        打开详情
      </button>
      <button v-else :disabled="state.away" class="lab-main" @click="run('back')">返回列表</button>
      <button :disabled="state.screens.length > 1 || state.away" @click="run('rotate')">
        旋转屏幕
      </button>
      <button @click="run(state.away ? 'resume' : 'leave')">
        {{ state.away ? '回到前台' : '进入后台' }}
      </button>
    </div>
    <div class="lab-feedback">
      <b>任务栈</b>　{{ state.screens.map((s) => s.name + ' #' + s.id).join(' → ') }}
      <div v-if="state.away">当前页面已停止，回到前台时看看实例编号是否改变。</div>
      <div v-else-if="state.screens.length > 1">
        详情覆盖列表，列表留在栈中。按返回键观察列表是否重新创建。
      </div>
      <div v-else-if="action === '旋转屏幕'">还是列表页，但实例编号变了。上一个实例已经销毁。</div>
      <div v-else>先打开详情再返回，然后旋转屏幕。比较两次列表页的实例编号。</div>
    </div>
  </LabFrame>
</template>
<style scoped lang="scss">
.activity-board {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  align-items: center;
  padding: 20px;
  .stage {
    display: grid;
    place-items: center;
    min-height: 214px;
    container-type: inline-size;
  }
  .phone {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    flex-direction: column;
    width: 114px;
    height: 214px;
    border-radius: 19px;
    border: 4px solid var(--ink);
    background: var(--frost);
    font-size: 13px;
    box-shadow: 0 9px 22px var(--shadow);
    transition:
      width 0.32s var(--ease-out),
      height 0.32s var(--ease-out);
    &.landscape {
      width: min(214px, 100%);
      height: 114px;
      gap: 5px;
    }
    &.sleep {
      background: linear-gradient(140deg, var(--halo), var(--paper));
    }
    .toolbar {
      position: absolute;
      top: 6px;
      width: 30px;
      height: 5px;
      border-radius: 6px;
      background: var(--ink);
    }
  }
  .rows,
  .detail {
    width: 80%;
    display: grid;
    gap: 7px;
  }
  .rows i {
    height: 20px;
    background: var(--panel);
    border-radius: 5px;
    border-left: 18px solid var(--grid);
  }
  .rows i:first-child {
    border-left-color: var(--azure);
  }
  .detail i:first-child {
    height: 42px;
    border-radius: 5px;
    background: linear-gradient(135deg, var(--halo), var(--azure));
  }
  .detail i:last-child {
    width: 75%;
    height: 5px;
    background: var(--dim);
    border-radius: 4px;
  }
  .landscape .rows {
    grid-template-columns: repeat(3, 1fr);
  }
  .events {
    min-height: 196px;
    font-size: 13px;
    line-height: 2.02;
    b {
      font-size: 15px;
    }
    .new {
      color: var(--blue);
    }
  }
  @container lab (max-width:490px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.55fr);
    gap: 8px;
    padding: 12px 8px;
    .stage {
      min-height: 156px;
    }
    .phone {
      width: min(100%, 78px);
      height: 148px;
      border-width: 3px;
      border-radius: 14px;
      font-size: 11px;
    }
    .phone.landscape {
      height: 73px;
    }
    .rows i {
      height: 15px;
      border-left-width: 10px;
    }
    .events {
      font-size: clamp(10px, 3.5cqi, 12px);
      min-height: 154px;
      line-height: 2;
    }
  }
  @container lab (max-width:315px) {
    grid-template-columns: 1fr;
    .events {
      width: 100%;
      padding: 8px 16px;
      min-height: auto;
      background: var(--panel);
      border-radius: 12px;
      font-size: 12px;
    }
  }
}
</style>
