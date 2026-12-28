// Each family has a fixed orbital plane. The track is decorative. Only the
// individual grains on it encode counts, including the diffuse outer belt.
export const colors = ['#65d6ff', '#ffb15f', '#7efada', '#ffd894', '#ff806b', '#c592ff', '#a4b1d8']
const planes = [
  // Radius, projected minor/major axis ratio, tilt, initial phase
  [254, .32, -.57, 5.88],
  [233, .37, .56, 3.39],
  [201, .34, 1.23, 1.13],
  [214, .32, -1.19, 2.78],
  [172, .42, -.13, 5.13],
  [166, .54, .16, 2.25],
  [276, .64, -.19, 1.78],
]
const { cos, sin, PI, sqrt } = Math
const tau = 2 * PI
const width = 640
const height = 500
type Pen = CanvasRenderingContext2D

// Inverse projection for hit testing the narrow tracks with a finger or mouse.
export function hitOrbit(x: number, y: number, counts: number[]) {
  let nearest = -1, gap = 18
  const u = (x - .5) * width, v = (y - .5) * height
  planes.forEach(([r, f, tilt], i) => {
    if (!counts[i]) return
    const dx = u * cos(tilt) + v * sin(tilt)
    const dy = v * cos(tilt) - u * sin(tilt)
    const a = Math.atan2(dy / f, dx)
    const d = Math.hypot(dx - r * cos(a), dy - r * f * sin(a))
    if (d < gap) { gap = d; nearest = i }
  })
  return nearest
}

function glow(p: Pen, x: number, y: number, radius: number, color: string) {
  const light = p.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, color)
  light.addColorStop(.15, color + '9a')
  light.addColorStop(.5, color + '30')
  light.addColorStop(1, color + '00')
  p.fillStyle = light
  p.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function nucleus(p: Pen) {
  // Eclipse with a bright rim, a sliver of reflected light and a soft corona.
  p.save()
  p.globalCompositeOperation = 'lighter'
  p.globalAlpha = .45
  glow(p, 0, 0, 156, '#654dff')
  glow(p, -19, -15, 83, '#729dff')
  p.globalAlpha = .8
  glow(p, 0, 0, 53, '#b5ceff')
  p.globalCompositeOperation = 'source-over'
  p.globalAlpha = 1
  const eclipse = p.createRadialGradient(7, 5, 9, 5, 3, 31)
  eclipse.addColorStop(0, '#040518')
  eclipse.addColorStop(.7, '#101139')
  eclipse.addColorStop(.87, '#4559ba')
  eclipse.addColorStop(1, '#ebffff')
  p.fillStyle = eclipse
  p.beginPath()
  p.arc(0, 0, 29, 0, tau)
  p.fill()
  p.strokeStyle = '#b9d1ff'
  p.lineWidth = 1.1
  p.stroke()
  p.rotate(-.31)
  p.globalCompositeOperation = 'lighter'
  glow(p, -13, -25, 27, '#759fff')
  p.translate(-13, -25)
  p.scale(1, .035)
  glow(p, 0, 0, 94, '#a0ecff')
  p.restore()
}

function dust(p: Pen, counts: number[], focus: number) {
  let seed = 27
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  p.globalCompositeOperation = 'lighter'
  planes.forEach(([r, f, tilt], i) => {
    const outer = i === planes.length - 1, color = colors[i]
    const enabled = counts[i] > 0
    const alpha = !enabled ? .085 : focus === -1 ? 1 : focus === i ? 1.35 : .15
    p.save()
    p.rotate(tilt)
    p.strokeStyle = color
    p.globalAlpha = alpha * (outer ? .19 : .31)
    p.lineWidth = 1.1
    if (outer || !enabled) p.setLineDash([2, 5])
    p.beginPath()
    p.ellipse(0, 0, r, r * f, 0, 0, tau)
    p.stroke()
    p.setLineDash([])
    if (enabled && !outer) {
      p.globalAlpha = .12 * alpha
      p.lineWidth = 2
      p.shadowBlur = 10 * p.getTransform().a
      p.shadowColor = color
      p.stroke()
      p.shadowBlur = 0
    }
    p.fillStyle = color
    for (let j = 0; j < counts[i]; j++) {
      const a = tau * random()
      const front = .5 + .5 * sin(a)
      const scatter = (outer ? 46 : 14) * random() ** 1.7
      const x = cos(a) * r + (random() - .5) * scatter * 2
      const y = sin(a) * r * f + (random() - .5) * scatter * 2
      const size = (outer ? .5 : 1) * (.75 + random() * 1.65) * (.7 + .7 * front)
      p.globalAlpha = Math.min(1, alpha * (outer ? .39 : .85) * (.4 + front * .6))
      if (size > 1.5) {
        p.beginPath()
        p.arc(x, y, size * .56, 0, tau)
        p.fill()
      } else p.fillRect(x - size / 2, y - size / 2, size, size)
    }
    p.restore()
  })
  nucleus(p)
}

export function createOrbits(canvas: HTMLCanvasElement, counts: number[], focus: number) {
  // Rasterize the point field once. Only the moving heads need a live redraw.
  const image = document.createElement('canvas')
  image.width = canvas.width
  image.height = canvas.height
  const base = image.getContext('2d')!
  const p = canvas.getContext('2d')!
  const scale = image.width / width
  base.setTransform(scale, 0, 0, scale, image.width / 2, image.height / 2)
  dust(base, counts, focus)
  return (time: number) => {
    p.globalCompositeOperation = 'copy'
    p.drawImage(image, 0, 0)
    p.save()
    p.globalCompositeOperation = 'lighter'
    p.setTransform(scale, 0, 0, scale, image.width / 2, image.height / 2)
    planes.forEach(([r, f, tilt, initial], i) => {
      if (!counts[i]) return
      const a = initial + time * .28 * (215 / r) ** 1.5
      const depth = .86 + .2 * sin(a)
      const factor = focus < 0 ? 1 : focus === i ? 1.25 : .19
      const alpha = (i === planes.length - 1 ? .6 : 1) * factor
      const color = colors[i]
      const x = r * cos(a), y = r * f * sin(a)
      const size = (i === planes.length - 1 ? 4 : 3.6 + 4 * sqrt(counts[i] / Math.max(...counts))) * depth
      p.save()
      p.rotate(tilt)
      p.strokeStyle = color
      for (let j = 1; j <= 3; j++) {
        p.lineWidth = (2 + j * 4) * depth
        p.globalAlpha = alpha * .09 / j
        p.beginPath()
        p.ellipse(0, 0, r, r * f, 0, a - .81 / j, a)
        p.stroke()
      }
      for (let k = 0; k < 42; k++) {
        const t = k / 42
        const start = a - 1.48 * (1 - t)
        p.lineWidth = .6 + 1.65 * t * depth
        p.globalAlpha = Math.min(1, alpha * (t * t + .08))
        p.beginPath()
        p.ellipse(0, 0, r, r * f, 0, start, start + 1.48 / 42 + .002)
        p.stroke()
      }
      p.globalAlpha = Math.min(1, alpha)
      glow(p, x, y, size * 5.3, color)
      p.fillStyle = color
      p.beginPath()
      p.arc(x, y, size * .82, 0, tau)
      p.fill()
      p.globalCompositeOperation = 'source-over'
      p.strokeStyle = color
      p.lineWidth = 1
      p.globalAlpha = alpha * .58
      p.beginPath()
      p.arc(x, y, size * 1.7, 0, tau)
      p.stroke()
      p.restore()
    })
    p.restore()
  }
}
