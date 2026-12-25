// A full-screen triangle, shared by the glass pass and the gallery backgrounds.
export const full = `#version 300 es
out vec2 coord;
void main() {
  coord = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(coord * 2. - 1., 0., 1.);
}`

export const glacier = `#version 300 es
precision highp float;
in vec2 coord;
uniform float seconds;
uniform float night;
uniform float strength;
out vec4 pixel;

float glow(float x) { return exp2(-x * x); }

// Signed distance across a shelf. The shaded underside, bright bevel and
// hairline reflection travel together as the boundary bends.
vec3 shelf(float d, float width, vec3 tint) {
  float aa = max(fwidth(d), .0001);
  float line = 1. - smoothstep(0., 1.5 * aa, abs(d));
  float x = d / width;
  float body = .72 * glow((x + .72) * 1.36) + .22 * glow((x - .6) * 1.6);
  float facet = (1. - smoothstep(-aa, aa, d)) * glow(x * 2.8);
  float light = .58 * glow((x + .17) * 9.) + .43 * glow((x - .08) * 12.);
  vec3 rim = mix(vec3(.20, .115, .055), vec3(.15, .38, .48), night);
  return tint * (body + .72 * facet) + rim * (line * .68 + light);
}

// Three fine glints split and rejoin along the moving edge.
float veins(float edge, float spread, float along) {
  float d = edge + spread;
  float aa = max(fwidth(d), .0001);
  float lines = glow(d / (1.2 * aa))
              + .60 * glow((d + .24 * spread) / aa)
              + .33 * glow((d + .35 * spread) / aa);
  return lines * glow(3. * along);
}

void main() {
  vec2 p = vec2(coord.x, 1. - coord.y);
  float t = seconds * .23;
  float x = p.x, y = p.y;
  float a = sin(t), b = cos(.74 * t + .5);
  float u = x + .028 * sin(6. * y + .72 * t);
  float v = y + .035 * sin(6. * x - .56 * t);
  float left = u + .78 * y - .51 - .096 * cos(5.6 * v + .63 * a) + .044 * b;
  float right = .88 - .73 * smoothstep(.36, 1.29, u + .066 * a)
                + .086 * sin(5.45 * x + .73 * b) - v;
  vec3 blue = mix(vec3(-.25, -.103, -.012), vec3(.018, .12, .265), night);
  vec3 aqua = mix(vec3(-.24, -.006, -.025), vec3(.01, .25, .30), night);
  vec3 lilac = mix(vec3(-.117, -.16, .014), vec3(.18, .105, .36), night);
  vec3 base = mix(vec3(.951, .978, 1.), vec3(.036, .069, .142), night);
  vec3 ice = blue * .87 * glow((left + .22) * 2.4);
  ice += aqua * .62 * glow((right + .3) * 2.8);
  ice += lilac * .90 * glow((1.06 - x) * 2.2) * glow((y + .12 * a) * 3.3);

  vec3 sky = mix(blue, aqua, .35 + .34 * sin(t - 7.3 * v));
  ice += shelf(left, .194, sky) * .70;
  ice += shelf(left + .102 + .08 * sin(7. * v + t), .112, blue) * .47;
  ice += shelf(left - .092 + .069 * sin(5. * v - .5 * t), .08, lilac) * .34;

  vec3 sea = mix(blue, aqua, .5 + .45 * cos(7. * u + t));
  float bend = .092 * sin(6.1 * u - .52 * t) + .033 * sin(9. * y + t);
  ice += shelf(right, .225, sea) * .93;
  ice += shelf(right + .12 + bend, .152, mix(blue, lilac, .39)) * .85;
  ice += shelf(right + .285 + bend * .48, .134, aqua) * .60;
  ice += shelf(right - .07 + .50 * bend, .118, lilac) * .43;

  float glints = veins(right, .062 + .037 * sin(9. * u - t), u - .63 + .21 * a)
               + veins(left, .06 + .041 * cos(11. * v + t), v - .25 + .19 * b);
  ice += mix(vec3(.36,.18,.09),vec3(.14,.23,.38),night) * .56 * glints;

  // Sub-pixel dithering only. Keep the pattern stable as the colours move.
  float dither = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  pixel = vec4(base + ice * strength + (dither - .5) / 255., 1.);
}`

// Both the background-only canvas and the homepage use this program.
export function linkProgram(gl, vertex, fragment) {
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
    gl.bindAttribLocation(prg, 0, 'pos')
    gl.bindAttribLocation(prg, 1, 'normal')
    gl.linkProgram(prg)

    if (!gl.getProgramParameter(prg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prg))
    return prg
  } catch (err) {
    gl.deleteProgram(prg)
    throw err
  }
}

export function pixelRatioFor(width, height, dpr) {
  // Native DPR at 1440 × 900 on a Retina screen or 4K on an external display.
  return Math.min(dpr, 3, Math.sqrt(8_400_000 / (width * height)))
}

export function createGlacier(gl) {
  const program = linkProgram(gl, full, glacier)
  const seconds = gl.getUniformLocation(program, 'seconds')
  const night = gl.getUniformLocation(program, 'night')
  const strength = gl.getUniformLocation(program, 'strength')
  return {
    draw(time, dark, intensity) {
      gl.useProgram(program)
      gl.uniform1f(seconds, time)
      gl.uniform1f(night, dark)
      gl.uniform1f(strength, intensity * (1 - 0.39 * dark))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteProgram(program)
    },
  }
}
