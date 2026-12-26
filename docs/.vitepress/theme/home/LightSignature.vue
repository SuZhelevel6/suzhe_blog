<script setup lang="ts">
import { useData } from 'vitepress'
import { onMounted, onUnmounted, ref, watch } from 'vue'

const { isDark } = useData()
const button = ref<HTMLButtonElement>()
let scene: ReturnType<typeof import('./scene/index.js').mountScene> | undefined

// Let the pre-rendered signature paint before allocating the mesh and WebGL
// context. A first click during the download is replayed once the scene exists.
let loading: Promise<void> | undefined
let idle: number | undefined
function start() {
  loading ??= import('./scene/index.js')
    .then(({ mountScene }) => {
      if (button.value) scene = mountScene(button.value, isDark.value)
    })
    .catch((error) => console.warn('保留静态签名', error))
  return loading
}
async function illuminate(event: MouseEvent) {
  if (!scene) await start()
  scene?.release(event)
}
onMounted(() => {
  if (window.requestIdleCallback) idle = window.requestIdleCallback(start, { timeout: 900 })
  else void start()
})
watch(isDark, (dark) => scene?.setDark(dark))
onUnmounted(() => {
  if (idle !== undefined) window.cancelIdleCallback(idle)
  scene?.dispose()
  scene = undefined
})
</script>

<template>
  <button
    class="signature"
    ref="button"
    type="button"
    aria-label="点亮 SuZhe 玻璃签名"
    @pointerenter="start"
    @focus="start"
    @click="illuminate"
  >
    <span class="signature-plate" aria-hidden="true">
      <svg class="circuit" viewBox="0 0 1560 660">
        <path
          v-for="i in 4"
          :key="i"
          :style="{ opacity: 1 / i }"
          :transform="'translate(0 ' + (i - 1) * 14 + ')'"
          d="M0 329H182L238 273H435L491 329H658L714 385H951L1007 329H1177L1214 292H1290L1327 329H1560"
        />
      </svg>
      <span class="pen-ink">
        <span class="static-ink"></span>
        <canvas />
      </span>
      <i class="spark"></i><i class="spark"></i>
    </span>
    <span class="tap-label">
      <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="m4 4 16 6-7 2-3 7zM13 13l6 6" />
      </svg>
      点亮签名
    </span>
  </button>
</template>

<style lang="scss">
.suzhe-site .signature {
  width: 109%;
  justify-self: end;
  position: relative;
  margin-right: -4%;
  aspect-ratio: 1560 / 660;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  .signature-plate,
  .circuit,
  .pen-ink,
  canvas,
  .static-ink {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .circuit {
    fill: none;
    stroke: var(--blue);
    stroke-width: 1.75;
    opacity: 0.52;
    mask-image: linear-gradient(90deg, transparent, black 22%, black 78%, transparent);
  }
  .pen-ink {
    filter: drop-shadow(1px 0.4vw 0.34vw #4a91ef48) drop-shadow(0 1.1vw 0.85vw #175ba72e);
  }
  // Same 1560 × 660 projection as the live shader, including its idle lighting.
  .static-ink {
    background: url('./scene/ink-light.webp') center / contain no-repeat;
    html.dark & {
      background-image: url('./scene/ink-dark.webp');
    }
  }
  &.rendered .static-ink {
    display: none;
  }
  &:not(.rendered) .spark {
    width: 16%;
    background: radial-gradient(circle, #fff 3%, #c2f9ffdd 17%, #6cbaff66 41%, transparent 70%);
  }
  .spark {
    position: absolute;
    width: 12%;
    aspect-ratio: 1;
    transform: translate(-50%, -50%) rotate(-12deg);
    background: radial-gradient(circle, #fff 1%, #c2f9ffb0 16%, #6cbaff40 42%, transparent 70%);
    mix-blend-mode: screen;
    opacity: 0;
    &::before,
    &::after {
      content: '';
      position: absolute;
      inset: 48% 7%;
      background: white;
      clip-path: polygon(0 50%, 50% 26%, 100% 50%, 50% 74%);
    }
    &::after {
      transform: rotate(90deg) scaleX(0.68);
    }
  }
  .tap-label {
    position: absolute;
    right: 4%;
    bottom: -2%;
    font-size: 12px;
    display: flex;
    gap: 7px;
    align-items: center;
    color: var(--dim);
    .icon {
      width: 15px;
      height: 15px;
    }
  }
  &:hover .tap-label {
    color: var(--blue);
  }
  @media (max-width: 740px) {
    grid-row: 1;
    justify-self: center;
    width: min(calc(100% + var(--side) * 2), 570px);
    margin: 0 0 20px;
    .tap-label {
      right: var(--side);
      bottom: -7%;
      font-size: 11px;
    }
  }
}
</style>
