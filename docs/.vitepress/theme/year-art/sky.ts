import { hours } from './facts'

export function seeded() {
  let s = 82026
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
const { sin, cos, PI } = Math
const tau = 2 * PI
const colors = [
  [251,119,146], [255,167,103], [244,134,185], [175,104,252],
  [110,115,255], [80,159,255], [72,215,255], [93,173,255],
  [92,120,255], [145,102,255], [211,100,252], [244,115,202],
]
const brightness = [1, 1, 1, .43, .12, .46, .024, .17, .035, .06, .26, .13, .62, .13, .94]
export function sky(canvas: HTMLCanvasElement, glow: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const light = glow.getContext('2d')!
  const w = canvas.width, h = canvas.height
  const narrow = w / h < .98
  const width = w * (narrow ? .528 : .398)
  const height = Math.min(h * (narrow ? .272 : .278), width * 1.03)
  const count = narrow ? 154 : 226
  const pieces = 100, grains = narrow ? 5 : 8
  const rand = seeded()
  const raw = ctx.createImageData(w, h)
  const pix = raw.data
  const lines = Array.from({length: count}, (_, i) => {
    const a = i / count * tau
    return { v: a + .105 * sin(5 * a) + .031 * sin(11 * a), shift: rand() * tau,
      speed: .07 + .14 * rand(), power: .45 + rand() * .55 }
  })
  const drift = new Float32Array(count * pieces * grains * 4)
  const px = Math.min(1.45, w / 1000)
  for (let i = 0; i < drift.length; i += 4) {
    const spread = (i % 24 === 0 ? 12 + 215 * rand() ** 3 : 2 + 30 * rand() ** 6) * px
    drift[i] = (rand() - .5) * spread
    drift[i + 1] = (rand() - .5) * spread
    drift[i + 2] = (rand() - .5) * .68
    drift[i + 3] = .4 + 1.3 * rand() ** 3
  }
  let red = 0, green = 0, blue = 0
  function add(k: number, value: number) {
    pix[k] += red * value
    pix[k + 1] += green * value
    pix[k + 2] += blue * value
    pix[k + 3] += 740 * value
  }

  // Sample adjacent chapter surfaces at the same material coordinates.
  // Interpolating those samples retains the direction of travel while scrolling.
  const peaks = Math.max(...hours)
  let x = 0, y = 0
  let time = 0
  function surface(id: number, t: number, u: number, a: number, b: number, c: number, s: number) {
    if (id <= 2 || id === 14) {
      const r = .94 + .141 * a + .066 * sin(3*t + 2*u - time*.44) + .041 * cos(5*t - u + time*.37)
      x = r * c + .043 * sin(u + t * 2 + time * .2)
      y = r * s + .142 * cos(3 * t + u - time * .44) + .07 * sin(4 * t + 2 * u + time * .26) - .32 * c
      if (id === 1) {
        y = 1.48 * r * c * s + .19 * b - .24 * c
      } else if (id === 2) {
        x = c * (.8 + .25 * b) - .16 * s * a
        y = (.83 * a + .53) * s + .33 * b * c - .25 * c
      }
    } else if (id === 5) {
      x = c * 1.21
      const p = (c + 1) * 11.5
      const i = Math.floor(p)
      const z = p - i
      const intensity = (hours[i] + ((hours[i+1] || 0) - hours[i]) * z) / peaks
      y = .98 - intensity * (1.45 + .25 * a) + .09 * cos(u + t * 6 + time)
    } else if (id === 7) {
      x = (narrow ? 0 : .57) + .38 * c * (1 + .26 * a)
      y = s * (narrow ? .75 : .78) * (1 + .26 * a)
    } else if (id === 10 || id === 4) {
      x = c * 1.43
      y = s * .84 * sin(5 * c + time * .32) + .13 * b - .3 * c
    } else if (id === 12 || id === 13) {
      x = 1.32 * c
      y = 1.22 - .76 * Math.abs(s) + .1 * cos(u + 2 * t + time * .29) + .05 * b
    } else {
      x = c * (1.5 + .15 * a)
      y = .73 + .48 * sin(3 * c + .44 * time) + .25 * a * sin(7 * t + time * .3) + .18 * b * s
    }
  }

  return (elapsed: number, weights: number[], mouseX: number, mouseY: number) => {
    time = elapsed
    const ids = weights.flatMap((v, i) => v > .0001 ? [i] : [])
    const power = ids.reduce((n, i) => n + brightness[i] * weights[i], 0)
    const dusk = Math.max(0, Math.min(1, weights.slice(11).reduce((a, b) => a + b, 0)))
    const scale = (narrow ? 1.68 : 1.85) * power * Math.min(1.5, w*h / (narrow ? 830000 : 1440000))
    pix.fill(0)
    let offset = 0
    for (const line of lines) {
      const u = line.v + .22 * time + .11 * sin(line.v * 2 - .27 * time)
      const a = sin(u), b = cos(u)
      let prevX = 0, prevY = 0
      for (let j = 0; j <= pieces; j++) {
        const t = line.shift + time * line.speed + j * tau / pieces
        const c = cos(t), s = sin(t)
        let X = 0, Y = 0
        for (let k = 0; k < ids.length; k++) {
          const id = ids[k]
          surface(id, t, u, a, b, c, s)
          X += weights[id] * x
          Y += weights[id] * y
        }
        const z = .5 + .5 * cos(u - 2 * t + .4 * time)
        const tx = w * .5 + width * X + mouseX * 32 * z
        const ty = h * .48 + height * Y + mouseY * 36 * z
        if (j) {
          const f = (t + tau + .22 * a + .12 * sin(3*t + u) - .12) * colors.length / tau
          const p = Math.floor(f), mix = f - p
          const l = colors[p % 12], r = colors[(p+1) % 12]
          const m = scale * line.power * (.57 + .43 * z) * (1 + .2 * sin(3*t + 2*u - time))
          red = ((l[0] + mix * (r[0] - l[0])) * (1-dusk) + 255 * dusk) * m
          green = ((l[1] + mix * (r[1] - l[1])) * (1-dusk) + (125 + 77*z) * dusk) * m
          blue = ((l[2] + mix * (r[2] - l[2])) * (1-dusk) + (82 + 66*z) * dusk) * m
          const dx = (tx - prevX) / grains, dy = (ty - prevY) / grains
          for (let g = 0; g < grains; g++) {
            const q = g + drift[offset+2]
            const fx = prevX + dx * q + drift[offset], fy = prevY + dy * q + drift[offset+1]
            const amp = drift[offset+3]
            offset += 4
            if (fx < 0 || fx >= w-1 || fy < 0 || fy >= h-1) continue
            const ix = fx | 0, iy = fy | 0
            const k = 4 * (iy*w+ix)
            const ax = fx-ix, ay = fy-iy
            add(k, amp * (1-ax) * (1-ay))
            add(k+4, amp * ax * (1-ay))
            add(k+4*w, amp * (1-ax) * ay)
            add(k+4*w+4, amp * ax * ay)
          }
        }
        prevX = tx
        prevY = ty
      }
    }
    ctx.putImageData(raw, 0, 0)
    light.clearRect(0, 0, glow.width, glow.height)
    light.drawImage(canvas, 0, 0, glow.width, glow.height)
  }
}
