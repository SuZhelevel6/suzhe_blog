import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Everything in the scene is procedural. The two screens depict the fictional reading app.
const sky = 0x8ca9ff
const mint = 0x52e1cf
const gold = 0xffb344
const ink = 0x172e56
const ice = 0xcad9f5
const TAU = Math.PI * 2

function ease(t: number) {
  const k = T.MathUtils.clamp(t, 0, 1)
  return k * k * (3 - 2 * k)
}

function face(title: string, right: boolean, ready: boolean) {
  const paper = document.createElement('canvas')
  paper.width = 768
  paper.height = 484
  const c = paper.getContext('2d')!
  const accent = right ? '#a7baff' : '#65f0d3'
  const bg = c.createLinearGradient(0, 0, 740, 420)
  bg.addColorStop(0, right ? '#243568' : '#103d53')
  bg.addColorStop(1, '#0a152e')
  c.fillStyle = bg
  c.beginPath()
  c.roundRect(0, 0, 768, 484, 32)
  c.fill()
  function block(x: number, y: number, w: number, h: number, fill: string, r = 9) {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  for (let i = 0; i < 3; i++) block(37 + 32 * i, 38, 18, 18, i ? '#93a9db8a' : accent)
  c.fillStyle = '#f8fbff'
  c.font = 'bold 84px system-ui, sans-serif'
  c.fillText(title, 47, 159)
  block(48, 207, 671, 229, '#ffffff0e', 26)
  block(82, 245, 82, 17, accent)
  block(182, 245, 140, 17, '#95abdb')
  block(125, 291, 200, 16, '#aabde5')
  block(341, 291, 130, 16, ready ? '#ffc36a' : '#768db6')
  block(125, 336, 130, 16, '#aac2ee')
  block(270, 336, 120, 16, '#6d88b3')
  block(82, 378, 48, 15, accent)
  if (ready) {
    c.fillStyle = '#ffc26a'
    c.beginPath()
    c.moveTo(550, 232)
    c.lineTo(657, 232)
    c.lineTo(657, 394)
    c.lineTo(604, 358)
    c.lineTo(550, 394)
    c.closePath()
    c.fill()
    c.strokeStyle = '#52331a'
    c.lineWidth = 15
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(574, 296)
    c.lineTo(595, 317)
    c.lineTo(634, 272)
    c.stroke()
  } else {
    for (let i = 0; i < 3; i++) block(550 + 36 * i, 310, 20, 20, accent)
  }
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.18 })
}

export function createScene(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-6, 6, 3, -3, 0.1, 80)
  const world = new T.Group()
  scene.add(world)
  scene.add(new T.HemisphereLight(0xe1f5ff, 0x4569a5, 1.65))
  function light(color: number, strength: number, x: number, y: number, z: number) {
    const sun = new T.DirectionalLight(color, strength)
    sun.position.set(x, y, z)
    scene.add(sun)
  }
  light(0xfff8eb, 2.2, -3, 7, 5)
  light(0xa1bfff, 2.6, 4, 3, -3)
  light(0x8cfbff, 0.7, -5, 2, -2)
  const cache = new Map<number, T.MeshStandardMaterial>()
  function surface(color: number) {
    if (!cache.has(color)) cache.set(color, new T.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.18 }))
    return cache.get(color)!
  }
  function part<G extends T.BufferGeometry, M extends T.Material>(
    parent: T.Object3D, shape: G, material: M, x: number, y: number, z: number,
  ) {
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function box(parent: T.Object3D, size: number[], pos: number[], color: number, radius = 0.06) {
    return part(parent, new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius),
      surface(color), pos[0], pos[1], pos[2])
  }
  function disc(parent: T.Object3D, radius: number, y: number, color: number, thickness: number) {
    return part(parent, new T.CylinderGeometry(radius, radius, thickness, 64), surface(color), 0, y, 0)
  }

  // Soft contact pools under the devices keep the angled screens grounded.
  const pool = document.createElement('canvas')
  pool.width = pool.height = 128
  const brush = pool.getContext('2d')!
  const fade = brush.createRadialGradient(64, 64, 8, 64, 64, 64)
  fade.addColorStop(0, '#000921e6')
  fade.addColorStop(1, '#00092100')
  brush.fillStyle = fade
  brush.fillRect(0, 0, 128, 128)
  const shadow = new T.MeshBasicMaterial({ map: new T.CanvasTexture(pool), transparent: true, depthWrite: false })
  function ground(x: number, w: number) {
    part(world, new T.PlaneGeometry(w, 3.8), shadow, x, -1.09, 0.04).rotation.x = -Math.PI / 2
  }

  const left = face('Codex', false, true)
  const waiting = face('Cursor', true, false)
  const accepted = face('Cursor', true, true)
  const screenGeo = new T.PlaneGeometry(3.05, 1.92)
  function computer(right: boolean) {
    const body = new T.Group()
    world.add(body)
    const sign = right ? 1 : -1
    body.position.set(sign * 4.02, -0.93, 0)
    body.rotation.y = -sign * 0.31
    ground(body.position.x, 5.1)
    box(body, [3.55, 0.16, 2.24], [0, 0, 0.03], 0x718aba, 0.07)
    box(body, [3.5, 0.065, 2.2], [0, 0.085, 0.025], ice)
    box(body, [3.12, 0.06, 1.09], [0, 0.12, -0.26], ink)
    for (let i = 0; i < 4; i++) {
      box(body, [2.96 - i * 0.04, 0.035, 0.14], [0, 0.162, -0.65 + i * 0.25], 0x566d9d, 0.01)
    }
    box(body, [1.14, 0.03, 0.55], [0, 0.125, 0.68], 0x98acd1)
    box(body, [0.46, 0.024, 0.018], [0, 0.016, 1.16], right ? sky : mint)
    const lid = new T.Group()
    lid.position.set(0, 0.09, -0.96)
    lid.rotation.x = -0.21
    body.add(lid)
    box(lid, [3.34, 2.25, 0.15], [0, 1.14, 0], 0x819bcc, 0.12)
    box(lid, [3.27, 2.18, 0.095], [0, 1.14, 0.065], 0x0b152d, 0.09)
    return part(lid, screenGeo, right ? waiting : left, 0, 1.13, 0.119)
  }
  computer(false)
  const receiver = computer(true)

  ground(0, 4.4)
  const library = new T.Group()
  library.position.set(0, -0.97, 0.36)
  world.add(library)
  disc(library, 1.39, 0, 0x355392, 0.25)
  disc(library, 1.34, 0.14, 0x7ba6f5, 0.05)
  disc(library, 1.31, 0.21, 0x243f7b, 0.11)
  const ring = part(library, new T.TorusGeometry(1.19, 0.02, 8, 72), new T.MeshBasicMaterial({ color: mint }), 0, 0.27, 0)
  ring.rotation.x = -Math.PI / 2
  const books = new T.Group()
  library.add(books)
  for (let i = 0; i < 3; i++) {
    const book = new T.Group()
    books.add(book)
    book.position.y = 0.46 + 0.37 * i
    book.rotation.y = [0.24, -0.18, 0.06][i]
    const cover = [0x596ad7, 0x158e96, 0x3167de][i]
    box(book, [1.91, 0.28, 1.12], [0.02, 0, 0], 0xf6f8ff, 0.045)
    for (const side of [-1, 1]) box(book, [2.02, 0.063, 1.21], [0, side * 0.15, 0], cover, 0.03)
    box(book, [0.17, 0.35, 1.2], [-0.949, 0, 0], cover)
    box(book, [0.19, 0.04, 0.32], [0.48 - 0.37 * i, 0.05, 0.58], i === 2 ? gold : 0xb0dce8, 0.015)
  }

  const note = new T.Group()
  world.add(note)
  box(note, [1.13, 1.32, 0.14], [0, 0, 0], 0xffe9b7, 0.09)
  box(note, [0.26, 0.45, 0.055], [0.24, 0.48, 0.079], 0xf17b22, 0.026)
  for (let i = 0; i < 3; i++) {
    const len = [0.69, 0.81, 0.54][i]
    box(note, [len, 0.063, 0.024], [len / 2 - 0.4, 0.055 - 0.19 * i, 0.078], 0x71513b, 0.01)
  }
  box(note, [0.35, 0.092, 0.024], [-0.226, 0.37, 0.078], 0xd58528, 0.02)

  const path = new T.CatmullRomCurve3([
    new T.Vector3(-3.44, 0.18, -0.14), new T.Vector3(-1.93, 1.35, 0.1),
    new T.Vector3(0, 1.12, 0.5), new T.Vector3(1.93, 1.35, 0.1),
    new T.Vector3(3.44, 0.18, -0.14),
  ])
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.033, 8, 6), new T.MeshBasicMaterial(), 45)
  const matrix = new T.Matrix4()
  for (let i = 0; i < 45; i++) {
    const at = path.getPointAt(i / 44)
    dots.setMatrixAt(i, matrix.makeTranslation(at.x, at.y, at.z))
    dots.setColorAt(i, new T.Color(i < 22 ? mint : sky))
  }
  world.add(dots)
  const bead = part(world, new T.SphereGeometry(0.085, 12, 8), new T.MeshBasicMaterial({ color: gold }), 0, 0, 0)
  let width = 0, height = 0
  function draw(progress: number, yaw: number) {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    if (width !== w || height !== h) {
      width = w
      height = h
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
      renderer.setSize(w, h, false)
      const half = Math.max(2.38, 6.33 * h / w)
      camera.left = -half * w / h
      camera.right = -camera.left
      camera.top = half
      camera.bottom = -half
      camera.updateProjectionMatrix()
    }
    const t = progress
    const read = ease((t - 0.53) / 0.42)
    const write = ease((t - 0.05) / 0.39)
    const position = 0.5 * (read + write)
    camera.position.set(yaw * 2.1, 4.6 + Math.sin(t * Math.PI) * 0.8, 13)
    camera.lookAt(0, 0.12, 0)
    bead.position.copy(path.getPointAt(position))
    note.position.copy(bead.position)
    const center = Math.sin(Math.PI * position)
    note.position.y += 0.03 * Math.sin(t * TAU * 2)
    note.rotation.set(-0.22, -0.46 + t * 0.96, -0.14 * Math.cos(position * Math.PI))
    note.scale.setScalar(0.24 + 0.76 * center)
    note.visible = t < 0.95
    bead.visible = t < 0.95
    books.position.y = 0.06 * Math.sin(Math.PI * t) + 0.08 * Math.sin(Math.PI * write)
    books.rotation.y = -0.17 + 0.29 * position
    receiver.material = t >= 0.9 ? accepted : waiting
    renderer.render(scene, camera)
  }
  function dispose() {
    const geometries = new Set<T.BufferGeometry>()
    const materials = new Set<T.Material>([left, waiting, accepted, shadow, ...cache.values()])
    scene.traverse(obj => {
      if (obj instanceof T.Mesh) {
        geometries.add(obj.geometry)
        materials.add(obj.material)
      }
    })
    for (const g of geometries) g.dispose()
    for (const m of materials) {
      if (m instanceof T.MeshBasicMaterial) m.map?.dispose()
      m.dispose()
    }
    dots.dispose()
    renderer.dispose()
  }
  return { draw, dispose }
}
