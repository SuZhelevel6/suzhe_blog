<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ kind: 'boot' | 'binder' }>()
const boot = [
  ['Bootloader', '引导程序准备启动环境，把 Linux 内核加载到内存并交出控制权。'],
  ['内核', '内核初始化内存管理、调度器与驱动，随后启动用户空间的第一个进程 init。'],
  ['init', 'init 解析启动脚本，按配置建立属性服务并启动 Zygote。'],
  ['Zygote', 'Zygote 准备应用运行环境、预加载常用资源，随后派生 system_server。'],
  ['系统服务', 'system_server 启动包管理、活动管理等系统服务，为启动桌面做准备。'],
  ['Launcher', '系统启动默认桌面应用。Launcher 加载应用列表，绘制首屏。'],
]
const binder = [
  ['客户端', '客户端已拿到远端服务的代理。代理把方法编号和参数打包成一次请求。'],
  ['驱动转发', 'Binder 驱动找到目标进程，把请求交给服务端的 Binder 线程。同步调用方等待结果。'],
  ['服务端', '服务端解包请求，调用目标方法，再把结果写入回复。'],
  ['返回结果', '回复经 Binder 驱动回到客户端，代理读取结果，调用线程继续执行。'],
]
const steps = computed(() => (props.kind === 'boot' ? boot : binder))
const selected = ref(0)
const last = computed(() => selected.value === steps.value.length - 1)
</script>

<template>
  <figure class="reader-figure process-path" data-pagefind-ignore="all">
    <figcaption>
      <b>{{ kind === 'boot' ? '从上电到桌面' : '一次同步 Binder 调用' }}</b>
      <span>{{ selected + 1 }} / {{ steps.length }}</span>
    </figcaption>
    <div v-if="kind === 'binder'" class="transaction" aria-hidden="true" :class="{ reply: last }">
      <span>进程 A</span><i></i><span>Binder 驱动</span><i></i><span>进程 B</span>
      <em :style="{ left: [0, 50, 100, 0][selected] + '%' }"></em>
    </div>
    <div :class="['path-steps', kind]" role="group" aria-label="过程分解">
      <button
        v-for="([name], i) in steps"
        :key="name"
        type="button"
        :aria-pressed="selected === i"
        :class="{ passed: i < selected }"
        @click="selected = i"
      >
        <span>0{{ i + 1 }}</span
        >{{ name }}
      </button>
    </div>
    <div class="demo-detail" aria-live="polite">{{ steps[selected][1] }}</div>
    <div class="path-controls">
      <button type="button" :disabled="selected === 0" @click="selected--">← 上一步</button>
      <button type="button" @click="selected = last ? 0 : selected + 1">
        {{ last ? '重新开始' : '下一步 →' }}
      </button>
    </div>
  </figure>
</template>

<style scoped lang="scss">
.process-path {
  .transaction {
    margin: 26px 9% 20px;
    display: grid;
    position: relative;
    grid-template-columns: 0 1fr 0 1fr 0;
    text-align: center;
    color: var(--dim);
    font-size: 12px;
    align-items: end;
    span {
      justify-self: center;
      white-space: nowrap;
      padding-bottom: 10px;
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        margin-left: -3px;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--blue);
      }
      &:first-child::after {
        left: 0;
      }
      &:nth-child(3)::after {
        left: 50%;
      }
      &:nth-child(5)::after {
        left: 100%;
      }
    }
    i {
      border-bottom: 1px solid var(--blue);
      margin-bottom: 3px;
      position: relative;
      &::after {
        content: '';
        position: absolute;
        bottom: -4px;
        left: 50%;
        width: 7px;
        height: 7px;
        border-style: solid;
        border-width: 1px 1px 0 0;
        border-color: var(--blue);
        transform: rotate(45deg);
      }
    }
    &.reply i::after {
      transform: rotate(-135deg);
    }
    em {
      position: absolute;
      bottom: -4px;
      width: 15px;
      height: 15px;
      margin-left: -7px;
      background: var(--blue);
      border-radius: 50%;
      border: 3px solid var(--paper);
      box-shadow: 0 0 10px var(--azure);
      transition: left 0.55s var(--ease-out);
    }
  }
  .path-steps {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    margin: 20px 0;
    &.boot {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    button {
      padding: 12px 10px;
      border-radius: 7px;
      background: var(--paper);
      color: var(--dim);
      display: flex;
      flex-direction: column;
      align-items: start;
      gap: 4px;
      font-size: 14px;
      transition:
        color 0.22s,
        background-color 0.26s;
      span {
        font-size: 11px;
        opacity: 0.82;
      }
      &:hover,
      &.passed {
        color: var(--blue);
        background: var(--wash);
      }
      &[aria-pressed='true'] {
        background: var(--blue);
        color: var(--bg);
      }
    }
    @media (max-width: 650px) {
      &,
      &.boot {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      button {
        font-size: 13px;
      }
    }
  }
  .path-controls {
    display: flex;
    justify-content: space-between;
    color: var(--blue);
    font-size: 14px;
    margin: 6px 0 -8px;
    button:disabled {
      opacity: 0.45;
      cursor: default;
    }
  }
}
</style>
