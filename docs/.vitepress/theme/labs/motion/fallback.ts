import { faceTexture, typeTexture } from './art'
import { withBase } from 'vitepress'
import { frameHeight, scenePose, type Display } from './space'

/** A usable projection sketch for browsers with disabled or lost WebGL. */
export function createFallback(el: HTMLCanvasElement, refresh: () => void): Display {
  const c = el.getContext('2d')!
  const mouse = new Image()
  mouse.onload = refresh
  mouse.src = withBase('/ai-video/mouse.webp')
  const clock = faceTexture(),
    title = typeTexture()
  return {
    draw(s, w, h) {
      const ratio = Math.min(devicePixelRatio || 1, 2)
      el.width = Math.round(w * ratio)
      el.height = Math.round(h * ratio)
      c.setTransform(el.width / 960, 0, 0, el.height / 540, 0, 0)
      c.fillStyle = '#0b1829'
      c.fillRect(0, 0, 960, 540)
      const lens = s.lens
      const angle = ((s.observer ? s.yaw : lens.angle) * Math.PI) / 180
      for (let i = 0; i < 4; i++) {
        const l = s.layers[i]
        if (!l.visible) continue
        const p = scenePose(s, i, s.observer ? s.spread : 0)
        const depth = Math.max(
          1,
          lens.distance - Math.cos(angle) * p.z - Math.sin(angle) * (p.x - lens.x),
        )
        const scale = s.observer ? 49 * s.zoom : 540 / frameHeight(depth, lens.fov)
        const x = 480 + ((p.x - lens.x) * Math.cos(angle) - Math.sin(angle) * p.z) * scale
        const y = 270 - (p.y - p.z * (s.observer ? s.pitch / 80 : lens.y / lens.distance)) * scale
        c.save()
        c.translate(x, y)
        c.scale(scale, scale)
        c.globalAlpha = l.opacity
        if (s.observer) c.transform(0.84, -0.18, 0, 1, 0, 0)
        c.filter =
          'blur(' + Math.min(16, Math.abs(depth - lens.focus) * lens.aperture * 0.61) + 'px)'
        if (i === 0) c.drawImage(clock, -6.8, -3.825, 13.6, 7.65)
        if (i === 1) {
          for (let j = -8; j <= 8; j++) {
            c.fillStyle = '#ead7af'
            c.fillRect(0.645 * j - 0.32, -0.16, 0.623, 0.8)
            if (![2, 6].includes((j + 21) % 7)) {
              c.fillStyle = '#192435'
              c.fillRect(j * 0.645 + 0.18, -0.26, 0.27, 0.48)
            }
          }
        }
        if (i === 2 && mouse.naturalWidth) {
          c.scale(lens.scale, lens.scale)
          c.drawImage(mouse, -2.68, -1.754, 3.91, 2.199)
        }
        if (i === 3) c.drawImage(title, -1.715, -0.509, 3.43, 1.018)
        c.restore()
      }
    },
    dispose() {
      mouse.onload = null
      el.width = el.height = 1
    },
  }
}
