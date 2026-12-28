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
    <g v-else-if="index === 6">
      <rect class="paper" x="6" y="8" width="36" height="48" rx="7" />
      <rect class="paper" x="82" y="8" width="36" height="48" rx="7" />
      <path d="M17 20h14m-14 8h8m68 13h14m-14 7h10M33 63h58" class="thin" />
      <path d="M27 36h69m-7-7 7 7-7 7" class="route-dash" />
      <rect class="solid message" x="49" y="27" width="26" height="18" rx="4" />
    </g>
    <g v-else-if="index === 7">
      <rect class="mist" x="29" y="5" width="37" height="60" rx="7" />
      <rect class="paper message" x="54" y="14" width="38" height="51" rx="6" />
      <path d="M63 26h19m-19 9h14m-9 22h10" />
      <path d="M100 15q23 17 0 35m0-9v9h9" />
    </g>
    <g v-else-if="index === 8">
      <path d="M6 17h113M6 53h113" class="thin" />
      <rect
        v-for="i in 4"
        :key="i"
        :x="i * 25 - 9"
        y="25"
        width="15"
        height="20"
        rx="3"
        :class="i === 4 ? 'solid message' : 'paper'"
      />
      <path d="M46 10v50m6-50v50" stroke-width="3" />
    </g>
    <g v-else-if="index === 9">
      <path d="M12 6v58m9-51h88m-88 15h88m-88 15h88m-88 15h88" class="thin" />
      <rect
        v-for="(value, i) of [42, 67, 30, 83]"
        :key="i"
        x="21"
        :y="8 + i * 15"
        :width="value"
        height="10"
        rx="3"
        :class="i === 1 ? 'solid' : 'mist'"
      />
      <path d="M77 4v62" class="route-dash" />
    </g>
    <g v-else-if="index === 10">
      <path class="thin" d="M6 15h112M6 55h112" />
      <path d="M10 15h23c16 0 6 40 25 40h14c22 0 4-40 26-40h15" class="draw" stroke-width="3" />
      <circle cx="20" cy="15" class="solid" r="7" />
      <circle cx="64" cy="55" class="paper" r="7" />
      <circle cx="104" cy="15" class="solid" r="7" />
    </g>
    <g v-else-if="index === 11">
      <rect class="mist" x="11" y="12" width="102" height="17" rx="4" />
      <rect class="solid" x="41" y="39" width="72" height="17" rx="4" />
      <g class="message">
        <path d="M41 5v60" stroke-width="2.5" />
        <circle class="paper" cx="41" cy="21" r="6" />
      </g>
    </g>
    <g v-else-if="index === 12">
      <g v-for="r in 3" :key="r">
        <rect
          v-for="i of 7"
          :key="i"
          :x="i * 15 - 12"
          :y="r * 17 - 5"
          width="12"
          height="12"
          rx="2"
          :class="r === 1 && i < 5 ? 'solid' : r === 2 && i === 3 ? 'glass' : 'mist'"
        />
      </g>
    </g>
    <g v-else-if="index === 13">
      <path d="M7 13h110M7 33h110M7 51h110" class="thin" />
      <path v-for="i of 11" :key="i" :d="'M' + (i * 10 + 2) + ' 13v6'" class="thin" />
      <rect class="mist" x="11" y="26" width="72" height="12" rx="3" />
      <rect class="mist" x="42" y="45" width="68" height="12" rx="3" />
      <path class="solid" d="m44 26 6 6-6 6-6-6z M86 45l6 6-6 6-6-6z" />
      <g class="lens">
        <path d="M66 10v52" />
        <path d="M60 6h12l-6 10z" class="solid" />
      </g>
    </g>
    <g v-else-if="index === 14">
      <path d="M13 43 62 24l49 19-49 19z" class="mist" />
      <path d="M13 33 62 14l49 19-49 19z" class="paper" />
      <g class="message">
        <path d="M13 23 62 4l49 19-49 19z" class="glass" />
        <ellipse cx="62" cy="23" rx="14" ry="6" class="solid" />
      </g>
    </g>
    <g v-else-if="index === 15">
      <path d="M15 7v51h96M15 58l94-46M35 58v-48M74 58v-48" class="thin" />
      <path d="M15 58C58 58 44 12 109 12" class="draw" stroke-width="3" />
      <path d="M15 58h43M109 12H44" stroke-dasharray="3 3" />
      <circle cx="58" cy="58" r="4" class="solid" />
      <circle cx="44" cy="12" r="4" class="solid" />
    </g>
    <g v-else-if="index === 16">
      <rect x="18" y="8" width="88" height="54" rx="6" class="mist" />
      <path d="M47 8v54M77 8v54M18 26h88M18 44h88" class="thin" />
      <g class="lens">
        <circle cx="68" cy="38" r="16" class="paper" />
        <circle cx="68" cy="38" r="10" class="solid" />
        <circle cx="65" cy="35" r="4" class="paper" />
      </g>
    </g>
    <g v-else-if="index === 17">
      <rect x="13" y="11" width="98" height="48" rx="6" class="paper" />
      <path d="M13 17q0-6 6-6h43v48H19q-6 0-6-6Z" class="mist" />
      <path d="m21 51 19-22 17 18 17-21 29 25z" class="glass" />
      <g class="message">
        <path d="M62 5v60" />
        <circle cx="62" cy="35" r="10" class="paper" />
        <path d="m59 32-3 3 3 3m6-6 3 3-3 3" />
      </g>
    </g>
    <g v-else-if="index === 18">
      <rect x="18" y="12" width="88" height="46" rx="5" class="mist" />
      <path d="M38 25v-3h28v3m-14-3v25m-6 0h12" stroke-width="3" />
      <path class="draw" d="M76 22v26" stroke-dasharray="3 4" />
      <path d="m90 44 2 20 5-7 8-2z" class="solid message" />
    </g>
    <g v-else-if="index === 19">
      <rect x="8" y="12" width="48" height="46" rx="6" class="paper" />
      <rect x="68" y="12" width="48" height="46" rx="6" class="mist" />
      <path d="M18 24h26m-26 9h16m44-9h26m-26 9h16" />
      <path d="m26 45 4 4 7-8m51 1 8 8m-8 0 8-8" stroke-width="2.6" />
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
