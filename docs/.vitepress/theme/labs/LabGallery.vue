<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, ref } from 'vue'
import { aiNative } from '../collection/readingOrder'
import { pageLink } from '../home/articles'
import LabBadge from './LabBadge.vue'

const entries = [
  { title: '模型采样', load: () => import('./SamplingLab.vue') },
  { title: 'RAG 检索', load: () => import('./RetrievalLab.vue') },
  { title: 'Agent 选路', load: () => import('./AgentLab.vue') },
  { title: '断线恢复', load: () => import('./RecoveryLab.vue') },
  { title: '手机诊断', load: () => import('./PhoneLab.vue') },
  { title: '上线评测', load: () => import('./EvaluationLab.vue') },
].map(({ title, load }, index) => ({
  title,
  article: pageLink(aiNative.items[index][0]) + '#lab',
  component: defineAsyncComponent(load),
}))

const dialog = ref<HTMLDialogElement>()
const selected = ref(0)
const active = ref(false)
const body = ref<HTMLElement>()
const current = computed(() => entries[selected.value])

function open(event: MouseEvent, index: number) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (!dialog.value?.showModal) return
  event.preventDefault()
  selected.value = index
  active.value = true
  dialog.value.showModal()
}
async function shift(step: number) {
  selected.value = (selected.value + step + entries.length) % entries.length
  await nextTick()
  body.value?.scrollTo(0, 0)
}
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <section class="lab-gallery" aria-labelledby="lab-gallery-heading" data-pagefind-ignore="all">
    <div class="gallery-title">
      <h2 id="lab-gallery-heading">互动实验室</h2>
      <span>本地演示 · 无需密钥</span>
    </div>
    <div class="lab-grid-links">
      <a
        v-for="(entry, i) in entries"
        :key="entry.title"
        :href="entry.article"
        class="vp-raw"
        aria-haspopup="dialog"
        @click="open($event, i)"
      >
        <LabBadge :index="i" />
        <span
          >{{ entry.title }}<svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg
        ></span>
      </a>
    </div>
    <dialog
      ref="dialog"
      class="lab-popup"
      aria-label="互动实验室"
      @click.self="dialog?.close()"
      @close="active = false"
    >
      <div class="lab-shell">
        <div class="switcher" @keydown.left.prevent="shift(-1)" @keydown.right.prevent="shift(1)">
          <button type="button" aria-label="上一个实验" @click="shift(-1)">
            <svg class="icon" aria-hidden="true" style="transform: rotate(180deg)">
              <use href="#sz-arrow" />
            </svg>
          </button>
          <strong aria-live="polite"
            >{{ selected + 1 }}/{{ entries.length }} · {{ current.title }}</strong
          >
          <button type="button" aria-label="下一个实验" @click="shift(1)">
            <svg class="icon" aria-hidden="true"><use href="#sz-arrow" /></svg>
          </button>
          <a :href="current.article" @click="dialog?.close()">
            阅读原文<svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg>
          </a>
          <button autofocus type="button" aria-label="关闭实验" @click="dialog?.close()">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 5 14 14M5 19 19 5" />
            </svg>
          </button>
        </div>
        <div class="vp-doc lab-viewport" ref="body">
          <Suspense v-if="active" :key="selected">
            <component :is="current.component" />
            <template #fallback><div class="loading" role="status">正在打开实验…</div></template>
          </Suspense>
        </div>
      </div>
    </dialog>
  </section>
</template>

<style lang="scss">
html:has(.lab-popup[open]) {
  overflow: hidden;
}
.suzhe-site .sz-collection {
  .start-native {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    margin-top: 16px;
    min-height: 44px;
    color: var(--blue);
    font-weight: 600;
    .icon {
      width: 17px;
      transition: transform 0.3s var(--spring);
    }
    &:hover .icon {
      transform: translateX(5px);
    }
  }
  .aether-entry {
    margin-left: 24px;
  }
  .lab-gallery {
    margin-bottom: clamp(44px, 5vw, 72px);
    .gallery-title {
      display: flex;
      align-items: baseline;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 18px;
      span {
        font-size: 13px;
        color: var(--dim);
      }
    }
    h2 {
      font-size: clamp(21px, 1.65vw, 26px);
      letter-spacing: -0.035em;
      font-weight: 650;
    }
    .lab-grid-links {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: clamp(10px, 1.1vw, 18px);
      a {
        display: grid;
        justify-items: center;
        gap: 13px;
        padding: 19px 0 16px;
        border-radius: 15px;
        background: linear-gradient(145deg, var(--sky), var(--frost));
        border: 1px solid var(--edge);
        transition:
          transform 0.35s var(--spring),
          color 0.25s,
          box-shadow 0.36s;
        &:is(:hover, :focus-visible) {
          transform: translateY(-4px);
          color: var(--blue);
          box-shadow: 0 12px 25px var(--shadow);
          .icon {
            transform: translate(2px, -2px);
          }
        }
        &:active {
          transform: scale(0.97);
        }
      }
      span {
        display: flex;
        align-items: center;
        gap: 9px;
        font-weight: 550;
        font-size: 15px;
      }
      .icon {
        width: 14px;
        color: var(--dim);
        transition: transform 0.25s var(--spring);
      }
    }
    @media (max-width: 920px) {
      .lab-grid-links {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (max-width: 600px) {
      .gallery-title {
        justify-content: space-between;
        gap: 8px;
        span {
          font-size: 12px;
        }
      }
      .lab-grid-links {
        gap: 8px;
        a {
          padding: 11px 0 9px;
          gap: 6px;
          border-radius: 11px;
        }
        span {
          font-size: 13px;
          gap: 0;
        }
        .icon {
          display: none;
        }
        .lab-badge {
          height: 46px;
        }
      }
    }
  }
  .lab-popup {
    --paper: color-mix(in srgb, var(--panel) 55%, var(--bg));
    --wash: color-mix(in srgb, var(--blue) 8%, transparent);
    background: var(--bg);
    color: var(--ink);
    // Keep the arrows in place even when the next experiment has a shorter body.
    margin: max(3dvh, (100dvh - 870px) / 2) auto auto;
    padding: 0;
    border: 1px solid var(--rim);
    border-radius: 20px;
    box-shadow: 0 22px 95px #0415384a;
    width: min(760px, 95vw);
    max-width: 100%;
    max-height: 96dvh;
    overflow: hidden;
    &::backdrop {
      background: #07142685;
      backdrop-filter: blur(6px);
    }
    .lab-shell {
      display: flex;
      flex-direction: column;
      max-height: min(94dvh, 870px);
    }
    .switcher {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-bottom: 1px solid var(--rule);
      font-size: 15px;
      flex: none;
      strong {
        min-width: 11em;
        text-align: center;
      }
      button,
      a {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 44px;
        min-height: 44px;
        border-radius: 12px;
        &:hover {
          color: var(--blue);
          background: var(--frost);
        }
        &:focus-visible {
          outline-offset: -3px;
        }
      }
      .icon {
        width: 18px;
      }
      a {
        margin-left: auto;
        padding-inline: 10px;
        color: var(--blue);
        font-size: 14px;
        gap: 7px;
      }
    }
    .lab-viewport {
      overflow: auto;
      overscroll-behavior: contain;
    }
    .loading {
      min-height: 290px;
      display: grid;
      place-items: center;
      font-size: 14px;
    }
    .ai-lab {
      margin: 0;
      border: 0;
      border-radius: 0;
      overflow-wrap: anywhere;
    }
    @media (max-width: 520px) {
      border-radius: 14px;
      .switcher {
        gap: 1px;
        padding-inline: 3px;
        font-size: 13px;
        a {
          font-size: 12px;
          padding-inline: 3px;
          .icon {
            display: none;
          }
        }
        strong {
          width: 9.5em;
          min-width: 0;
        }
        button {
          min-width: 38px;
        }
      }
    }
  }
}
</style>
