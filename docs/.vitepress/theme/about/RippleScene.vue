<script setup lang="ts">
import { useSceneCanvas } from '../components/useSceneCanvas'

let targetX = 0,
  targetY = 0,
  glanceX = 0,
  glanceY = 0
function glance(event: PointerEvent) {
  const rect = canvas.value!.getBoundingClientRect()
  targetX = (event.clientX - rect.left) / rect.width - 0.5
  targetY = (event.clientY - rect.top) / rect.height - 0.5
}
function rest() {
  targetX = targetY = 0
}
const pi = Math.PI
const rings = Array.from({ length: 20 }, (_, index) => ({
  radius: 77 + index * 22,
  phase: index * 0.72,
}))
const pearls = [1, 2, 4, 5, 6, 8, 9, 11, 12, 13, 14, 15, 17, 18].map((ring, i) => ({
  ring,
  angle: i * 2.4 + 0.54,
  speed: 0.48 - ring * 0.014,
  size: 3.4 + ((i * 7) % 5),
  blue: i % 3 === 1,
}))

function glow(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.save()
  ctx.scale(w, h)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = g
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

function face(ctx: CanvasRenderingContext2D, time: number, dark: boolean, scale: number) {
  ctx.save()
  ctx.scale(scale, scale)
  glow(ctx, 133, 40, dark ? '#a2cdff85' : '#174dbb87')
  glow(ctx, 82, 19, '#2755a888')
  ctx.save()
  ctx.translate(0, 13)
  glow(ctx, 62, 44, '#ffffffa8')
  ctx.restore()

  // The cap bobs through a fixed waterline; it never turns into a full sphere.
  const height = 53 + 6 * Math.sin(time * 1.9)
  ctx.beginPath()
  ctx.ellipse(0, 0, 56, height, 0, pi, 2 * pi)
  ctx.ellipse(0, 0, 56, 16, 0, 0, pi)
  const enamel = ctx.createRadialGradient(-13, -height * 0.68, 6, -5, -height * 0.43, 66)
  enamel.addColorStop(0, '#ffffff')
  enamel.addColorStop(0.52, '#f4fbff')
  enamel.addColorStop(0.82, dark ? '#a1bfee' : '#accffc')
  enamel.addColorStop(1, dark ? '#3564c0' : '#5698f2')
  ctx.fillStyle = enamel
  ctx.fill()
  ctx.strokeStyle = '#ffffffd9'
  ctx.lineWidth = 1.4
  ctx.stroke()
  ctx.fillStyle = '#08183c'
  const blink = 1 - 0.92 * Math.pow(Math.max(0, Math.cos(time * 1.54 - 2.8)), 110)
  ctx.translate(glanceX * 21, glanceY * 12)
  for (const x of [-12, 12]) {
    const h = 20 * blink
    ctx.beginPath()
    ctx.roundRect(x - 5, -height * 0.29 - h / 2, 10, h, 5)
    ctx.fill()
  }
  ctx.restore()
}

const { canvas } = useSceneCanvas(({ ctx, width, height, time, dark, dt, still }) => {
  const speed = 1 - Math.exp(-dt * 10)
  glanceX = still ? 0 : glanceX + (targetX - glanceX) * speed
  glanceY = still ? 0 : glanceY + (targetY - glanceY) * speed
  const scale = width / 1100
  const tilt = (height / width) * 0.87
  const wave = time * 1.9
  const lift = (i: number) => Math.sin(wave - rings[i].phase) * (8 + i * 0.12)
  ctx.translate(width / 2, height / 2)
  ctx.scale(scale, scale)
  glow(ctx, 540, 535 * tilt, dark ? '#1a4bcf56' : '#3a89ef44')
  glow(ctx, 235, 220 * tilt, dark ? '#6399ff40' : '#f6fdffaa')

  // Reflected light on the two lips of each ripple. A phase delay between
  // neighbouring rings makes the crest travel outwards without changing radius.
  const ridge = ctx.createLinearGradient(-490, 0, 490, 0)
  ridge.addColorStop(0, dark ? '#2e73ff' : '#165ef7')
  ridge.addColorStop(0.24, '#96f2ff')
  ridge.addColorStop(0.4, '#ffffff')
  ridge.addColorStop(0.56, '#82d8ff')
  ridge.addColorStop(0.76, '#ffffff')
  ridge.addColorStop(1, dark ? '#468bff' : '#2158d0')

  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i].radius
    const y = lift(i)
    const crest = 0.5 + 0.5 * Math.cos(wave - rings[i].phase)
    const opacity = (1 - (i / 20) ** 3) * (0.35 + crest * 0.61)
    function line(offset: number, size: number, material: string | CanvasGradient, alpha: number) {
      ctx.beginPath()
      ctx.ellipse(0, y + offset, r, r * tilt, 0, 0, pi * 2)
      ctx.strokeStyle = material
      ctx.globalAlpha = alpha * opacity
      ctx.lineWidth = size
      ctx.stroke()
    }
    line(2, 8, dark ? '#0a143c' : '#2c69ce', 0.12)
    line(1, 3.6, dark ? '#6b9afa' : '#2861bc', dark ? 0.29 : 0.44)
    line(-0.5, 2, ridge, dark ? 0.65 : 0.95)
    line(-2, 0.9, dark ? '#cfeaff' : '#ffffff', dark ? 0.46 : 0.77)
  }

  // Shallow depth of field along the near and far edges.
  ctx.globalAlpha = 1
  const fade = ctx.createLinearGradient(0, -height / scale / 2, 0, height / scale / 2)
  for (const [at, value] of [
    [0, 0],
    [0.16, 0.24],
    [0.39, 1],
    [0.6, 1],
    [0.85, 0.35],
    [1, 0],
  ]) {
    fade.addColorStop(at, `rgba(0,0,0,${value})`)
  }
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = fade
  ctx.fillRect(-550, -height / scale / 2, 1100, height / scale)
  ctx.globalCompositeOperation = 'source-over'

  for (const { ring, angle, speed, size, blue } of pearls) {
    const phase = angle + time * speed * 0.7
    const r = rings[ring].radius
    const depth = r * Math.sin(phase)
    const focus = (depth / 465) ** 2
    ctx.save()
    ctx.translate(r * Math.cos(phase), depth * tilt + lift(ring) - size * 0.55)
    ctx.globalAlpha = 1 - focus * 0.8
    glow(ctx, size * 2.3, size * 1.7, blue ? '#3c7bff88' : '#ffffffcf')
    const extent = size * (1 + focus * 1.6)
    const pearl = ctx.createRadialGradient(-size * 0.35, -size * 0.45, 0, 0, 0, extent)
    pearl.addColorStop(0, '#ffffff')
    pearl.addColorStop(0.51 - focus * 0.4, blue ? '#65d5ff' : '#fafdff')
    pearl.addColorStop(0.86 - focus * 0.45, blue ? '#2453ee' : '#8eb9fc')
    pearl.addColorStop(1, `rgba(52,122,220,${Math.max(0, 1 - focus * 6)})`)
    ctx.fillStyle = pearl
    ctx.beginPath()
    ctx.arc(0, 0, extent, 0, 2 * pi)
    ctx.fill()
    ctx.restore()
  }
  face(ctx, time, dark, width < 490 ? 1.18 : 1)
})
</script>

<template>
  <canvas ref="canvas" class="ripples" aria-hidden="true" @pointermove="glance" @pointerleave="rest" />
</template>

<style scoped>
.ripples {
  display: block;
  width: min(56vw, 680px, 80svh);
  aspect-ratio: 2.9;
  opacity: 0.9;
  max-width: none;
  margin-block: 10px 14px;
}
@media (max-width: 740px) {
  .ripples {
    width: min(82vw, 432px);
    aspect-ratio: 2.35;
    margin-block: 14px;
  }
}
</style>
