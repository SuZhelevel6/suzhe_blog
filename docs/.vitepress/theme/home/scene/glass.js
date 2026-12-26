import { vertex, fragment } from './optics.js'

function linkProgram(gl, vertex, fragment) {
  const prg = gl.createProgram()
  if (!prg) throw new Error('Unable to allocate WebGL program')
  try {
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
    gl.linkProgram(prg)

    if (!gl.getProgramParameter(prg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prg))
    return prg
  } catch (err) {
    gl.deleteProgram(prg)
    throw err
  }
}

export function createRenderer(canvas, mesh) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl || gl.isContextLost()) return
  const program = linkProgram(gl, vertex, fragment)
  const positions = gl.createBuffer()
  const indices = gl.createBuffer()
  function dispose() {
    gl.deleteBuffer(positions)
    gl.deleteBuffer(indices)
    gl.useProgram(null)
    gl.deleteProgram(program)
  }
  if (!positions || !indices) {
    dispose()
    return
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, positions)
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW)
  for (const i of [0, 1, 2]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, i === 2 ? 1 : 3, gl.FLOAT, false, 28, i * 12)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)
  gl.enable(gl.DEPTH_TEST)
  const lamp = gl.getUniformLocation(program, 'lamp')
  const night = gl.getUniformLocation(program, 'night')
  const pulse = gl.getUniformLocation(program, 'pulse')
  return {
    dispose,
    paint(x, y, dark, start, distance, energy) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform2f(lamp, x, y)
      gl.uniform1f(night, dark)
      gl.uniform3f(pulse, start, distance, energy)
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_INT, 0)
    },
  }
}
