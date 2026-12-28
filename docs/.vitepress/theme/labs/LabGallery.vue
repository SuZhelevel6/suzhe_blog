<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { experiments, motionExperiments, motionTopic, nativeExperiments } from './experiments'
import LabBadge from './LabBadge.vue'

const props = defineProps<{ full?: boolean }>()
const topics = ['全部', ...new Set(experiments.map((e) => e.topic))]
const filter = ref(props.full ? '全部' : 'AI Native')
const entries = computed(() =>
  !props.full
    ? filter.value === motionTopic
      ? motionExperiments
      : nativeExperiments
    : experiments.filter((item) => filter.value === '全部' || item.topic === filter.value),
)

const dialog = ref<HTMLDialogElement>()
const selected = ref(0)
const active = ref(false)
const body = ref<HTMLElement>()
const current = computed(() => entries.value[selected.value] || entries.value[0])
function syncUrl() {
  if (!props.full) return
  const url = new URL(location.href)
  if (filter.value === '全部') url.searchParams.delete('topic')
  else url.searchParams.set('topic', filter.value)
  if (active.value) url.searchParams.set('lab', current.value.id)
  else url.searchParams.delete('lab')
  history.replaceState(history.state, '', url)
}
function filterBy(topic: string) {
  filter.value = topic
  selected.value = 0
  syncUrl()
}
function select(index: number) {
  selected.value = index
  active.value = true
  dialog.value?.showModal()
  nextTick(() => body.value?.scrollTo(0, 0))
  syncUrl()
}
function close() {
  if (!dialog.value?.isConnected) return
  active.value = false
  syncUrl()
}
onMounted(() => {
  if (!props.full) return
  const params = new URLSearchParams(location.search)
  const topic = params.get('topic')
  if (topic && topics.includes(topic)) filter.value = topic
  const key = params.get('lab')
  const match = entries.value.findIndex((item) => item.id === key)
  if (match >= 0 && dialog.value?.showModal) select(match)
})

function open(event: MouseEvent, index: number) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (!dialog.value?.showModal) return
  event.preventDefault()
  select(index)
}
async function shift(step: number) {
  selected.value = (selected.value + step + entries.value.length) % entries.value.length
  syncUrl()
  await nextTick()
  body.value?.scrollTo(0, 0)
}
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <section
    class="lab-gallery"
    :class="{ 'all-labs': full }"
    aria-label="互动实验室"
    :data-pagefind-ignore="full ? undefined : 'all'"
  >
    <div v-if="full" class="gallery-filter" aria-label="实验分类" role="group">
      <button
        type="button"
        v-for="topic of topics"
        :key="topic"
        :aria-pressed="filter === topic"
        @click="filterBy(topic)"
      >
        {{ topic }}
      </button>
      <span aria-live="polite">{{ entries.length }} 个实验</span>
    </div>
    <div v-else class="gallery-title">
      <h2 id="lab-gallery-heading">互动实验室</h2>
      <div class="lab-series" role="group" aria-label="AI 实验分类">
        <button
          v-for="name in ['AI Native', motionTopic]"
          :key="name"
          type="button"
          :aria-pressed="filter === name"
          @click="filter = name"
        >
          {{ name }}
        </button>
      </div>
      <a :href="withBase('/labs/')" class="see-labs">全部实验 →</a>
    </div>
    <div class="lab-grid-links">
      <a
        v-for="(entry, i) in entries"
        :key="entry.id"
        :href="entry.article"
        class="vp-raw"
        aria-haspopup="dialog"
        @click="open($event, i)"
      >
        <LabBadge :index="entry.badge" />
        <small v-if="full">{{ entry.topic }}</small>
        <span
          >{{ entry.title }}<svg class="icon" aria-hidden="true"><use href="#sz-up-right" /></svg
        ></span>
        <p v-if="full">{{ entry.question }}</p>
      </a>
    </div>
    <dialog
      ref="dialog"
      class="lab-popup"
      aria-label="互动实验室"
      @click.self="dialog?.close()"
      @close="close"
      data-pagefind-ignore="all"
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
  .ai-entries {
    display: flex;
    flex-wrap: wrap;
    gap: 0 22px;
    margin-top: 16px;
    .start-native {
      margin-top: 0;
    }
  }
  .lab-gallery {
    margin-bottom: clamp(44px, 5vw, 72px);
    .lab-series {
      display: flex;
      gap: 5px;
      button {
        min-height: 44px;
        padding: 6px 12px;
        border-radius: 10px;
        font-size: 14px;
        color: var(--dim);
        font-weight: 550;
        &[aria-pressed='true'],
        &:hover {
          color: var(--blue);
          background: var(--wash);
        }
      }
      @media (max-width: 600px) {
        width: 100%;
        order: 3;
        button {
          flex: 1;
        }
      }
    }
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
    .see-labs {
      margin-left: auto;
      color: var(--blue);
      font-size: 14px;
      line-height: 2.5;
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
  .lab-gallery.all-labs {
    .gallery-filter {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
      margin-bottom: 26px;
      span {
        margin-left: auto;
        font-size: 13px;
        color: var(--dim);
      }
      button {
        font-size: 14px;
        color: var(--dim);
        padding: 9px 17px;
        min-height: 44px;
        border-radius: 28px;
        &:hover {
          color: var(--blue);
          background: var(--frost);
        }
        &[aria-pressed='true'] {
          color: var(--reverse);
          background: var(--pill);
        }
      }
    }
    .lab-grid-links {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(14px, 2vw, 28px);
      a {
        position: relative;
        grid-template-columns: 1fr auto;
        grid-template-rows: auto 1fr auto;
        align-items: center;
        justify-items: start;
        padding: clamp(20px, 2vw, 30px);
        gap: 12px 6px;
        background: linear-gradient(144deg, var(--panel) 35%, var(--frost));
        .lab-badge {
          width: clamp(68px, 7vw, 104px);
          grid-column: 2;
          grid-row: 1/3;
          justify-self: end;
        }
        small {
          font-size: 12px;
          color: var(--blue);
          letter-spacing: 0.04em;
        }
        span {
          font-size: clamp(17px, 1.47vw, 22px);
          line-height: 1.4;
          letter-spacing: -0.025em;
          align-self: start;
        }
        .icon {
          display: none;
        }
        p {
          grid-column: 1/-1;
          color: var(--dim);
          font: 400 15px/1.6 var(--body-font);
          margin: 0;
        }
      }
    }
    @media (max-width: 1050px) {
      .lab-grid-links {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 680px) {
      .lab-grid-links {
        grid-template-columns: minmax(0, 1fr);
      }
      .gallery-filter {
        gap: 4px;
        button {
          padding-inline: 12px;
          font-size: 13px;
        }
      }
      .lab-grid-links a {
        gap: 6px 10px;
        padding: 18px;
        border-radius: 15px;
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
    .reader-figure {
      font: 400 15px/1.7 var(--sz-font);
      padding: 18px;
      margin: 0;
      figcaption,
      .demo-choice {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      figcaption b {
        font-size: 16px;
        color: var(--ink);
      }
      .demo-choice button {
        padding: 10px;
        border: 0;
        background: var(--frost);
        cursor: pointer;
        border-radius: 8px;
        color: var(--ink);
      }
      .demo-choice button[aria-pressed='true'] {
        background: var(--blue);
        color: var(--bg);
      }
      .demo-detail {
        margin-top: 12px;
        font-size: 14px;
        color: var(--dim);
      }
    }
    .subscription {
      margin: 0;
      border: 0;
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
          width: auto;
          flex: 1;
          text-wrap: balance;
          min-width: 0;
        }
        button {
          min-width: 38px;
          flex-shrink: 0;
        }
      }
    }
  }
}
</style>
