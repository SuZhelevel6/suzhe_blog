import * as T from 'three'
import { faceTexture, typeTexture } from './art'
import { piano, toy } from './toy'
import { cameraAt, scenePose, type Display, type SceneState } from './space'

// Read perspective depth, reconstruct view distance, then gather a bounded disc.
// This is a screen-space approximation. The movie instead samples the lens.
function makeLens() {
  const target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const pass = new T.Scene()
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    colorMap: { value: target.texture },
    depthMap: { value: target.depthTexture },
    focus: { value: 8.2 },
    aperture: { value: 0 },
    aspect: { value: 16 / 9 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
     void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `varying vec2 vUv;
     uniform sampler2D colorMap,depthMap;
     uniform float focus,aperture,aspect;
     void main(){
       float z = texture2D(depthMap,vUv).x;
       float distanceToEye = (0.1*60.) / (60. - z * (60. - 0.1));
       float radius = min(0.034,abs(1. - focus/distanceToEye)*aperture*0.007);
       vec3 sum=texture2D(colorMap,vUv).rgb;
       for(int i=0;i<22;i++){
         float f=float(i)+0.5;
         vec2 delta=vec2(cos(f*2.39996)/aspect,sin(f*2.39996))*sqrt(f/22.);
         sum+=texture2D(colorMap,vUv+radius*delta).rgb;
       }
       gl_FragColor=vec4(sum/23.,1.);
       #include <colorspace_fragment>
     }`,
  })
  const quad = new T.PlaneGeometry(2, 2)
  pass.add(new T.Mesh(quad, material))
  return {
    render(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, s: SceneState) {
      const el = renderer.domElement
      target.setSize(el.width, el.height)
      uniforms.focus.value = s.lens.focus
      uniforms.aperture.value = s.lens.aperture
      uniforms.aspect.value = camera.aspect
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(pass, eye)
    },
    dispose() {
      target.dispose()
      quad.dispose()
      material.dispose()
    },
  }
}
function plate(source: HTMLCanvasElement, width: number) {
  const map = new T.CanvasTexture(source)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, (width * source.height) / source.width),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.025 }),
  )
  const group = new T.Group()
  group.add(mesh)
  return group
}
export function createRenderer(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext): Display {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const bg = new T.Color(0x0b1727)
  const camera = new T.PerspectiveCamera(35, 16 / 9, 0.1, 60)
  const observer = new T.PerspectiveCamera(37, 16 / 9, 0.1, 90)
  const groups = [plate(faceTexture(), 13.6), piano(), toy(), plate(typeTexture(), 3.43)]
  for (const part of groups[1].children) part.receiveShadow = true
  for (const part of groups[2].children) part.castShadow = true
  scene.add(...groups)
  const decor = new T.Group()
  const grid = new T.GridHelper(24, 24, 0x6089b8, 0x213853)
  grid.position.y = -3.1
  const cameraBody = new T.Mesh(
    new T.BoxGeometry(1.21, 0.74, 0.74),
    new T.MeshPhongMaterial({ color: 0x598ddd }),
  )
  const glass = new T.Mesh(
    new T.CylinderGeometry(0.265, 0.44, 0.49, 24),
    new T.MeshPhongMaterial({ color: 0x58c9d9 }),
  )
  glass.rotation.x = -Math.PI / 2
  glass.position.z = -0.575
  cameraBody.add(glass)
  const guide = new T.BufferGeometry()
  const vertices = new T.BufferAttribute(new Float32Array(8 * 2 * 3), 3)
  guide.setAttribute('position', vertices)
  const lines = new T.LineSegments(
    guide,
    new T.LineBasicMaterial({ color: 0x90dfff, transparent: true, opacity: 0.82 }),
  )
  lines.frustumCulled = false
  const outline = new T.BoxHelper(groups[2], 0xffce77)
  decor.add(grid, cameraBody, lines, outline)
  scene.add(decor)
  const key = new T.DirectionalLight(0xffe3b5, 2.45)
  key.position.set(5, 8, 6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 24 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.018
  const rim = new T.DirectionalLight(0x90cfff, 2.13)
  rim.position.set(-4, 3, -5)
  scene.add(key, rim, new T.HemisphereLight(0xf9f9ff, 0xae8063, 1.46))
  const ray = new T.Raycaster()
  let lens: ReturnType<typeof makeLens> | undefined
  const styles = groups.map((g) =>
    g.children.map((o) => (o as T.Mesh<T.BufferGeometry, T.Material>).material),
  )
  let screenW = 0,
    screenH = 0
  function locate(s: SceneState, spread: number) {
    groups.forEach((group, i) => {
      const l = s.layers[i],
        p = scenePose(s, i, spread)
      group.visible = l.visible && l.opacity > 0
      if (i === 2) key.castShadow = l.visible && l.opacity >= 0.5
      group.position.set(p.x, p.y, p.z)
      if (i === 2) group.scale.setScalar(s.lens.scale)
      const transparent = l.opacity < 1
      for (const mat of styles[i]) {
        mat.opacity = l.opacity
        if (mat.transparent !== transparent) {
          mat.transparent = transparent
          mat.depthWrite = !transparent
          mat.needsUpdate = true
        }
      }
    })
    scene.updateMatrixWorld(true)
  }
  function diagram(s: SceneState) {
    decor.visible = true
    cameraBody.position.copy(camera.position)
    cameraBody.quaternion.copy(camera.quaternion)
    const target = new T.Vector3(0, 0, 1.6)
    const r = 19.5 / s.zoom,
      p = (s.pitch * Math.PI) / 180,
      a = (s.yaw * Math.PI) / 180
    observer.position.set(
      Math.cos(p) * Math.sin(a) * r,
      Math.sin(p) * r,
      Math.cos(p) * Math.cos(a) * r + 1.6,
    )
    observer.lookAt(target)
    camera.updateMatrixWorld()
    const tip = camera.position,
      corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([x, y]) =>
        new T.Vector3(x, y, 1)
          .unproject(camera)
          .sub(tip)
          .multiplyScalar(s.lens.distance / camera.far)
          .add(tip),
      )
    corners.forEach((v, i) => {
      tip.toArray(vertices.array, i * 12)
      v.toArray(vertices.array, i * 12 + 3)
      v.toArray(vertices.array, i * 12 + 6)
      corners[(i + 1) % 4].toArray(vertices.array, i * 12 + 9)
    })
    vertices.needsUpdate = true
    outline.visible = groups[s.selected].visible
    if (outline.visible) outline.setFromObject(groups[s.selected])
  }
  function draw(s: SceneState, w: number, h: number) {
    if (!w || !h) return
    if (screenW !== w || screenH !== h) {
      screenW = w
      screenH = h
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8, 1400 / w))
      renderer.setSize(w, h, false)
    }
    const pv = cameraAt(s.lens)
    camera.position.set(pv.x, pv.y, pv.z)
    camera.fov = s.lens.fov
    camera.aspect = w / h
    camera.lookAt(s.lens.x, 0, 0)
    camera.updateProjectionMatrix()
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, w, h)
    renderer.setClearColor(bg)
    decor.visible = false
    if (s.observer) {
      // Cinematic projection uses the unseparated set. Only the diagram is exploded.
      locate(s, s.spread)
      diagram(s)
      observer.aspect = w / h
      observer.updateProjectionMatrix()
      renderer.render(scene, observer)
      const inset = Math.round(w * 0.31),
        ih = Math.round((inset * h) / w)
      const x = w - inset - 10,
        y = h - ih - 10
      renderer.setScissorTest(true)
      renderer.setScissor(x - 1, y - 1, inset + 2, ih + 2)
      renderer.setClearColor(0x8db8e3)
      renderer.clear()
      renderer.setClearColor(bg)
      renderer.setScissor(x, y, inset, ih)
      renderer.setViewport(x, y, inset, ih)
      decor.visible = false
      locate(s, 0)
      renderer.render(scene, camera)
      renderer.setScissorTest(false)
      locate(s, s.spread)
    } else {
      locate(s, 0)
      if (s.lens.aperture > 0) {
        lens ??= makeLens()
        lens.render(renderer, scene, camera, s)
      } else renderer.render(scene, camera)
    }
  }
  return {
    draw,
    pick(x, y) {
      ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), observer)
      const hit = ray.intersectObjects(
        groups.filter((x) => x.visible),
        true,
      )[0]
      return hit ? groups.findIndex((g) => hit.object.parent === g) : -1
    },
    dispose() {
      lens?.dispose()
      key.shadow.dispose()
      scene.traverse((obj) => {
        if (!(obj instanceof T.Mesh || obj instanceof T.LineSegments)) return
        obj.geometry.dispose()
        for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
          if ('map' in m) m.map?.dispose()
          m.dispose()
        }
      })
      scene.clear()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
