import { entrance, type CardSpec } from './model'

export function drawCard(
  canvas: HTMLCanvasElement,
  config: CardSpec,
  time: number,
  toy?: HTMLImageElement,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width: W, height: H } = canvas
  ctx.save()
  ctx.scale(W / 960, H / 540)
  ctx.fillStyle = config.bg
  ctx.fillRect(0, 0, 960, 540)
  const glow = ctx.createRadialGradient(786, 157, 0, 786, 157, 498)
  glow.addColorStop(0, '#ffde9135')
  glow.addColorStop(1, '#bc923400')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 960, 540)
  ctx.save()
  ctx.translate(748, 284)
  ctx.rotate(-0.33 + time * 0.1)
  for (const radius of [201, 208, 265]) {
    ctx.strokeStyle = '#ffcf823d'
    ctx.lineWidth = radius === 208 ? 5 : 1.7
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (let i = 0; i < 60; i++) {
    ctx.rotate(Math.PI / 30)
    ctx.lineWidth = i % 5 ? 1.4 : 3
    ctx.strokeStyle = i % 5 ? '#ffe4a53d' : '#ffcf8288'
    ctx.beginPath()
    ctx.moveTo(0, 252)
    ctx.lineTo(0, i % 5 ? 244 : 226)
    ctx.stroke()
  }
  ctx.restore()
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = i % 2 ? '#edcd8e70' : '#fff2e53d'
    ctx.beginPath()
    ctx.arc((41 + i * 131) % 953, (i * 59 + time * 7) % 528, 1 + (i % 3) * 0.42, 0, Math.PI * 2)
    ctx.fill()
  }
  const layer = (id: 'title' | 'mouse', x: number, y: number, paint: () => void) => {
    const p = entrance(config, time, id)
    ctx.save()
    ctx.globalAlpha = p.alpha
    ctx.translate(x + p.x, y + p.y)
    ctx.scale(p.scale, p.scale)
    paint()
    ctx.restore()
  }
  layer('mouse', 690, 267, () => {
    if (toy?.naturalWidth) ctx.drawImage(toy, -248, -139.5, 496, 279)
  })
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  layer('title', 246, 263, () => {
    ctx.fillStyle = config.ink
    ctx.font = 'italic 700 ' + config.size + 'px Georgia, "Songti SC", serif'
    const label = config.title.replace(/\.$/, '')
    ctx.fillText(label, 0, -23, 406)
    const w = Math.min(406, ctx.measureText(label).width)
    ctx.fillStyle = '#ff5148'
    if (config.title.endsWith('.')) {
      ctx.beginPath()
      ctx.arc(w / 2 + 13, -22 + config.size * 0.245, config.size * 0.074, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = config.ink
    ctx.font = '500 31px "PingFang SC","Microsoft YaHei",sans-serif'
    ctx.fillText(config.subtitle, 0, config.size * 0.56, 420)
  })
  ctx.restore()
}

export function recordingType() {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement.prototype.captureStream !== 'function'
  )
    return ''
  return (
    ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((type) =>
      MediaRecorder.isTypeSupported(type),
    ) || ''
  )
}
