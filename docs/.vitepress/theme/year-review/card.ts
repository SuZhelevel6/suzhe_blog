import { indicators, fmt, type Term } from './data'
import { drawOrbit } from './particles'

// Export the chosen artwork and public figures only, without capturing the page.
export function saveCard(shape: number, term: Term) {
  const card = document.createElement('canvas')
  card.width = 1080
  card.height = 1440
  const ctx = card.getContext('2d')!
  ctx.fillStyle = '#070813'
  ctx.fillRect(0, 0, 1080, 1440)
  const art = document.createElement('canvas')
  art.width = art.height = 1100
  drawOrbit(art, shape)
  ctx.drawImage(art, 90, 155, 900, 900)
  const gradient = ctx.createLinearGradient(150, 0, 930, 0)
  gradient.addColorStop(0, '#75e8ff')
  gradient.addColorStop(0.52, '#a9a2ff')
  gradient.addColorStop(1, '#efa7ff')
  ctx.textAlign = 'center'
  function write(text: string, x: number, y: number, size: number, weight: number, color: string | CanvasGradient) {
    ctx.fillStyle = color
    ctx.font = weight + ' ' + size + 'px "Helvetica Neue", "PingFang SC", sans-serif'
    ctx.fillText(text, x, y)
  }
  write('2 0 2 6    /    Y E A R   I N   A I', 540, 95, 26, 500, gradient)
  write('我和 AI 的这一年', 540, 201, 74, 700, '#f4f4ff')
  write('「' + term[0] + '」', 540, 1050, 64, 600, gradient)
  write('在 ' + fmt(term[1]) + ' 条发言中留下回响', 540, 1114, 31, 400, '#c5c3df')
  ctx.fillStyle = '#34334b'
  ctx.fillRect(90, 1183, 900, 1)
  indicators.slice(0, 3).forEach((item, i) => {
    write(fmt(item.value), 222 + i * 318, 1286, 65, 600, '#f5f3ff')
    write(item.name, 222 + i * 318, 1336, 26, 400, '#aaaac8')
  })
  write('Cursor  ×  Codex     ·     截至 2026.12.28', 540, 1410, 22, 400, '#898ba9')
  card.toBlob(blob => {
    if (!blob) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'year-in-ai-2026.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  })
}
