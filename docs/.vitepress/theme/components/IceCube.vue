<script setup lang="ts">
import { useSceneCanvas } from './useSceneCanvas'
import { rotate } from '../home/scene/geometry.js'

// A common rotation keeps the block faces parallel. The outer corners drift
// further than the core, leaving the silhouette slightly open.
const blocks = Array.from({ length: 64 }, (_, i) => {
  const x = (i % 4) - 1.5
  const y = (Math.floor(i / 4) % 4) - 1.5
  const z = Math.floor(i / 16) - 1.5
  const corner = Math.abs(x * y * z) > 3
  return { x, y, z, spread: corner ? 1.43 : 1.12, phase: i * 2.4 }
})

let pitch = -0.43
let yaw = -0.51
let drag: { id: number; x: number; y: number; pitch: number; yaw: number } | undefined
let dragged = false
let frost: CanvasPattern | null | undefined

// One tile of ground-glass grain, reused across the whole rotating cluster.
function grain(ctx: CanvasRenderingContext2D) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const texture = tile.getContext('2d')!
  const image = texture.createImageData(tile.width, tile.height)
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.random() * 255
    image.data.set([value, value, 255, 26], i)
  }
  texture.putImageData(image, 0, 0)
  return ctx.createPattern(tile, 'repeat')
}

const { canvas, redraw } = useSceneCanvas(({ ctx, width, height, time, dt, dark, still }) => {
  if (!drag && !still) yaw += dt * 0.33
  const m = rotate(pitch + 0.14 * Math.sin(time * 0.84), yaw, 0.36 + 0.16 * Math.sin(time * 0.55))
  // Leave room for the longest diagonal when a corner swings into view.
  const unit = Math.min(width, height) / 9.8
  const centers = blocks
    .map(({ x, y, z, spread, phase }) => {
      const gap = spread + 0.06 * Math.sin(time * 1.45 + phase)
      return {
        u: gap * (x * m[0] + y * m[3] + z * m[6]),
        v: gap * (x * m[1] + y * m[4] + z * m[7]),
        depth: gap * (x * m[2] + y * m[5] + z * m[8]),
      }
    })
    .sort((a, b) => a.depth - b.depth)

  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.scale(unit, unit)
  const shine = ctx.createLinearGradient(-0.45, -0.5, 0.5, 0.25)
  shine.addColorStop(0, '#ffffff')
  shine.addColorStop(0.33, '#b1eeff91')
  shine.addColorStop(0.65, '#7de8ff50')
  shine.addColorStop(1, '#f1feffef')
  const sides = [0, 3, 6].sort((a, b) => Math.abs(m[a + 2]) - Math.abs(m[b + 2]))
  for (const { u, v, depth } of centers) {
    const edge = Math.min(1, (u * u + v * v) / 10)
    const perspective = 1 + depth * 0.021
    ctx.save()
    ctx.translate(u * perspective, v * perspective)
    ctx.scale(perspective, perspective)

    for (const face of sides) {
      if (Math.abs(m[face + 2]) < 0.001) continue
      // Project the three camera-facing planes of each cube onto the canvas.
      const sign = Math.sign(m[face + 2])
      const a = (face + 3) % 9
      const b = (face + 6) % 9
      const nx = m[face] * sign
      const ny = m[face + 1] * sign
      const light = Math.max(0, nx * 0.43 - ny * 0.9)
      ctx.save()
      ctx.transform(m[a], m[a + 1], m[b], m[b + 1], nx / 2, ny / 2)

      const hue = 235 - light * 40 - edge * 29
      const lum = (dark ? 46 : 39) + light * 21 + edge * 23 + depth
      const tint = ctx.createRadialGradient(nx * 0.19, ny * 0.19, 0, 0, 0, 0.68)
      tint.addColorStop(0, `hsl(${hue + 4} 100% ${lum - 3}%)`)
      tint.addColorStop(0.55, `hsl(${hue} 100% ${lum + 5}%)`)
      tint.addColorStop(0.8, `hsl(${hue - 9} 100% ${lum + 12}%)`)
      tint.addColorStop(1, `hsl(${hue - 14} 100% ${lum + 28}%)`)

      ctx.beginPath()
      ctx.roundRect(-0.5, -0.5, 1, 1, 0.095)
      ctx.fillStyle = tint
      ctx.globalAlpha = 0.89 - edge * 0.18
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.lineWidth = 0.035
      ctx.strokeStyle = dark ? '#79dfffbd' : '#298bea99'
      ctx.stroke()

      // Thin reflected rim, with a bright streak that crosses the turning face.
      ctx.beginPath()
      ctx.roundRect(-0.469, -0.469, 0.938, 0.938, 0.078)
      ctx.lineWidth = 0.027
      ctx.strokeStyle = shine
      ctx.stroke()
      const reflection = Math.pow(
        Math.max(0, 0.61 * nx - 0.71 * ny + 0.35 * Math.abs(m[face + 2])),
        10,
      )
      if (reflection > 0.05) {
        ctx.fillStyle = `rgba(255,255,255,${reflection * 0.58})`
        ctx.fill()
      }
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
  frost ??= grain(ctx)
  if (frost) {
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = frost
    ctx.fillRect(0, 0, width, height)
  }
})

function start(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, pitch, yaw }
  dragged = false
  canvas.value?.setPointerCapture(event.pointerId)
}

function move(event: PointerEvent) {
  if (event.pointerId !== drag?.id) return
  const dx = event.clientX - drag.x
  const dy = event.clientY - drag.y
  if (!dragged && Math.hypot(dx, dy) < 5) return
  dragged = true
  const scale = Math.PI / canvas.value!.clientWidth
  pitch = drag.pitch - dy * scale
  yaw = drag.yaw + dx * scale
  redraw()
}

function finish(event: PointerEvent) {
  if (event.pointerId === drag?.id) drag = undefined
}

function click(event: MouseEvent) {
  // A simple tap on the homepage still opens the AI column.
  if (dragged) {
    event.preventDefault()
    event.stopPropagation()
    dragged = false
  }
}
</script>

<template>
  <canvas
    ref="canvas"
    class="ice-cube"
    aria-hidden="true"
    @pointerdown="start"
    @pointermove="move"
    @lostpointercapture="finish"
    @pointercancel="finish"
    @pointerup="finish"
    @click="click"
  />
</template>

<style scoped>
.ice-cube {
  display: block;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  filter: drop-shadow(0 12px 18px #0056c82b);
}
.ice-cube:active {
  cursor: grabbing;
}
</style>
