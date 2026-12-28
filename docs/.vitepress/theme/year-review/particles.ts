// The same (t, u) coordinates travel through all three surfaces. Keeping the
// material coordinates and the grain stable gives every particle a continuous
// trajectory, even when a new target is picked mid-transition.
const { sin, cos, PI } = Math
const tau = PI * 2
const palette = [
  [133, 102, 255], [174, 101, 255], [235, 138, 255], [178, 113, 255],
  [116, 80, 255], [85, 100, 255], [65, 140, 255], [50, 226, 255],
  [127, 251, 255], [80, 187, 255], [89, 112, 255], [115, 88, 255],
]

function randomSeries() {
  let state = 6405
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function pose(shape: number) {
  return [0, 1, 2].map(i => Number(i === shape))
}

// Evaluate points along each ribbon, then scatter the finer grains on the
// segments between them. This avoids recomputing trigonometry for every speck.
export function createFlow(canvas: HTMLCanvasElement, glow?: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const halo = glow?.getContext('2d')
  if (halo) halo.imageSmoothingQuality = 'medium'
  const size = canvas.width
  const center = size / 2
  const radius = size * 0.403
  const strands = size >= 900 ? 216 : 156
  const segments = 96
  const grains = size >= 900 ? 7 : 5
  const count = strands * segments * grains
  const image = ctx.createImageData(size, size)
  const pixels = image.data
  const rand = randomSeries()
  const offsets = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const loose = i % 6 === 0
    const spread = loose ? 5 + 130 * rand() ** 3 : 0.5 + 5 * rand() ** 4
    offsets[4 * i] = spread * (rand() - 0.5) * size / 1200
    offsets[4 * i + 1] = spread * (rand() - 0.5) * size / 1200
    offsets[4 * i + 2] = (rand() - 0.5) * 0.62
    offsets[4 * i + 3] = 0.39 + rand() ** 3 * (loose ? 1.75 : 1.05)
  }
  const threads = Array.from({ length: strands }, (_, i) => {
    const phase = tau * i / strands
    return {
      u: phase + 0.13 * sin(4 * phase) + 0.032 * cos(9 * phase),
      offset: rand() * tau,
      speed: 0.14 + 0.18 * rand(),
      alpha: 0.45 + 0.55 * rand(),
    }
  })

  // Bilinear splats keep tiny points stable at sub-pixel velocities. Clamped
  // channels also give intersections the luminous additive look of light trails.
  let red = 0, green = 0, blue = 0
  function illuminate(i: number, brightness: number) {
    pixels[i] += red * brightness
    pixels[i + 1] += green * brightness
    pixels[i + 2] += blue * brightness
    pixels[i + 3] += brightness * 820
  }

  return (time: number, weights: number[]) => {
    const [ring, twin, cloud] = weights
    const curl = 1 - ring * ring - twin * twin - cloud * cloud
    const wave = sin(time * 0.71)
    const swell = sin(time * 0.49)
    const exposure = 2.28 * size * size / (count * 8.5)
    let k = 0
    pixels.fill(0)
    for (const thread of threads) {
      const u = thread.u + 0.24 * time + 0.12 * sin(2 * thread.u + time * 0.52)
      const a = sin(u), b = cos(u)
      const start = thread.offset + thread.speed * time
      let x = 0, y = 0
      for (let j = 0; j <= segments; j++) {
        const t = start + j * tau / segments
        const ct = cos(t), st = sin(t)
        let px = 0, py = 0
        if (ring) {
          const r = 0.65 + 0.175 * b + 0.075 * cos(3 * t + 2 * u - 0.68 * time)
            + 0.062 * sin(2 * t - u + 0.5 * wave) + 0.03 * cos(5 * t + u - time)
          px += ring * (r * ct + 0.115 * sin(u + 2 * t - 0.57 * swell) + 0.03 * sin(4 * t + time))
          py += ring * (r * st * 0.91 - 0.145 * cos(3 * t + u + 0.7 + 0.72 * wave) - 0.075 * ct)
        }
        if (twin) {
          const r = 0.8 + 0.13 * b + 0.08 * cos(5 * t + 2 * u - 0.82 * time)
          px += twin * (r * ct + 0.06 * a)
          py += twin * (r * st * ct * (1.02 + 0.076 * wave) - 0.27 * ct + 0.15 * sin(u + swell) * st)
        }
        if (cloud) {
          const p = t + 0.23 * sin(3 * u)
          const r = 0.72 + 0.06 * sin(3 * p + u - time * 0.65)
          px += cloud * (r * (cos(p) * b - 0.3 * sin(p)) + 0.13 * cos(3 * u + wave))
          py += cloud * (r * (cos(p) * a + 0.5 * sin(p)) - 0.11 * sin(2 * u - swell))
        }
        // Swirl around the shared axis during a blend instead of collapsing
        // opposing surfaces into a flat line.
        const z = cos(u - 2 * t - 0.5 * time)
        const scale = radius * (1 + 0.038 * z + 0.19 * curl)
        const endX = center + scale * (px - curl * 0.24 * sin(u + t))
        const endY = center + scale * (py + curl * 0.24 * cos(u + t))
        if (j > 0) {
          const hue = (t + 0.32 * sin(u + t) + 0.18 * sin(3 * t + u) + tau) * palette.length / tau
          const h = Math.floor(hue)
          const f = hue - h
          const c1 = palette[h % palette.length], c2 = palette[(h + 1) % palette.length]
          const intensity = exposure * thread.alpha * (0.72 + 0.28 * z) * (1 + 0.22 * sin(4 * t + u - 2 * time))
          red = (c1[0] + (c2[0] - c1[0]) * f) * intensity
          green = (c1[1] + (c2[1] - c1[1]) * f) * intensity
          blue = (c1[2] + (c2[2] - c1[2]) * f) * intensity
          const dx = (endX - x) / grains, dy = (endY - y) / grains
          for (let n = 0; n < grains; n++) {
            const q = n + offsets[k + 2]
            const sx = x + dx * q + offsets[k], sy = y + dy * q + offsets[k + 1]
            const strength = offsets[k + 3]
            k += 4
            if (sx < 0 || sx >= size - 1 || sy < 0 || sy >= size - 1) continue
            const ix = sx | 0, iy = sy | 0
            const fx = sx - ix, fy = sy - iy
            const p = (iy * size + ix) * 4
            illuminate(p, strength * (1 - fx) * (1 - fy))
            illuminate(p + 4, strength * fx * (1 - fy))
            illuminate(p + 4 * size, strength * (1 - fx) * fy)
            illuminate(p + 4 * size + 4, strength * fx * fy)
          }
        }
        x = endX
        y = endY
      }
    }
    ctx.putImageData(image, 0, 0)
    if (halo && glow) {
      halo.clearRect(0, 0, glow.width, glow.height)
      halo.drawImage(canvas, 0, 0, glow.width, glow.height)
    }
  }
}

export function drawOrbit(canvas: HTMLCanvasElement, shape: number) {
  const glow = document.createElement('canvas')
  glow.width = glow.height = 240
  createFlow(canvas, glow)(0, pose(shape))
  const ctx = canvas.getContext('2d')!
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.filter = 'blur(10px)'
  ctx.globalAlpha = 0.8
  ctx.drawImage(glow, 0, 0, canvas.width, canvas.height)
  ctx.restore()
}
