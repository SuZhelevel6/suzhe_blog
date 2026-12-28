<script setup lang="ts">
const paths = {
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 7.8v.15',
  pause: 'M9 6v12M15 6v12',
  play: 'M7 5l11 7-11 7Z',
  down: 'M12 4v16m-7-7 7 7 7-7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  left: 'm15 6-6 6 6 6',
  right: 'm9 6 6 6-6 6',
  close: 'M6 6l12 12M6 18 18 6',
  chat: 'M20.7 11.5c0 4.7-3.9 8.3-8.8 8.3-1.5 0-2.7-.3-4-.8l-5.3 1.7 1.7-5.2a8.2 8.2 0 0 1-1.1-4c0-4.6 4-8.2 8.7-8.2 4.9 0 8.8 3.6 8.8 8.2ZM8 10h8M8 13.5h5',
  layers: 'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7.5 3v4m9-4v4m-13 3h17M8 14h.1M12 14h.1M16 14h.1M8 17.5h.1M12 17.5h.1',
  pulse: 'M2 12h4l3-9 5.5 18 3-9H22',
  save: 'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  shuffle: 'M3 6h2q3 0 7 6t7 6h2m-3-3 3 3-3 3M3 18h2q2.5 0 5-3.5m4-5Q16 6 19 6h2m-3-3 3 3-3 3',
}
defineProps<{ icon: keyof typeof paths }>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[icon]" />
  </svg>
</template>
