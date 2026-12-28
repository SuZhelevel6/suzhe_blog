import { conversations, days, depth, fmt, sum, total } from '../year-review/data'
import { depthTotals, hours } from './facts'

export const families = [
  ['Grok', 2296, '#65d6ff'], ['Composer', 860, '#c592ff'], ['GPT', 94, '#ffb15f'],
  ['Kimi', 49, '#7efada'], ['Claude', 23, '#ff806b'], ['Gemini', 18, '#ffd894'],
] as const
export const active = sum(days)
export const homeView = { yaw: 0, pitch: 0.31, zoom: 1, time: 0 }
export type View = typeof homeView
const { cos, sin, PI, sqrt, floor } = Math
const tau = 2 * PI
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (x: number) => x * x * (3 - 2 * x)

function seeded() {
  let n = total * 365 + conversations
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}

// All exports and live frames sample the same seamless, domain-warped terrain.
function terrain() {
  const rand = seeded()
  const field = Float32Array.from({ length: 256 * 256 }, rand)
  function noise(x: number, y: number, period: number) {
    const i = floor(x), j = floor(y)
    const a = i & (period - 1), b = (i + 1) & (period - 1)
    const c = (j & 255) * 256, d = ((j + 1) & 255) * 256
    const f = smooth(x - i)
    return lerp(lerp(field[c + a], field[c + b], f), lerp(field[d + a], field[d + b], f), smooth(y - j))
  }
  const w = 1536, h = 768
  // Two identical copies per row allow continuous travel across the seam.
  const texture = new Uint8Array(w * h * 2)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h
      const a = noise(u * 8, v * 5, 8)
      const b = noise(u * 16 + a, v * 8 + 1.6 * a, 16)
      const t = u + 0.09 * a + 0.025 * b
      const p = v + 0.13 * a + 0.08 * b + 0.024 * noise(t * 32, v * 20, 32)
      const m = noise(t * 64, p * 74, 64)
      const f = noise(t * 128, p * 164, 128)
      const g = p + 0.009 * m + 0.002 * f
      const ridges = 0.09 * sin(131 * g) + 0.052 * sin(351 * g) + 0.04 * sin(827 * g)
      const contrast = clamp(Math.min(v, 1 - v) * 14)
      const height = lerp(0.57, clamp(0.34 * b + 0.31 * noise(t * 16, g * 28, 16) + 0.19 * m + 0.16 * f + ridges), contrast)
      texture[y * w * 2 + x] = texture[y * w * 2 + w + x] = 255 * height
    }
  }
  return { w, h, texture }
}

// Palette lookup combines the grazing light, a dim night side and a warm sunrise.
function lighting() {
  const table = new Uint32Array(256 * 256)
  for (let i = 0; i < 256; i++) {
    const light = i / 255
    const amber = smooth(clamp((light - 0.63) * 3.6))
    for (let j = 0; j < 256; j++) {
      const t = j / 255
      const v = (0.08 + 2.0 * t * t) * (0.145 + 1.51 * light ** 2)
      const r = Math.min(255, 3 + v * lerp(78 - 42 * light, 239, amber))
      const g = Math.min(255, 5 + v * lerp(24 + 174 * light, 150, amber))
      const b = Math.min(255, 18 + v * lerp(194, 92, amber))
      table[i * 256 + j] = (255 << 24) | (b << 16) | (g << 8) | r
    }
  }
  return table
}

function orbits() {
  const rand = seeded()
  const peak = Math.max(...hours)
  const groups: number[][] = [[], [], [], [], []]
  function put(group: number, t: number, radius: number, y: number, color: number, alpha: number, glow = 0) {
    groups[group].push(cos(t) * radius, y, sin(t) * radius, color >> 16, (color >> 8) & 255, color & 255, alpha, glow)
  }

  // With no message IDs or dates, only cohort sizes have a real-world meaning.
  const positions = Array.from({ length: conversations }, (_, i) => i)
  for (let i = positions.length - 1; i > 0; i--) {
    const j = floor(rand() * (i + 1))
    const value = positions[i]
    positions[i] = positions[j]
    positions[j] = value
  }
  let index = 0
  depth.forEach((amount, band) => {
    for (let i = 0; i < amount; i++, index++) {
      const theta = 2.399963 * positions[index] + 0.13 * rand()
      const lat = Math.asin(1.98 * (positions[index] + 0.5) / conversations - 0.99)
      const count = floor(depthTotals[band] * (i + 1) / amount) - floor(depthTotals[band] * i / amount)
      const color = rand() > 0.42 ? 0x8bdfff : rand() > 0.25 ? 0xffba71 : 0xc69afa
      for (let k = 0; k < count; k++) {
        const d = k ? 0.015 + 0.008 * band : 0
        const v = lat + (rand() - rand()) * d
        const u = theta + (rand() - rand()) * d * 1.4
        put(0, u, cos(v), sin(v), color, k ? 0.65 : 2.3, k ? 0 : 0.7 + band * 0.28)
      }
    }
  })
  for (let i = 0; i < active; i++) put(4, tau * i / active, 1.91, 0, 0xa2dfff, 1.9, 1.2)
  for (const [, count, hex] of families) {
    for (let j = 0; j < count; j++) {
      put(2, tau * rand(), 1.53 + rand() * 0.15, 0.009 * (rand() - rand()), parseInt(hex.slice(1), 16), 1.5)
    }
  }
  // Dust on an inner ring spans 24 hourly sectors. Its width follows available
  // hourly counts. The other thin orbital tracks are decorative.
  for (let i = 0; i < 128000; i++) {
    const t = tau * rand()
    const l = t * hours.length / tau
    const h = floor(l)
    const activity = lerp(hours[h], hours[(h + 1) % hours.length], smooth(l - h)) / peak
    const inner = i % 4 === 0
    const r = inner ? 1.19 + (0.025 + 0.225 * activity) * rand()
      : i % 3 ? 1.46 + 0.27 * rand() : 1.77 + 0.07 * rand()
    const thin = 0.15 + 0.85 * cos(r * 84) ** 2
    const scatter = (rand() - rand()) * (i % 14 ? 0.014 : 0.09)
    put(inner ? 1 : i % 3 ? 2 : 3, t, r, scatter, inner ? 0xe8befc : r < 1.67 ? 0x71aaff : 0xb899ff,
      (0.08 + rand() * 0.47) * thin)
  }
  return groups.map(points => new Float32Array(points))
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, 'transparent')
  ctx.fillStyle = gradient
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
}

export function createPlanet() {
  const { w, h, texture } = terrain()
  const palette = lighting()
  const strands = orbits()
  const roll = -0.36
  const cr = cos(roll), sr = sin(roll)
  const speed = [0.068, 0.17, 0.129, 0.095, 0.08]

  return function prepare(canvas: HTMLCanvasElement) {
    const width = canvas.width, height = canvas.height
    const ctx = canvas.getContext('2d')!
    const image = ctx.createImageData(width, height)
    const data = image.data
    const color = new Uint32Array(data.buffer)
    const cx = 0.5 * width, cy = 0.5 * height
    const base = Math.min(0.262 * width, 0.383 * height)
    const sky = document.createElement('canvas')
    sky.width = width
    sky.height = height
    const bg = sky.getContext('2d')!
    const rand = seeded()
    bg.fillStyle = '#040612'
    bg.fillRect(0, 0, width, height)
    bg.globalCompositeOperation = 'lighter'
    glow(bg, cx - base * 1.2, cy + base * 0.35, base * 1.7, '#5228b658')
    glow(bg, cx + base * 1.1, cy - base * 0.3, base * 1.55, '#2159a954')
    for (let i = 0; i < 2400; i++) {
      const x = rand() * width, y = rand() * height, size = rand() ** 8 * base * 0.004 + 0.5
      bg.fillStyle = rand() < 0.84 ? '#9ea8ff' : '#ffbe7a'
      bg.globalAlpha = rand() * 0.85
      bg.fillRect(x, y, size, size)
      if (i % 63 === 0) glow(bg, x, y, base * 0.038, '#729eff80')
    }

    // Orthographic ray/sphere intersections are fixed during yaw. Only
    // regenerate their UVs on tilt and zoom, not on every frame.
    let projection = new Int32Array(0)
    let previousPitch = NaN, previousRadius = 0
    function project(radius: number, pitch: number) {
      const cp = cos(pitch), sp = sin(pitch)
      const span = Math.ceil(Math.min(radius * 2 + 2, width) * Math.min(radius * 2 + 2, height))
      if (projection.length < span * 3) projection = new Int32Array(3 * span)
      let k = 0
      for (let j = Math.max(0, floor(cy - radius)); j < Math.min(height, cy + radius); j++) {
        const ny = (j - cy) / radius
        for (let i = Math.max(0, floor(cx - radius)); i < Math.min(width, cx + radius); i++) {
          const nx = (i - cx) / radius
          const r2 = nx * nx + ny * ny
          if (r2 > 1) continue
          const nz = sqrt(1 - r2)
          const x = nx * cr + ny * sr, v = ny * cr - nx * sr
          const y = v * cp - nz * sp, z = nz * cp + v * sp
          const u = Math.atan2(z, x) / tau + 0.5
          const sun = 0.75 * nx - 0.66 * ny
          const light = clamp(0.27 + 0.14 * sun + 0.53 * Math.max(sun - 0.56 * nz, 0) + 0.25 * (1 - nz) ** 3)
          projection[k++] = j * width + i
          projection[k++] = floor((Math.asin(y) / PI + 0.5) * (h - 1)) * 2 * w + (floor(u * w) % w)
          projection[k++] = floor(light * 255) * 256
        }
      }
      previousPitch = pitch
      previousRadius = radius
      return k
    }
    let length = 0

    return ({ yaw, pitch, zoom, time }: View) => {
      const radius = base * zoom
      if (previousPitch !== pitch || previousRadius !== radius) length = project(radius, pitch)
      color.fill(0)
      const shift = (w * (1 - ((yaw + time * speed[0]) / tau % 1))) % w
      const offset = floor(shift), fraction = shift - offset
      for (let i = 0; i < length; i += 3) {
        const uv = projection[i + 1] + offset
        const height = lerp(texture[uv], texture[uv + 1], fraction)
        color[projection[i]] = palette[projection[i + 2] + floor(height)]
      }
      const cp = cos(pitch), sp = sin(pitch)
      const strength = Math.max(0.41, (radius / 232) ** 1.7)
      const lights: number[] = []
      strands.forEach((points, layer) => {
        const angle = yaw + time * speed[layer]
        const ca = cos(angle), sa = sin(angle)
        for (let i = 0; i < points.length; i += 8) {
          const x = points[i] * ca - points[i + 2] * sa
          const z = points[i] * sa + points[i + 2] * ca
          const v = points[i + 1] * cp + z * sp
          const depth = z * cp - points[i + 1] * sp
          if (depth < 0 && (layer === 0 || x * x + v * v < 1)) continue
          const nx = x * cr - v * sr, ny = x * sr + v * cr
          const px = cx + radius * nx, py = cy + radius * ny
          if (px < 1 || px >= width - 2 || py < 1 || py >= height - 2) continue
          const ix = floor(px), iy = floor(py)
          const fx = px - ix, fy = py - iy
          const sun = nx * 0.75 - ny * 0.66 - depth * 0.42
          const shadow = layer && sun < 0 ? clamp(7 * (x * x + v * v + depth * depth - sun * sun * 0.85 - 0.88)) : 1
          const light = points[i + 6] * strength * (0.39 + 0.61 * shadow)
          const p = (iy * width + ix) * 4
          for (let n = 0; n < 4; n++) {
            const q = p + 4 * ((n & 1) + (n >> 1) * width)
            const alpha = light * (n & 1 ? fx : 1 - fx) * (n & 2 ? fy : 1 - fy)
            data[q] += points[i + 3] * alpha
            data[q + 1] += points[i + 4] * alpha
            data[q + 2] += points[i + 5] * alpha
            data[q + 3] += 620 * alpha
          }
          if (points[i + 7]) lights.push(px, py, points[i + 7], points[i + 3], points[i + 4], points[i + 5])
        }
      })
      ctx.putImageData(image, 0, 0)
      ctx.save()
      ctx.globalCompositeOperation = 'destination-over'
      ctx.drawImage(sky, 0, 0)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < lights.length; i += 6) {
        glow(ctx, lights[i], lights[i + 1], radius * 0.015 * lights[i + 2],
          'rgba(' + lights.slice(i + 3, i + 6).join(',') + ',.46)')
      }
      const haze = ctx.createRadialGradient(cx, cy, radius * 0.89, cx, cy, radius * 1.18)
      haze.addColorStop(0, 'transparent')
      haze.addColorStop(0.34, '#549aff48')
      haze.addColorStop(0.37, '#8ee8ffdd')
      haze.addColorStop(0.385, '#458cff94')
      haze.addColorStop(0.48, '#4f8bff39')
      haze.addColorStop(1, 'transparent')
      ctx.fillStyle = haze
      ctx.fillRect(0, 0, width, height)
      const sx = cx + 0.75 * radius, sy = cy - 0.66 * radius
      glow(ctx, sx, sy, radius * 0.92, '#ff6936ad')
      glow(ctx, sx, sy, radius * 0.36, '#ff912bde')
      glow(ctx, sx, sy, radius * 0.13, '#ffe49a')
      ctx.translate(sx, sy)
      ctx.scale(1, 0.012)
      glow(ctx, 0, 0, radius * 1.25, '#ffb05379')
      ctx.restore()
    }
  }
}

export function exportPlanet(prepare: ReturnType<typeof createPlanet>, view: View, portrait: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = portrait ? 1800 : 3840
  canvas.height = portrait ? 2400 : 2160
  prepare(canvas)({ ...view, zoom: portrait ? 0.94 : view.zoom })
  if (portrait) {
    const ctx = canvas.getContext('2d')!
    ctx.textAlign = 'center'
    ctx.font = '500 40px "Helvetica Neue", sans-serif'
    ctx.fillStyle = '#92defb'
    ctx.fillText('2 0 2 6     /     Y E A R   I N   A I', 900, 212)
    ctx.font = '600 112px "PingFang SC", sans-serif'
    ctx.fillStyle = '#f6f6ff'
    ctx.fillText('我的年度星球', 900, 382)
    ctx.font = '500 53px "PingFang SC", sans-serif'
    ctx.fillText(fmt(total) + ' 条发言     ·     ' + conversations + ' 段对话     ·     ' + active + ' 个活跃日', 900, 2090)
    ctx.fillStyle = '#bdc1d9'
    ctx.font = '38px "PingFang SC", sans-serif'
    ctx.fillText('Cursor  ×  Codex    /    截至 2026.12.28', 900, 2206)
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject()))
}
