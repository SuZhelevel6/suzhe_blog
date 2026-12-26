<script setup lang="ts">
defineProps<{ index: number }>()
</script>

<template>
  <svg viewBox="0 0 124 70" aria-hidden="true" class="lab-badge">
    <g v-if="index === 0">
      <path d="M10 58h104" class="thin" />
      <g v-for="(h, i) in [9, 20, 39, 52, 30, 15, 6]" :key="i" class="level" :style="{ '--i': i }">
        <rect
          :x="13 + i * 14"
          :y="56 - h"
          width="10"
          :height="h"
          rx="2"
          :class="i === 3 ? 'solid' : 'mist'"
        />
      </g>
    </g>
    <g v-else-if="index === 1">
      <g v-for="i in 3" :key="i" :transform="'translate(' + (8 + i * 10) + ' ' + (2 + i * 4) + ')'">
        <rect width="46" height="47" rx="5" class="paper" />
        <path d="M10 11h18m-18 9h26m-26 9h21m-21 9h12" />
      </g>
      <g class="lens">
        <circle cx="82" cy="37" r="15" class="glass" />
        <path d="m93 48 12 12" stroke-width="4" />
      </g>
    </g>
    <g v-else-if="index === 2">
      <path d="M18 35h30q10 0 10-10v-4q0-8 10-8h33M58 29v17q0 10 10 10h33" class="thin" />
      <path class="route-dash" d="M18 35h30q10 0 10-10v-4q0-8 10-8h33" />
      <circle class="solid" cx="16" cy="35" r="7" />
      <path d="m55 23 12 12-12 12-12-12Z" class="paper" />
      <rect class="solid" x="93" y="5" width="16" height="16" rx="4" />
      <rect class="mist" x="93" y="48" width="16" height="16" rx="4" />
    </g>
    <g v-else-if="index === 3">
      <g class="rotate">
        <path d="M89 21a30 30 0 1 0 1 27" stroke-width="2.5" />
        <path d="m88 8 2 15-15-1" />
      </g>
      <rect class="mist" x="47" y="20" width="30" height="31" rx="5" />
      <path d="m54 35 6 6 11-12" stroke-width="3" />
    </g>
    <g v-else-if="index === 4">
      <rect class="paper" x="34" y="4" width="39" height="62" rx="8" />
      <path d="M48 10h10M51 60h5" />
      <g class="message">
        <path class="mist" d="M54 20h40q6 0 6 6v15q0 5-6 5H68l-10 7v-7h-4q-6 0-6-5V26q0-6 6-6Z" />
        <path d="M58 29h30m-30 8h21" />
      </g>
    </g>
    <g v-else>
      <path d="M11 7v52h103M11 43h103M11 25h103" class="thin" />
      <path d="M14 50 39 31 62 43 83 23 109 12" class="draw" stroke-width="2.5" />
      <circle
        v-for="(pair, i) in [
          [14, 50],
          [39, 31],
          [62, 43],
          [83, 23],
          [109, 12],
        ]"
        :key="i"
        :cx="pair[0]"
        :cy="pair[1]"
        r="4"
        :class="i === 4 ? 'solid' : 'paper'"
      />
    </g>
  </svg>
</template>

<style scoped lang="scss">
.lab-badge {
  display: block;
  width: min(80%, 124px);
  height: 74px;
  color: var(--blue);
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
  .thin {
    stroke: color-mix(in srgb, var(--blue) 28%, transparent);
  }
  .mist {
    fill: color-mix(in srgb, var(--azure) 23%, var(--panel));
  }
  .paper {
    fill: var(--panel);
  }
  .solid {
    fill: currentColor;
  }
  .glass {
    fill: color-mix(in srgb, var(--aqua) 25%, transparent);
    stroke-width: 3;
  }
  .route-dash {
    stroke-dasharray: 5 4;
  }
  .level,
  .rotate,
  .message,
  .lens {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform 0.45s var(--spring);
  }
  .level {
    transform-origin: bottom;
    transition-delay: calc(var(--i) * 25ms);
  }
  a:is(:hover, :focus-visible) & {
    .level {
      transform: scaleY(0.48);
      &:nth-child(2n) {
        transform: scaleY(1.2);
      }
    }
    .lens {
      transform: translate(-12px, -5px);
    }
    .route-dash {
      animation: route 1.2s linear infinite;
    }
    .rotate {
      transform: rotate(-85deg);
    }
    .message {
      transform: translate(5px, -5px);
    }
    .draw {
      animation: reveal 0.7s var(--ease-out);
    }
  }
}
@keyframes route {
  to {
    stroke-dashoffset: -36;
  }
}
@keyframes reveal {
  from {
    stroke-dasharray: 0 130;
  }
  to {
    stroke-dasharray: 130 0;
  }
}
</style>
