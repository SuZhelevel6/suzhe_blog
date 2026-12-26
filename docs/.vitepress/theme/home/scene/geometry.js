import { shape, strokes } from './signature.js'

const PI = Math.PI,
  TAU = 2 * PI
const lerp = (a, b, t) => a + (b - a) * t
const unit = (a) => {
  const d = Math.hypot(...a) || 1
  return a.map((v) => v / d)
}
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
function cubic(a, b, c, d, t) {
  const s = 1 - t
  return a * s * s * s + 3 * b * s * s * t + 3 * c * s * t * t + d * t * t * t
}
export function rotate(x, y, z) {
  const a = Math.cos(x),
    b = Math.sin(x),
    c = Math.cos(y),
    d = Math.sin(y),
    e = Math.cos(z),
    f = Math.sin(z)
  return [
    e * c,
    f * c,
    -d,
    e * d * b - f * a,
    f * d * b + e * a,
    c * b,
    e * d * a + f * b,
    f * d * a - e * b,
    c * a,
  ]
}

// Distance along the pen path is interpolated by the GPU, including the parts
// where two strokes cross at different depths.
export function createGeometry() {
  const vs = [],
    ix = [],
    trail = []
  const sides = 44
  let length = 0
  function section(knot, tangent, angle) {
    const [x, y, z, w] = knot
    const side = unit([-tangent[1], tangent[0], 0])
    const up = cross(tangent, side),
      end = Math.sin(angle)
    const loop = []
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * TAU
      const across = Math.sin(a) * Math.cos(angle)
      const crown = Math.cos(a) * Math.cos(angle)
      const height = (0.845 * w + 4) * crown * (1 + 0.08 * (1 - crown * crown))
      const world = [x, y, z].map(
        (v, k) => v + w * (across * side[k] + end * tangent[k]) + height * up[k],
      )
      loop.push(world)
    }
    return { loop, tangent, angle }
  }
  function sculpt(part) {
    let [x, y, z, r] = part[0]
    const points = [[...shape(x, y, z), r]]
    for (const [a, b, c, d, e, f, g, h] of part.slice(1)) {
      const n = Math.max(
        15,
        Math.ceil((Math.hypot(x - a, y - b) + Math.hypot(a - c, b - d) + Math.hypot(c - e, d - f)) / 3),
      )
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          pressure = t * t * (3 - 2 * t)
        points.push([
          ...shape(cubic(x, a, c, e, t), cubic(y, b, d, f, t), lerp(z, g, pressure)),
          lerp(r, h, pressure),
        ])
      }
      ;[x, y, z, r] = [e, f, g, h]
    }
    const lengths = points.map(([x, y], i) => {
      if (i) length += Math.hypot(x - points[i - 1][0], y - points[i - 1][1])
      trail.push({ x, y, length })
      return length
    })
    const end = points.length - 1
    const tangents = points.map((_, i) =>
      unit(sub(points[Math.min(end, i + 1)], points[Math.max(0, i - 1)])),
    )
    const cap = 12
    const bands = Array.from({ length: points.length + cap * 2 }, (_, k) => {
      const i = Math.max(0, Math.min(end, k - cap))
      return section(points[i], tangents[i], (PI * 0.5 * (k - cap - i)) / cap)
    })
    const base = vs.length / 7
    for (let i = 0; i < bands.length; i++) {
      const { loop, tangent } = bands[i],
        prev = bands[Math.max(0, i - 1)].loop,
        next = bands[Math.min(i + 1, bands.length - 1)].loop
      for (let j = 0; j < sides; j++) {
        let normal
        if (!i || i === bands.length - 1) normal = tangent.map((t) => (i ? t : -t))
        else {
          const along = sub(next[j], prev[j])
          const around = sub(loop[(j + 1) % sides], loop[(j + sides - 1) % sides])
          normal = unit(cross(along, around))
        }
        vs.push(...loop[j], ...normal, lengths[Math.max(0, Math.min(end, i - cap))])
      }
    }
    for (let k = 0; k < bands.length - 1; k++) {
      for (let i = 0; i < sides; i++) {
        const a = base + k * sides + i
        const b = base + k * sides + ((i + 1) % sides)
        ix.push(a, b, a + sides, a + sides, b, b + sides)
      }
    }
  }
  strokes.forEach(sculpt)
  return { vertices: new Float32Array(vs), indices: new Uint32Array(ix), trail, length }
}
