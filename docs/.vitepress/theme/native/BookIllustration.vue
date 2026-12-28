<template>
  <svg class="book-art" viewBox="0 0 420 232" fill="none" aria-hidden="true">
    <defs>
      <pattern id="atlas-grid" width="15" height="15" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.9" fill="var(--blue)" opacity=".27" />
      </pattern>
      <linearGradient id="atlas-page" x2=".65" y2="1">
        <stop stop-color="var(--panel)" />
        <stop offset="1" stop-color="var(--frost)" />
      </linearGradient>
      <linearGradient id="atlas-ink" x2=".2" y2="1">
        <stop stop-color="var(--aqua)" />
        <stop offset="1" stop-color="var(--blue)" />
      </linearGradient>
      <path
        id="atlas-paper"
        d="M52 127Q113 91 205 139Q290 91 358 127L318 185Q263 157 205 197Q138 158 92 185Z"
      />
    </defs>
    <rect x="10" y="18" width="394" height="196" fill="url(#atlas-grid)" />
    <g stroke-linejoin="round" stroke-linecap="round">
      <use
        href="#atlas-paper"
        y="12"
        fill="url(#atlas-ink)"
        stroke="var(--blue)"
        stroke-width="5"
      />
      <use
        v-for="y in [9, 6, 3, 0]"
        :key="y"
        href="#atlas-paper"
        :y="y"
        fill="url(#atlas-page)"
        stroke="var(--azure)"
        stroke-width=".9"
      />
      <path
        d="M205 139Q178 96 82 91L104 154Q157 152 205 197Z"
        fill="url(#atlas-page)"
        stroke="var(--azure)"
      />
      <path
        d="M205 139Q244 96 334 91L306 154Q255 152 205 197Z"
        fill="url(#atlas-page)"
        stroke="var(--azure)"
      />
      <path d="M205 139V197" stroke="var(--blue)" stroke-width="1.5" />
      <path
        d="M120 117Q161 122 186 141M125 128Q161 131 186 150M128 139Q155 143 171 151M230 141Q266 119 298 117M230 150Q262 132 296 128M230 158Q246 149 263 145"
        stroke="var(--azure)"
        opacity=".66"
        stroke-width="1.8"
      />
      <g stroke="var(--blue)" stroke-width="1.5">
        <path
          d="M204 122V84M204 103Q172 103 172 71V51H134M204 90Q236 90 236 69V43H270M204 84V22M172 75H120L95 50M236 69H293L313 49"
        />
        <path
          d="M134 51V25M270 43L288 25M204 69L184 27M123 98V75M295 99V69"
          stroke-dasharray="2 4"
          opacity=".62"
        />
        <g fill="var(--panel)">
          <circle
            v-for="([x, y], i) in [
              [134, 51],
              [204, 22],
              [204, 84],
              [313, 49],
              [236, 69],
              [123, 98],
              [172, 75],
              [288, 25],
            ]"
            :key="i"
            :cx="x"
            :cy="y"
            r="4"
          />
        </g>
        <g fill="url(#atlas-ink)">
          <circle cx="95" cy="50" r="7" />
          <circle cx="270" cy="43" r="7" />
          <circle cx="204" cy="67" r="9" />
          <circle cx="295" cy="99" r="4" />
        </g>
      </g>
    </g>
  </svg>
</template>
