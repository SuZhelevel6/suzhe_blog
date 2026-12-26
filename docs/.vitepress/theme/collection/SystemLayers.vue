<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import ReadingPicks from '../home/ReadingPicks.vue'
import type { BlogEntry } from '../home/articles'
import { picks } from '../home/picks'

defineProps<{ pages: BlogEntry[] }>()
const layers = [
  { id: 'app', name: '应用', title: '应用开发', picks: [picks.anr, picks.flow] },
  { id: 'framework', name: '框架', title: '系统框架', picks: [picks.binder, picks.boot] },
  { id: 'kernel', name: '内核', title: '内核与驱动', picks: [picks.kernel, picks.tree] },
]
// The static page already has the correct layer before Vue arrives. Read the
// URL again on mount to pick up any early click, including on back navigation.
const selected = ref<string>()
const interactive = ref(false)
// Once mounted there is no need to keep hidden links in the live document.
const panels = computed(() =>
  selected.value ? layers.filter((layer) => layer.id === selected.value) : layers,
)
onMounted(async () => {
  const key = new URLSearchParams(location.search).get('layer')
  selected.value = layers.find((layer) => layer.id === key)?.id ?? 'app'
  await nextTick()
  document.dispatchEvent(new Event('sz:layers-ready'))
})

function choose(id: string) {
  interactive.value = true
  selected.value = id
  const url = new URL(location.href)
  url.searchParams.set('layer', id)
  history.replaceState(history.state, '', url)
}

const grid = Array.from({ length: 21 }, (_, i) => (i - 10) * 17)
const traces = Array.from({ length: 15 }, (_, i) => {
  const n = i - 7
  return 'M' + n * 12 + ' -101v8l' + -n * 3 + ' ' + (10 + Math.abs(n * 3)) + 'V-51'
}).join('')
const plane = 'matrix(.87 .431 -.87 .431 302 0)'
</script>

<template>
  <div class="system-layers" :data-selected="selected" :class="{ interactive }">
    <section class="system-lead" aria-label="Android 系统导览">
      <div class="system-inner">
        <div class="layer-copy">
          <a class="eyebrow" :href="withBase('/#areas')">Android 系统</a>
          <h1>拆开 Android，<br />看它怎样运转<span class="period">。</span></h1>
          <div class="layer-choices" role="group" aria-label="按层浏览推荐文章">
            <button
              v-for="layer in layers"
              :key="layer.id"
              type="button"
              :data-pick="layer.id"
              :aria-pressed="selected === undefined ? undefined : selected === layer.id"
              @click="choose(layer.id)"
            >
              {{ layer.name }}
            </button>
          </div>
        </div>

        <div class="system-art" aria-hidden="true">
          <svg viewBox="0 0 620 430" fill="none">
            <defs>
              <linearGradient id="die-clear" x2="1" y2="1">
                <stop stop-color="#e9fbff" />
                <stop offset=".16" stop-color="#8bc7ff" stop-opacity=".82" />
                <stop offset=".39" stop-color="#f1fbff" stop-opacity=".94" />
                <stop offset=".62" stop-color="#548dff" stop-opacity=".72" />
                <stop offset=".88" stop-color="#c0f5ff" stop-opacity=".85" />
                <stop offset="1" stop-color="#e4fcff" />
              </linearGradient>
              <linearGradient id="die-edge">
                <stop stop-color="#2354b1" />
                <stop offset=".014" stop-color="#91fcff" />
                <stop offset=".04" stop-color="#254cb4" />
                <stop offset=".41" stop-color="#699dff" />
                <stop offset=".47" stop-color="#9df7ff" />
                <stop offset=".5" stop-color="#c5faff" />
                <stop offset=".52" stop-color="#2768e3" />
                <stop offset=".55" stop-color="#163792" />
                <stop offset=".88" stop-color="#11326b" />
                <stop offset=".97" stop-color="#6087eb" />
                <stop offset="1" stop-color="#abfaff" />
              </linearGradient>
              <linearGradient id="die-wafer" x2="1" y2="1">
                <stop stop-color="#335fbc" />
                <stop offset=".25" stop-color="#73e3ff" />
                <stop offset=".54" stop-color="#194aca" />
                <stop offset=".96" stop-color="#081e5d" />
              </linearGradient>
              <linearGradient id="die-reflection" x2=".96" y2=".32">
                <stop offset=".1" stop-color="white" stop-opacity="0" />
                <stop offset=".35" stop-color="white" stop-opacity=".4" />
                <stop offset=".43" stop-color="white" stop-opacity=".08" />
                <stop offset=".46" stop-color="white" stop-opacity=".29" />
                <stop offset=".7" stop-color="white" stop-opacity="0" />
              </linearGradient>
              <rect id="die-face" x="-117" y="-117" width="234" height="234" rx="13" />
              <g id="die-sides">
                <use
                  v-for="h in 12"
                  :key="h"
                  href="#die-face"
                  :transform="'translate(0 ' + (13 - h) + ') ' + plane"
                  fill="url(#die-edge)"
                  :stroke="h === 1 || h === 7 ? '#92dcff' : 'none'"
                />
              </g>
              <g id="die-traces">
                <path :d="traces" stroke="currentColor" stroke-width="1.25" />
                <circle
                  v-for="j in 15"
                  :key="j"
                  :cx="(j - 8) * 12"
                  cy="-100"
                  r="2.2"
                  fill="#ddfbff"
                  stroke="#13367d"
                  stroke-width=".6"
                />
              </g>
              <pattern id="die-pins" width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="1.6" fill="#baf6ff" />
              </pattern>
            </defs>
            <g
              :transform="'translate(0 303) ' + plane"
              stroke="var(--blue)"
              opacity=".18"
              stroke-width=".7"
            >
              <path v-for="n in grid" :key="n" :d="'M' + n + ' -177v354 M-177 ' + n + 'h354'" />
            </g>
            <path
              stroke="var(--blue)"
              opacity=".42"
              stroke-dasharray="2 6"
              d="M140 93v227M462 93v227"
            />
            <g
              v-for="i in [2, 1, 0]"
              :key="i"
              class="die"
              :data-pick="layers[i].id"
              :style="{ '--level': 116 + i * 87 + 'px' }"
              @click="choose(layers[i].id)"
            >
              <use href="#die-sides" />
              <g :transform="plane">
                <use
                  href="#die-face"
                  :fill="i === 2 ? 'url(#die-wafer)' : 'url(#die-clear)'"
                  stroke="#e7fdff"
                  stroke-width="2"
                />
                <rect x="-110" y="-110" width="220" height="220" rx="9" stroke="#2368df" />
                <rect x="-107" y="-107" width="214" height="214" rx="7" stroke="#f8ffff" />
                <g v-for="side in 4" :key="side" :transform="'rotate(' + 90 * side + ')'">
                  <use v-if="i > 0" href="#die-traces" :color="i === 2 ? '#8edcff' : '#1850bd'" />
                  <path
                    v-else
                    stroke="#2554a2"
                    stroke-width="5"
                    stroke-dasharray="1.4 10.6"
                    d="M-84 -100H86"
                  />
                  <circle cx="96" cy="96" r="5" stroke="#daffff" stroke-width="2" fill="#1d48a8" />
                  <circle cx="96" cy="96" r="2" fill="#caffff" />
                </g>
                <g v-if="i === 0">
                  <rect
                    x="-76"
                    y="-69"
                    width="152"
                    height="138"
                    rx="11"
                    fill="#e5f6ff"
                    stroke="#2c68cd"
                    opacity=".8"
                  />
                  <path d="M-76 -44H76" stroke="#3578ca" stroke-width="1.4" />
                  <circle v-for="j in 3" :key="j" :cx="-72 + j * 10" cy="-56" r="2.7" fill="#1956ba" />
                  <rect x="-61" y="-26" width="50" height="53" rx="6" fill="#2869db" />
                  <path
                    d="M4 -23h44M4 -8h55M4 7h35M-58 47h115"
                    stroke="#225fc9"
                    stroke-width="5"
                    stroke-linecap="round"
                  />
                  <path
                    d="M-46 -11l-11 12 11 12M-28 -11l11 12-11 12M-34 -14l-6 30"
                    stroke="#dcfaff"
                    stroke-width="3"
                  />
                </g>
                <g v-else-if="i === 1">
                  <rect x="-58" y="-58" width="116" height="116" rx="9" fill="#1759d0" stroke="#fff" />
                  <rect
                    v-for="j in 9"
                    :key="j"
                    :x="-49 + ((j - 1) % 3) * 34"
                    :y="-49 + Math.floor((j - 1) / 3) * 34"
                    width="30"
                    height="30"
                    rx="3"
                    :fill="j === 5 ? '#dbffff' : j % 2 ? '#66b4ef' : '#3454ae'"
                    stroke="#a8f8ff"
                  />
                </g>
                <g v-else>
                  <rect
                    v-for="d in [58, 54, 50, 46, 42]"
                    :key="d"
                    :x="-d"
                    :y="-d"
                    :width="d * 2"
                    :height="d * 2"
                    rx="6"
                    fill="#153d91"
                    stroke="#95e8ff"
                  />
                  <rect x="-38" y="-38" width="76" height="76" fill="url(#die-pins)" />
                </g>
                <use href="#die-face" fill="url(#die-reflection)" />
              </g>
              <path d="M109 0 218 -54M305 98 447 28" stroke="#efffff" stroke-width="2.1" />
              <path d="M460 17 523 -14" stroke="var(--blue)" stroke-width="1.35" />
              <circle cx="460" cy="17" r="4.5" stroke="#effcff" stroke-width="1.4" fill="#245ee0" />
              <path d="M510 -12h108" stroke="transparent" stroke-width="48" />
              <text class="long" x="531" y="-13">{{ layers[i].id.toUpperCase() }}</text>
              <text class="short" x="531" y="-11">{{ layers[i].name }}</text>
            </g>
          </svg>
          <small>点击切换层级</small>
        </div>
      </div>
    </section>
    <div aria-live="polite" data-pagefind-ignore="all">
      <ReadingPicks
        v-for="layer in panels"
        :key="layer.id"
        :data-panel="layer.id"
        :pages="pages"
        :entries="layer.picks"
        :title="layer.title"
        :label="layer.id"
      />
    </div>
  </div>
</template>

<style lang="scss">
.suzhe-site {
  .system-lead {
    background: var(--cover);
    padding-top: var(--top);
    border-bottom: 1px solid var(--rule);
  }
  .system-inner {
    display: grid;
    grid-template-columns: 42% minmax(0, 1fr);
    align-items: center;
    width: var(--column);
    margin: auto;
    padding-bottom: clamp(15px, 2vw, 35px);
  }
  .layer-copy {
    .eyebrow {
      width: fit-content;
    }
    h1 {
      font-weight: 700;
      font-size: clamp(34px, 4.25vw, 62px);
      letter-spacing: -0.045em;
      line-height: 1.25;
      margin: clamp(16px, 1.8vw, 28px) 0;
    }
  }
  .layer-choices {
    display: flex;
    gap: clamp(14px, 2.25vw, 34px);
    button {
      min-height: 44px;
      min-width: 44px;
      font-size: clamp(16px, 1.46vw, 21px);
      padding-bottom: 6px;
      border-bottom: 2px solid transparent;
      color: var(--dim);
      &:hover {
        color: var(--blue);
      }
    }
  }
  .system-art {
    position: relative;
    width: 100%;
    svg {
      width: 100%;
      height: auto;
      overflow: visible;
    }
    small {
      position: absolute;
      right: 0;
      bottom: 1%;
      color: var(--dim);
      font-size: 12px;
      pointer-events: none;
    }
    .die {
      cursor: pointer;
      touch-action: manipulation;
      opacity: 0.62;
      transform: translateY(calc(var(--level) + 24px));
      &:hover {
        opacity: 0.86;
      }
    }
    text {
      fill: var(--blue);
      font-size: 15px;
      font-weight: 600;
      letter-spacing: 0.035em;
    }
    .short {
      display: none;
    }
  }
  .system-layers {
    .picks {
      display: none;
    }
    // Only deliberate interaction moves the layers. Deep links and restored
    // state get the final positions and contrast immediately.
    &.interactive .die {
      transition: transform 0.26s var(--ease-out);
    }
  }

  @each $layer in app, framework, kernel {
    // The head script seeds the first paint. Vue owns the wrapper thereafter.
    $initial: "html[data-initial-layer='#{$layer}']";
    @if $layer == app {
      $initial: 'html:not([data-initial-layer])';
    }
    #{$initial} & .system-layers:not([data-selected]),
    .system-layers[data-selected='#{$layer}'] {
      [data-panel='#{$layer}'] {
        display: block;
      }
      button[data-pick='#{$layer}'] {
        color: var(--blue);
        border-color: currentColor;
        font-weight: 700;
      }
      .die[data-pick='#{$layer}'] {
        opacity: 1;
        transform: translate(-17px, calc(var(--level) - 6px));
        filter: drop-shadow(0 10px 9px #235ad53b);
        // SVG groups are painted back to front.
        ~ .die {
          transform: translateY(calc(var(--level) - 24px));
        }
      }
    }
  }
  @media (max-width: 960px) {
    .system-art .long {
      display: none;
    }
    .system-art .short {
      display: block;
      font-size: 23px;
      fill: var(--ink);
    }
  }
  @media (max-width: 740px) {
    .system-inner {
      grid-template-columns: 1fr;
      padding-bottom: 23px;
    }
    .system-art {
      grid-row: 1;
      max-width: 420px;
      justify-self: center;
      small {
        font-size: 11px;
        bottom: -4%;
      }
    }
    .layer-copy {
      .eyebrow {
        font-size: 11px;
        margin-top: 8px;
      }
      h1 {
        font-size: clamp(28px, 8vw, 38px);
        margin: 10px 0;
      }
    }
  }
}
</style>
