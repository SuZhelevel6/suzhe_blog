// SuZhe is drawn as linked brush strokes. Each knot has a height above the
// writing plane and a pressure radius. The returns tuck behind the downstrokes.
const strokes = [
  [
    [218, 99, 6, 33],
    [250, -3, 62, 6, 57, 104, 20, 39],
    [52, 179, 220, 155, 209, 242, 40, 41],
    [197, 337, 14, 350, 16, 262, 9, 31],
    [18, 173, 159, 333, 242, 269, -36, 21],
    [274, 247, 295, 196, 309, 156, -10, 22],
  ],
  [
    [309, 156, 20, 36],
    [291, 203, 266, 315, 331, 313, 18, 38],
    [387, 312, 421, 211, 437, 157, -17, 21],
  ],
  [
    [437, 157, 18, 37],
    [416, 222, 395, 312, 451, 313, 20, 37],
    [502, 314, 538, 259, 577, 224, -32, 19],
  ],
  [
    [525, 85, 6, 30],
    [560, 31, 633, 77, 692, 53, 10, 31],
    [723, 43, 735, 61, 706, 92, 16, 36],
    [662, 146, 579, 225, 542, 272, 27, 39],
    [516, 305, 531, 319, 563, 307, 22, 33],
    [623, 285, 693, 336, 745, 277, 10, 26],
    [760, 266, 773, 255, 788, 241, 5, 24],
  ],
  [
    [788, 241, 5, 24],
    [877, 153, 933, 68, 882, 33, -10, 29],
    [827, -3, 791, 100, 783, 169, 36, 37],
    [786, 213, 777, 275, 772, 309, 38, 37],
  ],
  [
    [772, 309, 27, 33],
    [788, 219, 857, 142, 907, 158, 0, 32],
    [971, 164, 869, 305, 966, 311, 18, 38],
    [985, 312, 1006, 301, 1030, 288, -9, 24],
  ],
  [
    [1030, 288, -9, 24],
    [1096, 252, 1175, 182, 1137, 150, -6, 29],
    [1095, 115, 1008, 164, 1025, 247, 31, 39],
    [1043, 341, 1196, 322, 1226, 218, 7, 28],
  ],
]
const W = 1330,
  H = 456,
  PI = Math.PI,
  TAU = PI * 2
const shape = (x, y, z) => [x + 57 + (180 - y) * 0.248, (y - 172) * 1.073 + 224 - (x - 585) * 0.024, z]
const centers = [
  [192, 227, 12],
  [439, 264, 13],
  [692, 222, 12],
  [936, 214, 10],
  [1154, 247, 10],
]
const lerp = (a, b, t) => a + (b - a) * t
const sat = (v) => Math.min(1, Math.max(0, v))
export const smooth = (a, b, t) => {
  const f = sat((t - a) / (b - a))
  return f * f * (3 - 2 * f)
}
const unit = (a) => {
  const d = Math.hypot(...a) || 1
  return a.map((v) => v / d)
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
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
const apply = (m, v) => [0, 1, 2].map((i) => m[i] * v[0] + m[i + 3] * v[1] + m[i + 6] * v[2])

export function createGeometry() {
  const vs = [],
    ix = []
  const sides = 52,
    glyph = [0, 1, 1, 2, 3, 3, 4],
    cuts = [3, 2, 1, 3, 2, 1, 3]
  const pieces = [],
    accents = []
  // A broad convex face rolls into tighter shoulders. Tangents in both
  // directions capture the width and depth changes through bends and joins.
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
  function faceCap(r, p, d, sign) {
    const id = vs.length / 6,
      n = d.map((v) => v * sign)
    vs.push(p[0], p[1], p[2], ...n)
    for (let j = 0; j < sides; j++) {
      const k = 6 * (r + j)
      vs.push(vs[k], vs[k + 1], vs[k + 2], ...n)
      ix.push(id, id + 1 + j, id + 1 + ((j + 1) % sides))
    }
  }
  function sculpt(part, index) {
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
    const end = points.length - 1
    const tangents = points.map((_, i) =>
      unit(sub(points[Math.min(end, i + 1)], points[Math.max(0, i - 1)])),
    )
    const cap = 12
    const bands = Array.from({ length: points.length + cap * 2 }, (_, k) => {
      const i = Math.max(0, Math.min(end, k - cap))
      return section(points[i], tangents[i], (PI * 0.5 * (k - cap - i)) / cap)
    })
    const base = vs.length / 6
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
        vs.push(...loop[j], ...normal)
      }
    }
    // Share every vertex across a cut while assembled. Only the model
    // matrices separate the pieces during the scroll interaction.
    for (let s = 0; s < cuts[index]; s++) {
      const lo = s ? cap + Math.round((s * end) / cuts[index]) : 0
      const hi =
        s + 1 === cuts[index] ? bands.length - 1 : cap + Math.round(((s + 1) * end) / cuts[index])
      const obj = {
        id: glyph[index],
        origin: points[Math.round(((s + 0.5) * end) / cuts[index])].slice(0, 3),
        first: ix.length,
      }
      if (lo > 0) faceCap(base + lo * sides, points[lo - cap], bands[lo].tangent, -1)
      if (hi < bands.length - 1) faceCap(base + hi * sides, points[hi - cap], bands[hi].tangent, 1)
      for (let k = lo; k < hi; k++) {
        const cur = base + k * sides
        for (let i = 0; i < sides; i++) {
          const a = cur + i,
            b = cur + ((i + 1) % sides)
          ix.push(a, b, a + sides, a + sides, b, b + sides)
        }
      }
      obj.count = ix.length - obj.first
      pieces.push(obj)
    }
  }
  // Parametric surfaces for a polished ring, a rounded die, and a four-point jewel.
  function charm(rows, cols, point, color) {
    const first = ix.length,
      base = vs.length / 6,
      eps = 0.0001
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const u = i / rows,
          v = j / cols,
          a = point(u, v)
        const n = unit(
          cross(sub(point(u + eps, v), point(u - eps, v)), sub(point(u, v + eps), point(u, v - eps))),
        )
        vs.push(...a, ...n)
        if (i < rows && j < cols) {
          const a = base + i * (cols + 1) + j,
            b = a + cols + 1
          ix.push(a, b, a + 1, b, b + 1, a + 1)
        }
      }
    }
    accents.push({ origin: [0, 0, 0], first, count: ix.length - first, color })
  }
  strokes.forEach(sculpt)
  charm(
    64,
    24,
    (u, v) => {
      const a = TAU * u,
        b = TAU * v,
        r = 0.72 + 0.28 * Math.cos(b)
      return [r * Math.cos(a), r * Math.sin(a), 0.28 * Math.sin(b)]
    },
    [0.14, 0.49, 0.88],
  )
  charm(
    64,
    36,
    (u, v) => {
      const a = TAU * u,
        b = PI * (v - 0.5)
      const q = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]
      const r = 0.72 / q.reduce((s, v) => s + v ** 6, 0) ** (1 / 6)
      return q.map((d) => d * r)
    },
    [0.03, 0.53, 0.98],
  )
  charm(
    96,
    26,
    (u, v) => {
      const a = TAU * u,
        b = PI * (v - 0.5),
        r = (0.43 + 0.6 * ((1 + Math.cos(a * 4)) * 0.5) ** 3) * Math.cos(b)
      return [r * Math.cos(a), r * Math.sin(a), 0.25 * Math.sin(b)]
    },
    [0.48, 0.76, 0.98],
  )

  return { vertices: new Float32Array(vs), indices: new Uint32Array(ix), pieces, accents }
}

export function lettering(scene, pieces, W0, H0) {
  const { p, t, still, centerX, centerY, width, homeX, homeY } = scene
  const transforms = []
  const amp = still ? 0 : 1
  const split = still ? 0 : p
  const step = width / W
  const yaw = amp * 0.018 * Math.sin(t * 0.66),
    tilt = amp * 0.02 * Math.cos(t * 0.75)
  const bob = Math.min(22, Math.max(10, width * 0.018)) * amp
  if (split < 0.725 && centerY > -(width * 0.38 + 200)) {
    for (let index = 0; index < pieces.length; index++) {
      const part = pieces[index],
        j = part.id
      const phase = t * 1.42
      // Until the scroll separates the pieces the entire signature shares
      // a single pivot so the joins stay watertight during hover and breathing.
      const seed = index * 2.3987
      const sign = j % 2 === 0 ? 1 : -1
      const roll = smooth(0.065 + j * 0.013, 0.46 + j * 0.018, split)
      const free = smooth(0.015, 0.15, split)
      const center = centers[j].map((v, i) => lerp([W * 0.5, H * 0.5, 0][i], v, free))
      const burst = smooth(0.21 + j * 0.014, 0.555 + j * 0.012, split)
      const gather = smooth(0.325 + j * 0.026, 0.59 + j * 0.022 + index * 0.0018, split)
      const trail = Math.sin(PI * gather)
      const size = step * (1 - 0.14 * roll) * (1 - 0.42 * burst) * (1 - gather)
      if (size < 0.001) continue
      const a = tilt + amp * 0.057 * Math.sin(phase) - sign * roll * 0.94
      const b = yaw + amp * 0.038 * Math.cos(phase * 0.67) + sign * roll * (1.96 + j * 0.142)
      const c = 0.009 * Math.sin(phase) * amp + (j - 2) * 0.21 * roll
      const group = rotate(a, b, c)
      const base = apply(group, sub(part.origin, center))
      const matrix = rotate(
        a + burst * Math.cos(seed) * 2.7,
        b + burst * Math.sin(seed) * 3.45,
        c + burst * Math.sin(seed * 3) * 2.9,
      )
      const extent = Math.min(W0, H0 * 1.35)
      const x0 =
        centerX +
        (center[0] - W * 0.5) * step +
        (j - 2) * step * 13 * roll +
        step * 5 * Math.cos(phase * 0.86) * amp
      const y0 =
        centerY +
        (center[1] - H * 0.5) * step +
        bob * Math.sin(phase) +
        roll * extent * [0.04, -0.03, 0.018, -0.05, 0.02][j]
      const x =
        lerp(x0, homeX, gather) +
        base[0] * size +
        Math.cos(seed + gather * 2) * burst * extent * 0.091 * (1 - gather) +
        trail * 0.042 * extent
      const y =
        lerp(y0, homeY, gather) +
        base[1] * size +
        Math.sin(seed + gather * 2) * burst * extent * 0.14 * (1 - gather) +
        trail * extent * (0.069 * Math.sin(seed) - 0.018)
      transforms.push([part, matrix, x, y, base[2] * size + burst * Math.sin(seed) * 58, size])
    }
  }
  return transforms
}

// The static path uses the same knots and projection as the WebGL mesh.
let gradientId = 0

export function createStaticSignature(canvas) {
  const create = (tag) => canvas.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag)
  const svg = create('svg')
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H)
  svg.classList.add('fallback')
  svg.style.cssText = 'position:absolute;left:0;top:0;height:auto;max-width:none'
  const defs = create('defs')
  const gradient = create('linearGradient')
  gradient.id = 'sz-signature-ice-' + ++gradientId
  gradient.setAttribute('gradientUnits', 'userSpaceOnUse')
  gradient.setAttribute('x2', '1200')
  gradient.setAttribute('y2', '290')
  for (const [offset, color] of [
    [0, '#75a7ea'],
    [0.28, '#b5d6fb'],
    [0.54, '#86afe4'],
    [0.86, '#5984da'],
    [1, '#81c6ff'],
  ]) {
    const stop = create('stop')
    stop.setAttribute('offset', String(offset))
    stop.setAttribute('stop-color', color)
    gradient.append(stop)
  }
  defs.append(gradient)
  svg.append(defs)
  const point = (x, y) => shape(x, y, 0).slice(0, 2).join(' ')
  for (const [first, ...curves] of strokes) {
    const stroke = create('path')
    const path = curves
      .map(([a, b, c, d, e, f]) => 'C' + point(a, b) + ' ' + point(c, d) + ' ' + point(e, f))
      .join('')
    stroke.setAttribute('d', 'M' + point(...first) + path)
    stroke.setAttribute('stroke-linecap', 'round')
    stroke.setAttribute('stroke', 'url(#' + gradient.id + ')')
    stroke.setAttribute('stroke-width', '63')
    stroke.setAttribute('fill', 'none')
    svg.append(stroke)
  }
  canvas.after(svg)
  return svg
}
