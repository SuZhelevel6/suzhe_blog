<script setup lang="ts">
import { timeLabel } from './model'
withDefaults(
  defineProps<{
    frame: number
    count: number
    fps: number
    playing: boolean
    disabled?: boolean
    origin?: number
    scrub?: boolean
  }>(),
  { origin: 0, scrub: true },
)
defineEmits<{ seek: [number]; toggle: [] }>()
</script>
<template>
  <div class="motion-transport" role="group" aria-label="逐帧控制">
    <input
      v-if="scrub"
      :value="frame"
      type="range"
      :max="count - 1"
      min="0"
      step="1"
      aria-label="当前帧"
      :aria-valuetext="'第 ' + (origin + frame) + ' 帧'"
      :disabled="disabled"
      @input="$emit('seek', Number(($event.target as HTMLInputElement).value))"
    />
    <div class="motion-buttons">
      <button
        type="button"
        :disabled="disabled || frame <= 0"
        aria-label="上一帧"
        @click="$emit('seek', frame - 1)"
      >
        <svg viewBox="0 0 24 24"><path d="M5 4h2v16H5zM19 4 8 12l11 8Z" /></svg>
      </button>
      <button type="button" class="lab-main" :disabled="disabled" @click="$emit('toggle')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path :d="playing ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M5 3l15 9-15 9Z'" /></svg
        >{{ playing ? '暂停' : frame === count - 1 ? '重播' : '播放' }}
      </button>
      <button
        type="button"
        :disabled="disabled || frame === count - 1"
        aria-label="下一帧"
        @click="$emit('seek', frame + 1)"
      >
        <svg viewBox="0 0 24 24"><path d="M17 4h2v16h-2zM5 4l11 8-11 8Z" /></svg>
      </button>
      <output class="motion-stamp"
        ><b>F{{ String(frame + origin).padStart(3, '0') }}</b>
        {{ timeLabel(frame + origin, fps) }}</output
      >
    </div>
  </div>
</template>
