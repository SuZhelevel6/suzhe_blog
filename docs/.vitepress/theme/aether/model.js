import { pins } from './labels.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Shared coordinates for the title illustration and the guided cutaway.
// Everything rendered here lives on the reader's device.
const { PI } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z)
const colors = ['#75f6da', '#78adff', '#b7a2ff']
function makeArt(draw, w = 768, h = 512) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const p = c.getContext('2d')
  draw(p, w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
function line(p, pts, ink, size = 2) {
  p.strokeStyle = ink
  p.lineWidth = size
  p.beginPath()
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.stroke()
}
function rr(p, x, y, w, h, rad, ink) {
  p.fillStyle = ink
  p.beginPath()
  if (p.roundRect) p.roundRect(x, y, w, h, rad)
  else p.rect(x, y, w, h)
  p.fill()
}
function dot(p, x, y, r, ink) {
  p.fillStyle = ink
  p.beginPath()
  p.arc(x, y, r, 0, PI * 2)
  p.fill()
}
function brand(p, x, y, s, ink) {
  p.save()
  p.translate(x, y)
  p.scale(s, s)
  p.strokeStyle = ink
  p.lineWidth = 5.5
  p.lineJoin = 'round'
  p.lineCap = 'round'
  p.beginPath()
  p.moveTo(-21, 15)
  p.lineTo(-1, -20)
  p.lineTo(21, 15)
  p.lineTo(4, 15)
  p.lineTo(-2, 4)
  p.lineTo(-12, 4)
  p.stroke()
  p.restore()
}
function circuit(level) {
  return makeArt(
    (p, w, h) => {
      const hue = colors[level],
        ground = ['#105361', '#143976', '#312b66'][level]
      const g = p.createLinearGradient(0, h, w, 0)
      g.addColorStop(0, '#111f37')
      g.addColorStop(0.54, ground)
      g.addColorStop(1, '#101d35')
      rr(p, 0, 0, w, h, 52, g)
      p.save()
      p.clip()
      for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 32) dot(p, x, y, 1.9, hue + '54')
      const spread = p.createRadialGradient(620, 310, 20, 620, 310, 550)
      spread.addColorStop(0, hue + '48')
      spread.addColorStop(1, hue + '00')
      p.fillStyle = spread
      p.fillRect(0, 0, w, h)
      for (let d = 0; d < 4; d++) {
        p.save()
        p.translate(w / 2, h / 2)
        p.scale(d % 2 ? -1 : 1, d > 1 ? -1 : 1)
        for (let i = 0; i < 8; i++) {
          const b = 36 + i * 27,
            k = 170 + 13 * i,
            e = 256 + (i % 3) * 63,
            r = 525 - i * 9
          const points = [
            [k, b],
            [e, b],
            [e + 40, b + 40],
            [r, b + 40],
          ]
          line(p, points, hue + '75', 2.4)
          if (i === 1 || i === 6) line(p, points, hue + 'c4', 4)
          dot(p, r, b + 40, 6, hue + 'ad')
          dot(p, r, b + 40, 3, ground)
        }
        p.restore()
      }
      for (const x of [50, w - 50])
        for (const y of [50, h - 50]) {
          dot(p, x, y, 18, '#102038')
          dot(p, x, y, 14, hue + '66')
          dot(p, x, y, 10, '#172c4d')
          line(
            p,
            [
              [x - 5, y - 5],
              [x + 5, y + 5],
            ],
            hue,
            2,
          )
        }
      p.restore()
      p.strokeStyle = hue + 'de'
      p.lineWidth = 4
      p.stroke()
      const border = (pad, col, width) => {
        p.beginPath()
        p.roundRect?.(pad, pad, w - 2 * pad, h - 2 * pad, 52 - pad * 0.7)
        p.strokeStyle = col
        p.lineWidth = width
        p.stroke()
      }
      border(6, hue, 5)
      border(27, hue + '88', 2)
      rr(p, 94, h - 61, 208, 28, 8, '#101d35')
      for (let j = 0; j < 16; j++) rr(p, 104 + j * 12, h - 56, j % 3 === 0 ? 6 : 3, 18, 1, hue + 'dc')
    },
    1240,
    688,
  )
}
function display(mode) {
  return makeArt(
    (p, w, h) => {
      const hue = mode === 0 ? colors[0] : mode === 1 ? '#a1c4ff' : '#d0c1ff'
      const grad = p.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#0c1731')
      grad.addColorStop(1, '#19305d')
      rr(p, 0, 0, w, h, 25, grad)
      rr(p, 1, 0, w, 62, 12, '#354f74')
      for (let i = 0; i < 3; i++) dot(p, 31 + 34 * i, 31, 9, ['#fea98a', '#fed86d', '#72f7c4'][i])
      if (mode === 0) {
        rr(p, 1, 65, 94, h - 65, 1, '#162943')
        for (let i = 0; i < 5; i++) rr(p, 22, 90 + i * 51, 48, 13, 4, '#849fbe')
        const cols = ['#67f8d3', '#9ab7ec', '#ffc287', '#9be9ff']
        for (let i = 0; i < 7; i++) {
          const x = 121 + [0, 26, 52, 26, 0, 36, 0][i]
          rr(p, x, 100 + 43 * i, [170, 88, 110, 128, 82, 166, 92][i], 17, 6, cols[i % 4])
          rr(
            p,
            x + [180, 98, 120, 138, 92, 176, 102][i],
            100 + 43 * i,
            [77, 154, 162, 203, 181, 144, 94][i],
            17,
            5,
            cols[(i + 1) % 4] + 'b9',
          )
        }
      } else if (mode === 1) {
        line(
          p,
          [
            [82, 156],
            [150, 217],
            [82, 280],
          ],
          hue,
          26,
        )
        rr(p, 181, 265, 125, 24, 4, colors[0])
        rr(p, 80, 341, 294, 12, 5, hue + '60')
        rr(p, 401, 341, 107, 12, 5, hue + '60')
      } else {
        for (let i = 0; i < 3; i++) {
          const y = 105 + i * 92
          rr(p, 51, y, 50, 50, 11, i === 2 ? '#507198' : '#51ced8')
          if (i < 2)
            line(
              p,
              [
                [60, y + 24],
                [73, y + 37],
                [94, y + 11],
              ],
              '#122948',
              8,
            )
          rr(p, 144, y + 5, [350, 293, 196][i], 14, 4, hue)
          rr(p, 144, y + 32, 233, 10, 4, hue + '88')
        }
      }
    },
    600,
    414,
  )
}

export function createDiagram(root, { onPick = () => {}, paused = false, manual = false } = {}) {
  const c = root.querySelector('canvas'),
    poster = root.querySelector('.poster')
  let renderer,
    focus = -1,
    route = 0,
    playing = !paused,
    visible = false
  const fallback = () => {
    root.classList.add('no-gl')
    c.hidden = true
    if (poster) poster.hidden = false
  }
  try {
    const gl = c.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    })
    if (!gl) throw Error()
    renderer = new T.WebGLRenderer({ canvas: c, context: gl, alpha: true, antialias: true })
  } catch {
    fallback()
    return {
      set(i, r) {
        root.dataset.level = String(i)
        root.dataset.route = String(r)
      },
      pause() {},
      reset() {},
    }
  }
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 110)
  const assembly = new T.Group()
  scene.add(assembly)
  const slabs = [],
    rails = [],
    mats = new Map(),
    prim = new Map(),
    cacheTex = new Map()
  const get = (cache, key, make) => {
    if (!cache.has(key)) cache.set(key, make())
    return cache.get(key)
  }
  function flat(color, o = 1) {
    return get(
      mats,
      'f' + color + o,
      () => new T.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o >= 1 }),
    )
  }
  function coat(color, metal = 0.38, rough = 0.32) {
    return get(
      mats,
      'c' + color + metal + rough,
      () => new T.MeshStandardMaterial({ color, metalness: metal, roughness: rough }),
    )
  }
  function add(parent, geom, mat, x, y, z) {
    const obj = new T.Mesh(geom, mat)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  function box(par, x, y, z, w, h, d, mat, r = 0) {
    const key = [w, h, d, r].join('-')
    return add(
      par,
      get(prim, key, () =>
        r ? new RoundedBoxGeometry(w, h, d, r > 0.09 ? 3 : 2, r) : new T.BoxGeometry(w, h, d),
      ),
      mat,
      x,
      y,
      z,
    )
  }
  function cyl(par, x, y, z, r, h, mat) {
    return add(
      par,
      get(prim, 'cyl' + r + h, () => new T.CylinderGeometry(r, r, h, 64)),
      mat,
      x,
      y,
      z,
    )
  }
  function ring(par, x, y, z, r, b, mat) {
    const ob = add(
      par,
      get(prim, 'ring' + r + b, () => new T.TorusGeometry(r, b, 6, 72)),
      mat,
      x,
      y,
      z,
    )
    ob.rotation.x = -PI / 2
    return ob
  }
  function skin(parent, x, y, z, w, h, tex, up = true) {
    const m = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.45,
      depthWrite: true,
    })
    const obj = add(parent, new T.PlaneGeometry(w, h), m, x, y, z)
    if (up) obj.rotation.x = -PI / 2
    return obj
  }
  const glowMap = makeArt(
    (p, w, h) => {
      const g = p.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.17, '#fff8')
      g.addColorStop(0.52, '#fff2')
      g.addColorStop(1, '#fff0')
      p.fillStyle = g
      p.fillRect(0, 0, w, h)
    },
    128,
    128,
  )
  function glow(parent, x, y, z, color, size, opacity = 0.55) {
    const m = new T.SpriteMaterial({
      map: glowMap,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const obj = new T.Sprite(m)
    obj.position.set(x, y, z)
    obj.scale.set(size, size, 1)
    parent.add(obj)
    return obj
  }
  const edge = coat('#81aeeb', 0.48, 0.32),
    night = coat('#132945'),
    black = coat('#0b1529'),
    white = coat('#daecff', 0.13, 0.32)
  const diskcoat = coat('#657ab1', 0.53, 0.26),
    pale = flat('#dfffea')
  const heights = [2.26, 0.02, -2.22],
    half = 2.58
  function panel(g, k) {
    const accent = colors[k]
    const frame = coat(['#428d9a', '#345fad', '#655fa9'][k], 0.42, 0.3)
    box(g, 0, -0.24, 0, 5.08, 0.16, 2.85, night, 0.08)
    box(g, 0, -0.179, 0, 5.17, 0.045, 2.89, flat(accent, 0.87), 0.018)
    box(g, 0, -0.085, 0, 5.2, 0.176, 2.93, frame, 0.081)
    box(g, 0, -0.06, 1.467, 3.72, 0.076, 0.02, night, 0.009)
    for (let i = 0; i < 11; i++)
      box(g, -1.69 + i * 0.125, -0.064, 1.481, 0.061, 0.033, 0.025, flat(i % 4 === 1 ? '#fff' : accent))
    for (let i = 0; i < 4; i++)
      box(g, 0.11 + i * 0.44, -0.06, 1.483, 0.27, 0.028, 0.017, flat(accent, 0.78))
    skin(g, 0, 0.007, 0, 5.18, 2.89, circuit(k))
    for (const dir of [-1, 1])
      for (const x of [-2.36, 2.36]) {
        cyl(g, x, 0.029, 1.23 * dir, 0.06, 0.04, edge)
        cyl(g, x, 0.054, 1.23 * dir, 0.028, 0.018, flat(accent))
      }
    for (let j = 0; j < 8; j++) box(g, 2.601, -0.081, 0.81 - j * 0.21, 0.016, 0.061, 0.091, night)
    glow(g, -2.16, -0.14, 1.41, accent, 0.9, 0.36)
    glow(g, 2.52, -0.123, -1.03, accent, 0.97, 0.33)
  }
  function terminal(layer, x, z, mode) {
    const base = group(layer, x, 0.06, z)
    base.rotation.y = [0.21, 0.15, 0.19][mode]
    const accent = mode === 1 ? colors[1] : mode === 2 ? '#cebaff' : colors[0]
    const w = mode === 2 ? 1.25 : 1.53,
      h = w * 0.7
    if (mode === 2) {
      box(base, 0, 0.01, 0, 0.82, 0.09, 0.58, edge, 0.042)
      box(base, 0, 0.24, 0, 0.196, 0.47, 0.17, edge, 0.035)
    } else {
      box(base, 0, 0.04, 0.14, w + 0.08, 0.125, 1.05, edge, 0.059)
      box(base, 0, 0.106, 0.08, w - 0.12, 0.013, 0.55, night, 0.006)
      for (let i = 0; i < 4; i++)
        box(base, 0, 0.119, -0.084 + i * 0.111, w - 0.27, 0.013, 0.052, coat('#4873a6'))
      box(base, 0, 0.119, 0.49, 0.47, 0.013, 0.174, diskcoat)
    }
    const monitor = group(base, 0, h / 2 + (mode === 2 ? 0.31 : 0.155), mode === 2 ? -0.04 : -0.337)
    monitor.rotation.x = -0.135
    box(monitor, 0, 0, 0, w + 0.082, h + 0.085, 0.107, mode === 2 ? coat('#7b84c9') : edge, 0.047)
    box(monitor, 0, 0.001, 0.052, w + 0.023, h + 0.02, 0.053, black, 0.022)
    skin(
      monitor,
      0,
      0.003,
      0.083,
      w - 0.06,
      h - 0.062,
      get(cacheTex, mode, () => display(mode)),
      false,
    )
    box(monitor, 0, -h / 2 - 0.007, 0.074, w * 0.29, 0.028, 0.022, flat(accent))
    glow(monitor, 0, -h / 2, 0.26, accent, 1.14, 0.2)
  }
  function engine(g) {
    box(g, 0, 0.06, 0.02, 1.97, 0.119, 1.66, black, 0.054)
    box(g, 0, 0.152, 0.02, 1.76, 0.155, 1.5, edge, 0.071)
    box(g, 0, 0.26, 0.02, 1.62, 0.1, 1.34, flat('#87daff'), 0.047)
    box(g, 0, 0.37, 0.02, 1.66, 0.198, 1.38, coat('#255bbd'), 0.08)
    const tex = makeArt(
      (p, w, h) => {
        const grad = p.createLinearGradient(0, 0, w, h)
        grad.addColorStop(0, '#467fff')
        grad.addColorStop(0.42, '#173b9a')
        grad.addColorStop(1, '#5a9bff')
        rr(p, 0, 0, w, h, 34, grad)
        brand(p, w / 2, h / 2, 8.2, '#e6fcff')
      },
      600,
      500,
    )
    skin(g, 0, 0.471, 0.02, 1.55, 1.27, tex)
    glow(g, 0, 0.54, 0.13, '#3eacff', 2.3, 0.25)
    for (let s of [-1, 1])
      for (let j = 0; j < 8; j++) {
        box(g, s * 0.995, 0.114, -0.593 + j * 0.171, 0.26, 0.09, 0.066, edge)
        box(g, -0.704 + j * 0.208, 0.114, s * 0.856, 0.081, 0.072, 0.22, edge)
      }
    for (const j of [-1, 1]) {
      const a = group(g, 1.73 * j, 0.09, 0.02)
      box(a, 0, 0.02, 0, 0.94, 0.19, 0.89, night, 0.09)
      box(a, 0, 0.137, 0, 0.84, 0.066, 0.78, coat('#416197'), 0.032)
      const t = makeArt(
        (p, w, h) => {
          rr(p, 0, 0, w, h, 40, '#14274b')
          p.lineCap = 'round'
          p.lineJoin = 'round'
          if (j === 1) {
            line(
              p,
              [
                [230, 59],
                [362, 106],
                [350, 260],
                [290, 349],
                [225, 387],
                [138, 322],
                [104, 245],
                [94, 106],
                [230, 59],
              ],
              '#ffd6a2',
              19,
            )
            line(
              p,
              [
                [159, 209],
                [207, 253],
                [295, 161],
              ],
              '#ffda92',
              27,
            )
          } else {
            line(
              p,
              [
                [136, 86],
                [136, 334],
                [307, 334],
                [307, 213],
              ],
              colors[0],
              19,
            )
            for (let [x, y] of [
              [136, 86],
              [136, 334],
              [307, 170],
            ]) {
              dot(p, x, y, 46, colors[0])
              dot(p, x, y, 24, '#14274b')
            }
          }
        },
        450,
        450,
      )
      skin(a, 0, 0.172, 0, 0.804, 0.738, t)
    }
  }
  function records(g) {
    const db = group(g, -1.24, 0.065, 0.03)
    cyl(db, 0, 0.05, 0, 0.708, 0.096, night)
    for (let i = 0; i < 3; i++) {
      const yy = i * 0.303 + 0.13
      cyl(db, 0, yy, 0, 0.597, 0.287, diskcoat)
      cyl(db, 0, yy + 0.081, 0, 0.621, 0.14, coat('#939fd7', 0.48, 0.33))
      ring(db, 0, yy - 0.064, 0, 0.595, 0.021, flat('#c0c9ff'))
      box(db, 0.21, yy + 0.055, 0.576, 0.078, 0.043, 0.023, flat('#defff3'))
    }
    cyl(db, 0, 0.896, 0, 0.618, 0.042, edge)
    ring(db, 0, 0.925, 0, 0.534, 0.012, flat('#dae7ff'))
    const note = group(g, 1.23, 0.062, 0.1)
    note.rotation.y = -0.16
    for (let i = 0; i < 4; i++)
      box(
        note,
        0.053 * i,
        0.054 + i * 0.077,
        -0.022 * i,
        1.21,
        0.054,
        1.43,
        i < 3 ? coat('#9a9cda') : white,
        0.026,
      )
    skin(
      note,
      0.16,
      0.318,
      -0.07,
      1.15,
      1.36,
      makeArt(
        (p, w, h) => {
          rr(p, 0, 0, w, h, 18, '#edf3ff')
          rr(p, 48, 50, 233, 116, 16, '#6052a3')
          p.fillStyle = 'white'
          p.font = 'bold 91px monospace'
          p.fillText('M↓', 99, 138)
          for (let i = 0; i < 6; i++) rr(p, 50, 222 + i * 52, 390 - (i % 3) * 64, 23, 6, '#8e9ed5')
        },
        512,
        590,
      ),
    )
  }
  // Bake repeated surfaces once, keeping the layers separately selectable.
  function bake(g) {
    g.updateWorldMatrix(true, true)
    const inverse = g.matrixWorld.clone().invert(),
      byMat = new Map()
    g.traverse((o) => {
      if (!o.isMesh || o.material.map || o.material.transparent) return
      if (!byMat.has(o.material)) byMat.set(o.material, [])
      byMat.get(o.material).push(o)
    })
    byMat.forEach((objs, m) => {
      if (objs.length < 2) return
      const arr = objs.map((obj) => {
        const geometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
        geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, obj.matrixWorld))
        return geometry
      })
      const merged = mergeGeometries(arr, false)
      if (merged) {
        objs.forEach((o) => o.removeFromParent())
        add(g, merged, m, 0, 0, 0)
      }
      arr.forEach((geom) => geom.dispose())
    })
  }
  for (let i = 0; i < 3; i++) {
    const g = group(assembly, 0, heights[i], 0)
    panel(g, i)
    if (i === 0) {
      terminal(g, -1.64, 0.07, 0)
      terminal(g, 0.02, -0.3, 2)
      terminal(g, 1.68, 0.15, 1)
    }
    if (i === 1) engine(g)
    if (i === 2) records(g)
    bake(g)
    g.traverse((o) => {
      if (o.material) {
        o.material = o.material.clone()
        o.userData.original = o.material.opacity
        o.userData.trans = o.material.transparent
      }
    })
    slabs.push(g)
  }
  const wires = group(assembly)
  function bus(points, hue) {
    const path = new T.CatmullRomCurve3(
      points.map((a) => V(...a)),
      false,
      'centripetal',
    )
    const tube = add(
      wires,
      new T.TubeGeometry(path, 44, 0.014, 6, false),
      flat(hue, 0.48).clone(),
      0,
      0,
      0,
    )
    const start = add(wires, new T.SphereGeometry(0.051, 14, 10), flat(hue), ...points[0])
    add(wires, start.geometry, start.material, ...points.at(-1))
    const pulse = group(wires)
    const cube = box(pulse, 0, 0, 0, 0.125, 0.125, 0.125, pale, 0.02)
    glow(pulse, 0, 0, 0, hue, 0.77, 1)
    const tail = []
    for (let i = 0; i < 8; i++)
      tail.push(
        add(wires, new T.SphereGeometry(0.051 - i * 0.004, 8, 6), flat(hue, 1 - i * 0.087), 0, 0, 0),
      )
    rails.push({ path, tube, pulse, cube, tail })
  }
  bus(
    [
      [-1.67, 2.4, 0.74],
      [-1.68, 2.3, 1.74],
      [-1.65, 2, 2.01],
      [-1.17, 0.91, 1.88],
      [-0.29, 0.6, 1.28],
      [0, 0.42, 0.65],
    ],
    colors[0],
  )
  bus(
    [
      [0.98, 0.13, 0.26],
      [1.41, 0.18, 1.67],
      [1.56, -0.36, 1.86],
      [0.12, -1.13, 1.92],
      [-0.87, -1.3, 1.31],
      [-1.19, -1.28, 0.1],
    ],
    colors[1],
  )
  bus(
    [
      [0.85, 0.14, -0.26],
      [2.71, 0.12, -0.36],
      [2.95, 0.49, -0.34],
      [2.93, 1.74, -0.17],
      [2.56, 2.41, 0.17],
      [2.29, 2.43, 0.31],
    ],
    '#7ce7ff',
  )
  bus(
    [
      [2.06, 0.17, 0.08],
      [2.84, 0.09, 0],
      [3.04, -0.47, 0.23],
      [2.86, -1.41, 0.39],
      [2.32, -1.76, 0.56],
      [1.71, -1.84, 0.24],
    ],
    '#c0a6ff',
  )
  bus(
    [
      [1.61, 0.26, 0.54],
      [1.35, 0.66, 1.89],
      [0.74, 1.52, 1.92],
      [0.52, 2.19, 1.77],
      [0.14, 2.41, 0.37],
    ],
    '#ffc083',
  )
  bus(
    [
      [-1.65, 0.3, 0.06],
      [-1.33, 0.58, -0.05],
      [-0.92, 0.69, -0.02],
      [0, 0.51, 0],
    ],
    '#83c8ff',
  )
  const drawPins = pins(root)
  const amb = new T.HemisphereLight(0xf3f7ff, 0x7b8cdf, 1.75)
  scene.add(amb)
  function sun(pos, color, power) {
    const s = new T.DirectionalLight(color, power)
    s.position.set(...pos)
    scene.add(s)
  }
  sun([-5, 9, 5], 0xe8f5ff, 2.25)
  sun([5, 6, -5], 0x94c5ff, 3.03)
  sun([-5, 1, -4], 0x61f4e4, 1.2)
  let width = 1,
    height = 1,
    offset = 0,
    pitch = 0.366,
    az = 0.585,
    phase = 1.2,
    last = 0,
    raf = 0,
    drag = null,
    dirty = true
  let interact = false,
    flowTime = 0,
    shade = 1
  const ray = new T.Raycaster(),
    position = new T.Vector2()
  function pointer(e) {
    const b = c.getBoundingClientRect()
    position.set((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height)
    ray.setFromCamera(position, camera)
    const rr = ray.intersectObjects(slabs, true).find((o) => o.object.isMesh)
    if (!rr) return -1
    let ob = rr.object
    while (ob.parent && ob.parent !== assembly) ob = ob.parent
    return slabs.indexOf(ob)
  }

  function resize() {
    width = root.clientWidth
    height = root.clientHeight
    if (!width || !height) return
    const fit = Math.max(7.72, (8.18 * height) / width)
    camera.left = (-fit * 0.5 * width) / height
    camera.right = -camera.left
    camera.top = fit * 0.5
    camera.bottom = -fit * 0.5
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      manual ? 1 : Math.min(window.devicePixelRatio || 1, 1.85, 1450 / Math.max(width, height)),
    )
    renderer.setSize(width, height, false)
    dirty = true
    wake()
  }
  function glowLayer(g, i) {
    const emphasis = focus === i ? 1 : 0
    const goal = focus < 0 || emphasis ? 1 : 0.5
    const prev = g.userData.fog ?? 1
    const f = manual
      ? T.MathUtils.lerp(1, goal, shade)
      : playing
        ? T.MathUtils.lerp(prev, goal, 0.14)
        : goal
    if (Math.abs(f - goal) > 0.005) dirty = true
    g.userData.fog = f
    if (prev !== f)
      g.traverse((o) => {
        if (!o.material) return
        if (!o.userData.tint) o.userData.tint = o.material.color.clone()
        o.material.color.copy(o.userData.tint).multiplyScalar(f * f)
        if (o.isSprite) o.material.opacity = o.userData.original * f
      })
  }
  function paint() {
    const angle = az + offset + (interact ? 0 : Math.sin(phase * 0.396) * 0.061)
    const tilt = pitch
    camera.position.set(
      14 * Math.sin(angle) * Math.cos(tilt),
      14 * Math.sin(tilt) + 0.46,
      14 * Math.cos(angle) * Math.cos(tilt),
    )
    camera.lookAt(0, 0.46, 0)
    camera.updateMatrixWorld()
    assembly.position.y = interact ? 0 : Math.sin(phase * 1.01) * 0.052
    slabs.forEach(glowLayer)
    const patterns = [[0, 1, 2, 3], [0], [0, 1], [1, 2], [2], [4, 3], [3, 1], [2, 4], [5]]
    const on = patterns[route] ?? patterns[0]
    for (let i = 0; i < rails.length; i++) {
      const { tube, path, pulse, cube, tail } = rails[i]
      const live = on.includes(i)
      const at = (flowTime * 0.51) % on.length
      const show = live && (route === 0 || !playing || Math.floor(at) === on.indexOf(i))
      const t = route === 0 ? (phase * 0.22 + i * 0.33) % 1 : !playing ? 0.54 : at % 1
      const reversed = (route === 3 && i === 1) || (route === 5 && i === 4) || (route === 7 && i === 2)
      pulse.visible = show
      tube.material.opacity = show ? 0.74 : live ? 0.49 : i >= 4 ? 0 : 0.065
      const scale = show ? 1 : 0.013
      if (show) {
        pulse.position.copy(path.getPointAt(reversed ? 1 - t : t))
        cube.rotation.set(phase * 0.72, phase * 0.87, phase * 0.53)
        pulse.scale.setScalar(scale)
      }
      tail.forEach((ball, j) => {
        const u = t - (j + 1) * 0.013
        ball.visible = show && u >= 0
        if (ball.visible) ball.position.copy(path.getPointAt(reversed ? 1 - u : u))
      })
    }
    renderer.render(scene, camera)
    drawPins(assembly, camera, width, height, focus, route)
  }
  function tick(now) {
    raf = 0
    if (!visible || document.hidden) return
    if (last && now - last < 31 && !dirty) {
      wake()
      return
    }
    const dt = Math.min(0.072, (now - (last || now)) / 1000)
    last = now
    if (playing && !drag) {
      phase += dt
      flowTime += dt
    }
    dirty = false
    paint()
    if ((playing && !drag) || dirty) wake()
  }
  function wake() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick)
  }
  function refresh() {
    dirty = true
    wake()
  }
  let detach = () => {}
  if (!manual) {
    const obs = new IntersectionObserver(
      (es) => {
        visible = es[0].isIntersecting
        if (visible) refresh()
      },
      { rootMargin: '90px' },
    )
    obs.observe(root)
    const ro = new ResizeObserver(resize)
    ro.observe(root)
    detach = () => {
      obs.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', refresh)
    }
    document.addEventListener('visibilitychange', refresh)
    c.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      visible = false
      fallback()
    })
    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      drag = { x: e.clientX, y: e.clientY, ox: offset, py: pitch, moved: false }
      c.setPointerCapture(e.pointerId)
    })
    c.addEventListener('pointermove', (e) => {
      if (!drag) return
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true
      if (!drag.moved) return
      interact = true
      offset = T.MathUtils.clamp(drag.ox + (dx / width) * 2.65, -1.41, 0.73)
      pitch = T.MathUtils.clamp(drag.py + (dy / height) * 0.56, 0.22, 0.54)
      refresh()
    })
    c.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved) {
        const level = pointer(e)
        if (level >= 0) onPick(level)
      }
      drag = null
      refresh()
    })
    c.addEventListener('pointercancel', () => {
      drag = null
      refresh()
    })
    c.addEventListener('lostpointercapture', () => {
      drag = null
      refresh()
    })
  }
  root.dataset.renderer = 'three'
  resize()
  paint()
  if (poster) poster.hidden = true
  return {
    frame(t, { layer = -1, bus = 0, local = t, power = 1, angle = 0.585, tilt = 0.366 } = {}) {
      interact = true
      phase = t
      flowTime = local
      focus = layer
      route = bus
      shade = power
      az = angle
      pitch = tilt
      playing = true
      paint()
      return c
    },
    set(i, r = 0) {
      focus = i
      route = r
      flowTime = 0.13
      root.dataset.level = String(i)
      root.dataset.route = String(r)
      refresh()
    },
    pause(p) {
      playing = !p
      refresh()
    },
    reset() {
      offset = 0
      pitch = 0.366
      interact = false
      phase = 1.2
      refresh()
    },

    dispose() {
      visible = false
      cancelAnimationFrame(raf)
      detach()
      const resources = new Set([...mats.values(), ...prim.values(), ...cacheTex.values(), glowMap])
      scene.traverse((obj) => {
        if (obj.geometry) resources.add(obj.geometry)
        if (obj.material) resources.add(obj.material)
        if (obj.material?.map) resources.add(obj.material.map)
      })
      resources.forEach((resource) => resource.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
