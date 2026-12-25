import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useData } from 'vitepress'

interface Frame {
  width: number
  height: number
  time: number
  dt: number
  dark: boolean
  still: boolean
}

interface Scene {
  paint: (frame: Frame) => void
  dispose?: () => void
}

export function useSceneCanvas(paint: (frame: Frame & { ctx: CanvasRenderingContext2D }) => void) {
  return useCanvasLoop((el) => {
    const ctx = el.getContext('2d')
    if (!ctx) return
    return {
      paint(frame) {
        const { width, height } = frame
        ctx.setTransform(el.width / width, 0, 0, el.height / height, 0, 0)
        ctx.clearRect(0, 0, width, height)
        ctx.save()
        paint({ ...frame, ctx })
        ctx.restore()
      },
    }
  })
}

// Decorative scenes share the page's motion preference and stop when off screen.
export function useCanvasLoop(
  setup: (el: HTMLCanvasElement, redraw: () => void) => Scene | undefined,
  {
    fps = 30,
    ratio = (w: number, h: number, dpr: number) =>
      Math.min(dpr, 2.5, Math.sqrt(1_600_000 / (w * h))),
  } = {},
) {
  const { isDark } = useData()
  const canvas = ref<HTMLCanvasElement>()
  let invalidate = () => {}
  let dispose = () => {}

  onMounted(() => {
    const el = canvas.value!
    const scene = setup(el, () => invalidate())
    if (!scene) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let visible = false
    let id = 0
    let time = 0
    let last = 0

    const draw = (now: number) => {
      id = 0
      if (!visible || document.hidden || !width || !height) return
      const still = motion.matches
      if (!last || now - last >= 1000 / fps - 1 || still) {
        const dt = last && !still ? Math.min((now - last) / 1000, 0.1) : 0
        last = now
        time += dt
        scene.paint({ width, height, time, dt, dark: isDark.value, still })
      }
      if (!still) id = requestAnimationFrame(draw)
    }

    invalidate = () => {
      last = 0
      if (!visible || document.hidden) {
        cancelAnimationFrame(id)
        id = 0
      } else if (!id) {
        id = requestAnimationFrame(draw)
      }
    }
    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width
      height = entry.contentRect.height
      const dpr = ratio(width, height, window.devicePixelRatio || 1)
      el.width = Math.max(1, Math.round(width * dpr))
      el.height = Math.max(1, Math.round(height * dpr))
      invalidate()
    })
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      invalidate()
    })
    resize.observe(el)
    observer.observe(el)
    document.addEventListener('visibilitychange', invalidate)
    motion.addEventListener('change', invalidate)
    dispose = () => {
      visible = false
      cancelAnimationFrame(id)
      resize.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', invalidate)
      motion.removeEventListener('change', invalidate)
      scene.dispose?.()
    }
  })
  watch(isDark, () => invalidate())
  onUnmounted(() => dispose())
  return { canvas, redraw: () => invalidate() }
}
