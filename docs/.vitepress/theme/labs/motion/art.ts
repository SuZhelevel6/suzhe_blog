// Painted textures for both renderers. No network dependency or external fonts.
export function faceTexture() {
  const c = document.createElement('canvas')
  c.width = 1280
  c.height = 720
  const g = c.getContext('2d')!
  const glow = g.createRadialGradient(874, 196, 4, 724, 305, 830)
  glow.addColorStop(0, '#224f69')
  glow.addColorStop(0.6, '#122e41')
  glow.addColorStop(1, '#07121f')
  g.fillStyle = glow
  g.fillRect(0, 0, c.width, c.height)
  for (let i = 1; i < 330; i++) {
    g.fillStyle = i % 9 ? '#9dc7df4f' : '#ffdd8888'
    g.beginPath()
    g.arc((i * 91.73) % 1280, Math.cos(i * 2.3) * 312 + 366, 1 + (i % 3) * 0.49, 0, Math.PI * 2)
    g.fill()
  }
  g.translate(897, 340)
  for (const [r, w] of [
    [469, 18],
    [450, 3],
    [406, 2],
    [332, 3],
    [323, 8],
    [229, 2],
    [56, 7],
  ]) {
    g.strokeStyle = r === 450 ? '#f7dc9e' : '#b68953'
    g.lineWidth = w
    g.beginPath()
    g.arc(0, 0, r, 0, Math.PI * 2)
    g.stroke()
  }
  g.save()
  for (let i = 0; i < 120; i++) {
    g.fillStyle = '#ffe2a9'
    g.fillRect(-2, -444, i % 5 === 0 ? 6 : 2, i % 5 === 0 ? 32 : 16)
    g.rotate(Math.PI / 60)
  }
  g.restore()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '44px Georgia,serif'
  for (const num of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
    g.fillStyle = '#fdd58d'
    g.fillText(num, 0, -371)
    g.strokeStyle = '#9d7445'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(0, -69)
    g.quadraticCurveTo(48, -198, 0, -310)
    g.quadraticCurveTo(-48, -198, 0, -69)
    g.stroke()
    g.rotate(Math.PI / 6)
  }
  g.fillStyle = '#e85236'
  g.rotate(0.78)
  g.fillRect(-7, -390, 14, 506)
  g.fillStyle = '#ffc477'
  g.beginPath()
  g.arc(0, 0, 24, 0, Math.PI * 2)
  g.fill()
  return c
}
export function typeTexture() {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 190
  const g = c.getContext('2d')!
  g.shadowColor = '#04101d'
  g.shadowBlur = 15
  g.font = 'italic bold 168px Georgia,serif'
  g.fillStyle = '#fff6e1'
  g.fillText('Almost', 38, 148, 540)
  g.fillStyle = '#ff4b3f'
  g.beginPath()
  g.arc(57 + Math.min(540, g.measureText('Almost').width), 135, 14, 0, 2 * Math.PI)
  g.fill()
  return c
}
