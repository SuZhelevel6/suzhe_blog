import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { clamp, frameAt } from './model'

/** Visibility belongs to the actual stage, including inside the scrolling lab dialog. */
export function useStage(element: Ref<HTMLElement | undefined>) {
  const intersecting = ref(false),
    foreground = ref(true)
  const active = computed(() => intersecting.value && foreground.value)
  let observer: IntersectionObserver | undefined
  function sync() {
    foreground.value = !document.hidden
  }
  onMounted(() => {
    sync()
    document.addEventListener('visibilitychange', sync)
    if (element.value && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        intersecting.value = entries[entries.length - 1].isIntersecting
      })
      observer.observe(element.value)
    } else intersecting.value = true
  })
  onBeforeUnmount(() => {
    observer?.disconnect()
    document.removeEventListener('visibilitychange', sync)
  })
  return { active }
}

/** Frame-addressed transport. Draw on intent, never start a loop on mount. */
export function usePlayhead(
  active: Ref<boolean>,
  duration: Ref<number>,
  fps: Ref<number>,
  initial = 0,
) {
  const count = computed(() => Math.max(2, Math.round(duration.value * fps.value)))
  const frame = ref(initial),
    playing = ref(false)
  const elapsed = computed(() => frame.value / fps.value)
  // Quantise only for display. Repeated frame-rate changes must not accumulate rounding.
  let cursor = initial / fps.value
  let raf = 0
  function pause() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    playing.value = false
  }
  function seek(n: number) {
    pause()
    frame.value = clamp(Math.round(n), 0, count.value - 1)
    cursor = elapsed.value
  }
  function play(restart = false) {
    pause()
    if (!active.value) return
    if (restart || frame.value === count.value - 1) frame.value = 0
    const offset = frame.value
    const start = performance.now()
    playing.value = true
    function tick(now: number) {
      const value = offset + Math.floor((Math.max(0, now - start) * fps.value) / 1000)
      frame.value = Math.min(value, count.value - 1)
      cursor = elapsed.value
      if (value >= count.value) {
        pause()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
  function toggle() {
    if (playing.value) pause()
    else play()
  }
  watch(active, (value) => {
    if (!value) pause()
  })
  watch(
    fps,
    () => {
      pause()
      frame.value = frameAt(cursor, fps.value, count.value)
    },
    {
      flush: 'sync',
    },
  )
  watch(
    duration,
    (_, prev) => {
      pause()
      cursor *= duration.value / prev
      frame.value = frameAt(cursor, fps.value, count.value)
    },
    { flush: 'sync' },
  )
  onBeforeUnmount(pause)
  return { frame, count, elapsed, playing, seek, pause, play, toggle }
}
