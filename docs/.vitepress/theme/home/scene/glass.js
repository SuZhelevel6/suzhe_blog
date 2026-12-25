import { createGeometry, createStaticSignature, lettering, rotate, smooth } from './geometry.js'
import { opticalPasses } from './optics.js'

// Track every allocation immediately, even when a later pass fails to link.
function createRenderer(canvas, gl) {
  const PI = Math.PI
  const resources = []
  function keep(handle, remove) {
    if (!handle) throw new Error('Unable to allocate WebGL resource')
    resources.push(() => remove.call(gl, handle))
    return handle
  }
  function dispose() {
    if (!gl.isContextLost()) {
      gl.bindVertexArray(null)
      gl.useProgram(null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindRenderbuffer(gl.RENDERBUFFER, null)
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      for (const free of resources.reverse()) free()
    }
    resources.length = 0
  }

  function program(vertex, fragment) {
    const prg = keep(gl.createProgram(), gl.deleteProgram)
    function attach(type, code) {
      const shader = gl.createShader(type)
      if (!shader) throw new Error('Unable to allocate WebGL shader')
      try {
        gl.shaderSource(shader, code)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
          throw new Error(gl.getShaderInfoLog(shader))
        gl.attachShader(prg, shader)
      } finally {
        gl.deleteShader(shader)
      }
    }
    attach(gl.VERTEX_SHADER, vertex)
    attach(gl.FRAGMENT_SHADER, fragment)
    gl.bindAttribLocation(prg, 0, 'pos')
    gl.bindAttribLocation(prg, 1, 'normal')
    gl.linkProgram(prg)

    if (!gl.getProgramParameter(prg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prg))
    const info = { prg }
    for (const key of [
      'viewSize',
      'frame',
      'night',
      'lamp',
      'origin',
      'placement',
      'basis',
      'enamel',
      'wordWidth',
      'span',
      'gain',
    ])
      info[key] = gl.getUniformLocation(prg, key)
    return info
  }

  function createTarget(minFilter) {
    const framebuffer = keep(gl.createFramebuffer(), gl.deleteFramebuffer)
    const depth = keep(gl.createRenderbuffer(), gl.deleteRenderbuffer)
    const texture = keep(gl.createTexture(), gl.deleteTexture)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { framebuffer, depth, texture }
  }

  function resizeTarget(target, width, height, internalFormat, format) {
    gl.bindTexture(gl.TEXTURE_2D, target.texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, gl.UNSIGNED_BYTE, null)
    gl.bindRenderbuffer(gl.RENDERBUFFER, target.depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Unable to render glass texture')
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  let back, object, word, composite, highlights, streaks, vao, plate, mask, pieces, accents
  function setup() {
    const { full, environment, mesh, surface, charms, copy } = opticalPasses
    back = program(full, environment)
    object = program(mesh, charms)
    word = program(mesh, surface)
    composite = program(full, copy)
    highlights = program(mesh, opticalPasses.glint)
    streaks = program(full, opticalPasses.flare)

    const geometry = createGeometry()
    pieces = geometry.pieces
    accents = geometry.accents
    vao = keep(gl.createVertexArray(), gl.deleteVertexArray)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, keep(gl.createBuffer(), gl.deleteBuffer))
    gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW)

    for (let k = 0; k < 2; k++) {
      gl.enableVertexAttribArray(k)
      gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12)
    }

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, keep(gl.createBuffer(), gl.deleteBuffer))
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    plate = createTarget(gl.LINEAR)
    mask = createTarget(gl.LINEAR_MIPMAP_LINEAR)
  }

  let W0, H0, pixelRatio, sw, sh, mw, mh
  function resize(width, height, dpr) {
    if (W0 === width && H0 === height && dpr === pixelRatio) return
    W0 = width
    H0 = height
    pixelRatio = dpr
    // Bound fill rate on Retina displays. The full-resolution glass samples
    // a slightly smaller background image and a one-channel highlight mask.
    const ratio = Math.min(dpr, 2.5, Math.sqrt(3300000 / (W0 * H0)))
    const factor = Math.min(ratio, 1.6, Math.sqrt(1360000 / (W0 * H0)))
    const maskScale = Math.min(1.45, Math.sqrt(1120000 / (W0 * H0)))
    const pixels = (value) => Math.max(1, Math.round(value))
    canvas.width = pixels(W0 * ratio)
    canvas.height = pixels(H0 * ratio)
    sw = pixels(W0 * factor)
    sh = pixels(H0 * factor)
    mw = pixels(W0 * maskScale)
    mh = pixels(H0 * maskScale)
    resizeTarget(plate, sw, sh, gl.RGBA, gl.RGBA)
    resizeTarget(mask, mw, mh, gl.R8, gl.RED)
  }
  function draw(prg, obj, basis, x, y, z, scale) {
    gl.uniform3fv(prg.origin, obj.origin)
    gl.uniformMatrix3fv(prg.basis, false, basis)
    gl.uniform4f(prg.placement, x, y, z, scale)
    if (obj.color) gl.uniform3fv(prg.enamel, obj.color)
    gl.drawElements(gl.TRIANGLES, obj.count, gl.UNSIGNED_INT, obj.first * 4)
  }
  const drops = []
  let spawned = 0
  function release(u, v, t) {
    if (drops.length >= 6) drops.shift()
    drops.push({ u, v, t, type: spawned++ % 3 })
  }
  function rain(t, p, still) {
    if (still || p > 0.52) return
    const base = Math.max(16, Math.min(W0 * 0.029, H0 * 0.047, 41)) * (1 - smooth(0.13, 0.51, p))
    function tumble(kind, x, y, angle, size, phase) {
      draw(
        object,
        accents[kind],
        rotate(0.44 + 0.82 * Math.sin(angle), phase + angle * 0.87, angle * 0.68 + phase),
        x,
        y,
        0,
        size,
      )
    }
    // Offsets deliberately put the objects into different stages of free fall.
    for (let i = 0; i < 2; i++) {
      const q = t / 8.9 + [0.49, 0.9][i],
        cycle = Math.floor(q),
        u = q - cycle
      const vx = [0.239, 0.659, 0.458, 0.844, 0.307, 0.546, 0.376, 0.792][(i + cycle * 3) % 8]
      const v = -0.105 + 1.26 * (0.28 * u + 0.72 * u * u)
      const x = W0 * (vx + 0.032 * Math.sin(u * 4.8 + i * 2 + cycle * 4))
      const y = H0 * (v - p * 0.72)
      const k = (cycle + i) % 3
      // Give the header and the two lines of type a quiet band.
      const belowNav = smooth(Math.min(77, H0 * 0.115), Math.min(145, H0 * 0.18), y)
      const inType =
        (1 - smooth(0.42, 0.62, x / W0)) * smooth(0.405, 0.53, y / H0) * (1 - smooth(0.69, 0.84, y / H0))
      const atCaption =
        smooth(0.62, 0.76, x / W0) * smooth(0.6, 0.73, y / H0) * (1 - smooth(0.85, 0.98, y / H0))
      const scale = belowNav * (1 - 0.86 * inType) * (1 - 0.92 * atCaption)
      if (scale > 0.025 && y < H0 + base * 2)
        tumble(k, x, y, t * 0.78 + i, base * scale * [1.09, 0.86][i], 2.91 * i)
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const a = drops[i],
        s = t - a.t
      if (s > 3.2) {
        drops.splice(i, 1)
        continue
      }
      const y = a.v * H0 + H0 * (0.32 * s * s - 0.22 * s - p * 0.7)
      tumble(
        a.type,
        a.u * W0 + Math.sin(s * 2.4 + a.type * PI) * s * 50,
        y,
        s * 3.6,
        base * 1.36 * smooth(0, 0.15, s),
        a.type,
      )
    }
  }
  function drawGlints(scene, transforms, use) {
    const { width, p, centerY, still } = scene
    const gain = 1 - smooth(0.18, 0.43, p)
    if (!gain || still) return
    // Isolate actual specular peaks in a one-channel target. Occluded strokes
    // write depth as usual so their highlights cannot shine through the front.
    gl.bindTexture(gl.TEXTURE_2D, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, mask.framebuffer)
    gl.viewport(0, 0, mw, mh)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    use(highlights)
    for (const args of transforms) draw(highlights, ...args)

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    gl.bindTexture(gl.TEXTURE_2D, mask.texture)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.viewport(0, 0, canvas.width, canvas.height)
    const size = Math.max(0.36, Math.min(1.5, width / 820))
    gl.useProgram(streaks.prg)
    gl.uniform2f(streaks.span, size / W0, size / H0)
    gl.uniform1f(streaks.gain, gain)
    gl.enable(gl.SCISSOR_TEST)
    const ratio = canvas.height / H0
    const extent = width * (0.235 + p * 0.35) + 44
    gl.scissor(
      0,
      Math.floor((H0 - centerY - extent) * ratio),
      canvas.width,
      Math.ceil(extent * 2 * ratio),
    )
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.disable(gl.BLEND)
    gl.disable(gl.SCISSOR_TEST)
  }
  function paint(scene) {
    const { lamp, t, p, still, night, scroll } = scene
    function use(program) {
      gl.useProgram(program.prg)
      gl.uniform2f(program.viewSize, W0, H0)
      gl.uniform2fv(program.lamp, lamp)
      gl.uniform1f(program.wordWidth, scene.width)
      gl.uniform2f(program.frame, night, scroll)
      if (program === back) gl.uniform1f(program.night, night)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, plate.framebuffer)
    gl.bindTexture(gl.TEXTURE_2D, null)
    gl.viewport(0, 0, sw, sh)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    use(back)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.DEPTH_TEST)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.bindVertexArray(vao)
    use(object)
    rain(t, p, still)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, plate.texture)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    gl.useProgram(composite.prg)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    const transforms = lettering(scene, pieces, W0, H0)
    if (!transforms.length) return
    gl.bindVertexArray(vao)
    use(word)
    for (const args of transforms) draw(word, ...args)
    drawGlints(scene, transforms, use)
  }

  try {
    setup()
    return { resize, paint, release, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}

// A lost context cannot release its old handles. Drop the renderer, keep
// the same signature as SVG, and recreate the GPU passes once it recovers.
export function createSignature(canvas, invalidate) {
  let renderer, fallback
  const originalHidden = canvas.hidden
  const originalWidth = canvas.width
  const originalHeight = canvas.height

  function flat(error) {
    if (error) console.warn('SuZhe: using a static signature.', error)
    renderer?.dispose()
    renderer = undefined
    fallback ??= createStaticSignature(canvas)
    canvas.hidden = true
  }

  function start() {
    try {
      const gl = canvas.getContext('webgl2', {
        alpha: false,
        depth: true,
        antialias: true,
        powerPreference: 'low-power',
      })
      if (!gl || gl.isContextLost()) return flat()
      renderer = createRenderer(canvas, gl)
      fallback?.remove()
      fallback = undefined
      canvas.hidden = false
    } catch (error) {
      flat(error)
    }
  }

  function lost(event) {
    event.preventDefault()
    flat()
    invalidate()
  }

  function restored() {
    start()
    invalidate()
  }

  function dispose() {
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    renderer?.dispose()
    renderer = undefined
    fallback?.remove()
    fallback = undefined
    canvas.hidden = originalHidden
    canvas.width = originalWidth
    canvas.height = originalHeight
  }

  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  start()
  return {
    get available() {
      return !!renderer
    },
    resize(width, height, dpr) {
      try {
        renderer?.resize(width, height, dpr)
      } catch (error) {
        flat(error)
      }
    },
    release(x, y, t) {
      renderer?.release(x, y, t)
    },
    paint(scene) {
      if (renderer) {
        try {
          return renderer.paint(scene)
        } catch (error) {
          flat(error)
          invalidate()
        }
      }
      if (fallback) {
        fallback.style.width = scene.width + 'px'
        fallback.style.transform =
          'translate(' + scene.centerX + 'px,' + scene.centerY + 'px) translate(-50%,-50%)'
      }
    },
    dispose,
  }
}
