<script setup lang="ts">
import { useCanvasLoop } from './useSceneCanvas'
import { createGlacier, pixelRatioFor } from '../home/scene/glacier.js'

const { canvas } = useCanvasLoop(
  (el, redraw) => {
    const gl = el.getContext('webgl2', {
      antialias: false,
      depth: false,
      powerPreference: 'low-power',
    })
    if (!gl) return
    let ice: ReturnType<typeof createGlacier> | undefined
    let mix: number | undefined

    function restore() {
      try {
        ice = createGlacier(gl)
        el.style.opacity = ''
        redraw()
      } catch {
        el.style.opacity = '0'
      }
    }
    function lost(event: Event) {
      event.preventDefault()
      ice = undefined
      el.style.opacity = '0'
    }
    restore()
    if (!ice) return
    el.addEventListener('webglcontextlost', lost)
    el.addEventListener('webglcontextrestored', restore)

    return {
      paint({ time, dt, dark, still }) {
        if (!ice) return
        if (still || mix === undefined) mix = Number(dark)
        else mix += (Number(dark) - mix) * (1 - Math.exp(-dt * 5))
        gl.viewport(0, 0, el.width, el.height)
        ice.draw(time, mix, 0.61)
      },
      dispose() {
        el.removeEventListener('webglcontextlost', lost)
        el.removeEventListener('webglcontextrestored', restore)
        ice?.dispose()
      },
    }
  },
  { fps: 20, ratio: pixelRatioFor },
)
</script>

<template>
  <canvas ref="canvas" class="glacier" />
</template>
