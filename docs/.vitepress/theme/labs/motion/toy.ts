import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// A light teaching rig. Batch details by finish so a row of teeth costs one draw.
function batch() {
  const bins = new Map<number, T.BufferGeometry[]>()
  function add(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    if (!bins.has(color)) bins.set(color, [])
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    bins.get(color)!.push(g.index ? g.toNonIndexed() : g)
  }
  function finish() {
    const out = new T.Group()
    for (const [code, parts] of bins) {
      const merged = mergeGeometries(parts)
      const mat = new T.MeshPhongMaterial({ color: code, shininess: 42, specular: 0xffecc4 })
      out.add(new T.Mesh(merged, mat))
      for (const p of parts) p.dispose()
    }
    return out
  }
  return { add, finish }
}
export function toy() {
  const { add, finish } = batch()
  const gold = 0xe59b38,
    light = 0xffd077,
    brown = 0x7d341e,
    ivory = 0xffe4bb,
    red = 0xec2022,
    black = 0x0c1723
  const pin = (c: number, x: number, y: number, z: number, r: number, h = r, d = r) =>
    add(new T.SphereGeometry(1, 24, 16).scale(r, h, d), c, x, y, z)
  const ring = (c: number, x: number, y: number, z: number, r: number, t: number, ry = 0) =>
    add(new T.TorusGeometry(r, t, 8, 36), c, x, y, z, 0, ry)
  pin(gold, -0.19, 0.62, 0, 0.631, 0.47, 0.424)
  pin(gold, 0.35, 0.77, 0, 0.427, 0.414, 0.405)
  pin(gold, 0.6, 0.71, 0, 0.322, 0.236, 0.232)
  for (const side of [-1, 1]) {
    const rot = side === 1 ? 0.55 : Math.PI - 0.55
    add(
      new T.SphereGeometry(1, 26, 14).scale(0.28, 0.29, 0.089),
      gold,
      0.24,
      1.09,
      0.36 * side,
      0.18,
      rot,
    )
    add(
      new T.SphereGeometry(1, 22, 14).scale(0.227, 0.234, 0.052),
      0x9d301f,
      0.278,
      1.095,
      0.415 * side,
      0.18,
      rot,
    )
    ring(light, 0.272, 1.095, 0.41 * side, 0.25, 0.022, rot)
    ring(light, 0.573, 0.822, 0.32 * side, 0.128, 0.017, rot)
    pin(black, 0.59, 0.825, 0.34 * side, 0.123)
    pin(0xfff9d4, 0.648, 0.891, 0.427 * side, 0.023)
    pin(ivory, 0.727, 0.631, 0.11 * side, 0.159, 0.126, 0.13)
    for (let j = 0; j < 3; j++) {
      const path = new T.QuadraticBezierCurve3(
        new T.Vector3(0.79, 0.644, 0.18 * side),
        new T.Vector3(0.84, 0.66, 0.34 * side),
        new T.Vector3(0.955, 0.527 + 0.103 * j, 0.569 * side),
      )
      add(new T.TubeGeometry(path, 8, 0.005, 5), light, 0, 0, 0)
    }
    const z = 0.394 * side
    add(new T.CylinderGeometry(0.292, 0.292, 0.098, 40), black, -0.271, 0.633, z, 0, 0, Math.PI / 2)
    ring(light, -0.271, 0.633, z + 0.048 * side, 0.279, 0.024)
    for (const [x, y, r] of [
      [-0.327, 0.68, 0.145],
      [-0.164, 0.552, 0.087],
    ]) {
      ring(light, x, y, z + 0.062 * side, r * 0.81, 0.021)
      pin(gold, x, y, z + 0.081 * side, 0.038)
      for (let j = 0; j < 12; j++) {
        const a = (Math.PI * j) / 6
        add(
          new T.BoxGeometry(0.044, 0.023, 0.02),
          light,
          x + r * Math.cos(a),
          y + r * Math.sin(a),
          z + 0.065 * side,
          a,
        )
        if (j % 3 === 0)
          add(new T.BoxGeometry(r * 1.59, 0.019, 0.019), gold, x, y, z + 0.062 * side, a)
      }
    }
    for (const s of [-1, 1]) {
      const x = s * 0.376 - 0.14,
        foot = x + s * 0.138 * side
      add(
        new T.CylinderGeometry(0.052, 0.045, 0.363, 16),
        brown,
        x,
        0.248,
        0.26 * side,
        s * side * 0.36,
      )
      pin(gold, x + 0.048 * s * side, 0.21, 0.272 * side, 0.092)
      pin(gold, foot, 0.081, 0.264 * side, 0.174, 0.081, 0.095)
    }
  }
  pin(0x990d21, 0.915, 0.729, 0, 0.091, 0.074, 0.093)
  add(new T.CylinderGeometry(0.052, 0.052, 0.296, 20), brown, -0.469, 1.126, 0, 0.155)
  for (const s of [-1, 1]) ring(light, -0.48 + s * 0.142, 1.37, 0, 0.13, 0.045)
  pin(red, -0.48, 1.278, 0, 0.046)
  const curve = new T.CatmullRomCurve3(
    [
      [-0.76, 0.583, 0],
      [-1.12, 0.606, 0.06],
      [-1.46, 0.305, 0.19],
      [-1.84, 0.213, 0.27],
      [-2.04, 0.475, 0.342],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  )
  add(new T.TubeGeometry(curve, 48, 0.035, 8), red, 0, 0, 0)
  pin(light, -2.04, 0.475, 0.342, 0.057)
  return finish()
}

export function piano() {
  const { add, finish } = batch()
  for (let k = -8; k <= 8; k++) {
    add(new RoundedBoxGeometry(0.632, 0.28, 2.76, 1, 0.04), 0xf3e6ca, k * 0.645, 0, 0)
    if (![2, 6].includes((k + 21) % 7) && k < 8)
      add(
        new RoundedBoxGeometry(0.335, 0.318, 1.513, 1, 0.048),
        0x111622,
        k * 0.645 + 0.321,
        0.245,
        -0.59,
      )
  }
  add(new T.BoxGeometry(11.05, 0.37, 2.79), 0x38222b, 0, -0.29, 0)
  add(new T.BoxGeometry(11.09, 0.049, 2.81), 0xcb833b, 0, -0.195, 0)
  return finish()
}
