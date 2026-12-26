import { createDiagram } from './model.js'

// Each shot is authored against time, so a paused frame, a seek and the
// independent offline render show the same transition at the same instant.
const shots = [
  [
    0,
    '一个很小的麻烦',
    '换个 AI，\n接着上次的工作。',
    'Aether 是我写的本地交接工具。它保管任务进度，让不同的 AI 助手接着做同一件事。',
    -1,
    0,
    '三层分工',
    '入口、流程检查、本地记录',
  ],
  [
    6,
    '起因',
    '两种安装方式，\n真的都能用吗？',
    'A 章从源码安装，B 章直接解压。按顺序都能启动，可 B 章可能用了 A 留下的配置。',
    0,
    1,
    '第一个窗口 · 编辑器',
    '顺着跑通了，B 还要单独试',
  ],
  [
    13,
    '登记任务',
    '先给这件事\n一个固定的编号。',
    '编辑器里的助手登记「核对安装指南」。以后换了窗口，按编号就能找回同一个任务。',
    0,
    1,
    '任务 01 · 安装指南',
    '完成条件　两章能独立运行',
  ],
  [
    19,
    '通过条件',
    '说「查完了」，\n清单却是空的。',
    'Aether 按流程检查清单。空清单停在原地，补上待审文件，才能继续评审。',
    1,
    8,
    '第一次 · 检查失败',
    '没有列出待审文件',
    '补交后 · 清单通过',
    '清单里有了 guide.md',
  ],
  [
    26,
    '保留进度',
    '关掉窗口，\n进度留在本机。',
    '助手把进展写进任务库。它记下了已经验证的部分，也留下了还缺的证据。',
    2,
    2,
    '这次的进度 · 任务库',
    '跳过 A 章，在空目录里试 B',
  ],
  [
    33,
    '换工具接手',
    '新窗口知道，\n先单独试 B 章。',
    '终端助手取回任务简报。目标、上次的发现和下一步都在，不用再从头讲一遍。',
    0,
    3,
    '新窗口 · 终端助手',
    '任务 01　继续核对安装指南',
  ],
  [
    40,
    '交付与验收',
    '收齐了两章，\n还要看依据。',
    '程序负责查有没有漏项。B 章能否独立启动，我还得看过运行记录，再决定是否接受报告。',
    1,
    7,
    '只交了 A 章 · 留在原步',
    '还缺 B 章的记录',
    '两章都齐了 · 等我确认',
    '查看独立运行的证据',
  ],
  [
    47,
    '保存经验',
    '接受了报告，\n要不要写进笔记？',
    '这是另一个决定。我看过差异，才把可复用的做法写进自己的 Markdown 文件。',
    2,
    5,
    '这次的结论 · 留在任务里',
    '这份指南已评审',
    '下次的做法 · 经我确认再保存',
    '验证独立安装，要隔离配置',
  ],
  [
    54,
    '再换一个窗口',
    '进度跟任务走，\n经验由你定。',
    '下次接手的人知道从哪一步开始。再写一份教程时，我也知道先检查什么了。',
    -1,
    0,
    'Aether　·　苏柘',
    '本地任务交接与项目记忆',
  ],
]
const ink = '#f2f8ff',
  dim = '#c1d3ea',
  hues = ['#79f0d1', '#8ec3ff', '#c6b4ff']
const clamp = (v, x = 0, y = 1) => Math.min(y, Math.max(v, x))
const smooth = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
function text(p, str, x, y, size, color = ink, wt = 500, align = 'left', width = 4000) {
  p.font = wt + ' ' + size + 'px "PingFang SC","Noto Sans CJK SC","Microsoft YaHei",Arial,sans-serif'
  p.fillStyle = color
  p.textAlign = align
  p.textBaseline = 'middle'
  p.fillText(str, x, y, width)
}
function block(p, str, x, y, size, w, line, color) {
  p.font = '450 ' + size + 'px "PingFang SC","Noto Sans CJK SC","Microsoft YaHei",Arial,sans-serif'
  let row = ''
  for (const char of str) {
    if (p.measureText(row + char).width > w && !/[。！？、，」；]/.test(char)) {
      text(p, row, x, y, size, color, 450)
      y += line
      row = ''
    }
    row += char
  }
  text(p, row, x, y, size, color, 450)
}
function rect(p, x, y, w, h, r, c) {
  p.fillStyle = c
  p.beginPath()
  if (p.roundRect) p.roundRect(x, y, w, h, r)
  else p.rect(x, y, w, h)
  p.fill()
}
function symbol(p, x, y, scale, color) {
  p.save()
  p.translate(x, y)
  p.scale(scale, scale)
  p.lineWidth = 5
  p.strokeStyle = color
  p.lineJoin = 'round'
  p.lineCap = 'round'
  p.beginPath()
  p.moveTo(3, 41)
  p.lineTo(24, 5)
  p.lineTo(45, 41)
  p.lineTo(28, 41)
  p.lineTo(22, 30)
  p.lineTo(11, 30)
  p.stroke()
  p.restore()
}
const positions = [
  null,
  [0.285, 0.32, '编辑器'],
  [0.32, 0.335, '发起任务'],
  [0.675, 0.536, '检查清单'],
  [0.364, 0.877, '任务库'],
  [0.696, 0.36, '终端接手'],
  [0.6, 0.538, '检查与确认'],
  [0.64, 0.904, '正式笔记'],
  null,
]
function backdrop(w, h, vertical) {
  const bg = document.createElement('canvas')
  bg.width = w
  bg.height = h
  const p = bg.getContext('2d')
  p.fillStyle = '#071527'
  p.fillRect(0, 0, w, h)
  const glow = p.createRadialGradient(
    w * (vertical ? 0.5 : 0.728),
    h * (vertical ? 0.55 : 0.476),
    0,
    w * (vertical ? 0.5 : 0.728),
    h * (vertical ? 0.55 : 0.476),
    w * 0.54,
  )
  glow.addColorStop(0, '#21416f')
  glow.addColorStop(0.5, '#102946')
  glow.addColorStop(1, '#071527')
  p.fillStyle = glow
  p.fillRect(0, 0, w, h)
  const n = vertical ? 54 : 69
  for (let x = 0; x < w; x += n)
    for (let y = 0; y < h; y += n) {
      const opacity = vertical ? 0.07 : (0.14 * x) / w
      p.fillStyle = 'rgba(131,192,237,' + opacity + ')'
      p.fillRect(x, y, 2.6, 2.6)
    }
  const side = vertical ? 52 : 104
  symbol(p, side, vertical ? 39 : 57, vertical ? 1.07 : 1.21, hues[0])
  text(p, 'Aether', side + (vertical ? 67 : 80), vertical ? 65 : 86, vertical ? 41 : 47, ink, 650)
  text(p, '苏柘的项目手记', w - side, vertical ? 66 : 86, vertical ? 25 : 28, dim, 500, 'right')
  return bg
}
export function installMovie({ still, stopBackground, restoreBackground, signal, $ }) {
  const dialog = $('#film')
  const canvas = $('#movie-canvas'),
    ctx = canvas.getContext('2d', { alpha: false })
  const play = $('#movie-toggle'),
    range = $('#movie-time'),
    timeLabel = $('#time-text')
  const caption = $('#movie-caption')
  const bgStore = new Map()
  let model,
    now = 0,
    running = false,
    last = 0,
    frame = 0,
    index = -1,
    portrait = false,
    photo
  function ensure() {
    if (model) return
    const temp = document.createElement('div')
    temp.style.cssText =
      'position:fixed;top:0;left:-3000px;width:1280px;height:1095px;opacity:0;pointer-events:none'
    temp.innerHTML = '<canvas aria-hidden="true"></canvas>'
    document.body.appendChild(temp)
    model = createDiagram(temp, { manual: true })
    temp.remove()
    photo = still
  }
  function paint(t, vertical = false) {
    ensure()
    const n = shots.reduce((id, shot, i) => (t >= shot[0] ? i : id), 0)
    const [time, chapter, title, body, layer, bus, old, one, fresh, two] = shots[n]
    const w = vertical ? 900 : 1920,
      h = vertical ? 1472 : 1080
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    if (!bgStore.has(w)) bgStore.set(w, backdrop(w, h, vertical))
    const p = ctx
    p.drawImage(bgStore.get(w), 0, 0)
    const local = t - time,
      span = (shots[n + 1]?.[0] ?? 60) - time,
      progress = local / span
    const color = hues[layer] || hues[0]
    const side = vertical ? 52 : 104
    const enter = smooth(local / 0.51)
    const power = enter * (n === shots.length - 1 ? 1 : smooth((span - local) / 0.51))
    const pic =
      model.frame?.(t, {
        layer,
        bus,
        local,
        power,
        angle: 0.46 + 0.18 * Math.sin(t * 0.302) + 0.055 * Math.sin(t * 0.6),
        tilt: 0.36 + 0.033 * Math.sin(t * 0.52),
      }) || photo
    const scale =
      1.0 +
      0.021 * Math.sin(t * 0.47) +
      (layer === 1 ? 0.083 : layer < 0 ? 0 : 0.041) *
        smooth(local / 1.25) *
        smooth((span - local) / 1.25)
    const mw = (vertical ? 895 : 1014) * scale,
      mh = (mw * 1095) / 1280
    const ox = (vertical ? 450 : 1350) - mw / 2,
      oy = (vertical ? 847 : 538) - mh / 2 + 6 * Math.sin(t * 1.14)
    if (pic?.width || pic?.naturalWidth) p.drawImage(pic, ox, oy, mw, mh)
    let point = positions[n]
    if (n === 6 && progress > 0.5) point = [0.505, 0.31, '工作台 · 我来确认']
    if (n === 7 && progress < 0.46) point = [0.37, 0.88, '本次任务']
    if (point) {
      const [px, py, id] = point
      const x = ox + mw * px,
        y = oy + mh * py
      const bw = 44 + id.length * (vertical ? 24 : 26)
      p.save()
      p.globalAlpha = power
      rect(p, x - bw / 2, y - 22, bw, 49, 13, color)
      text(p, id, x, y + 3, vertical ? 24 : 25, '#0c1e30', 650, 'center', bw - 20)
      p.restore()
    }
    p.save()
    p.globalAlpha = n === 0 ? 1 : Math.max(0.02, enter)
    p.translate(0, 20 * (1 - enter))
    const lineY = vertical ? 153 : 221
    text(p, '0' + (n + 1) + '   /   09', side, lineY, vertical ? 26 : 27, color, 600)
    rect(p, side + 148, lineY, vertical ? 58 : 67, 2, 1, color)
    text(p, chapter, side + 239, lineY, vertical ? 27 : 29, color, 550)
    const lines = title.split('\n')
    lines.forEach((row, i) =>
      text(
        p,
        row,
        side,
        (vertical ? 235 : 337) + (vertical ? 78 : 101) * i,
        vertical ? 64 : 79,
        i === 1 ? color : ink,
        660,
        'left',
        vertical ? 806 : 737,
      ),
    )
    block(
      p,
      body,
      side,
      vertical ? 405 : 570,
      vertical ? 32 : 36,
      vertical ? 784 : 682,
      vertical ? 48 : 60,
      dim,
    )
    p.restore()
    const bx = side,
      by = vertical ? 1253 : 768,
      bw = vertical ? 796 : 654,
      bh = vertical ? 127 : 150
    const swap = Boolean(fresh && progress > 0.5),
      mark = swap ? fresh : old,
      msg = swap ? two : one
    const tone = fresh && !swap ? '#ffcb8a' : color
    rect(p, bx, by, bw, bh, 19, '#122c46')
    rect(p, bx, by + 9, 6, bh - 18, 3, tone)
    p.save()
    if (fresh) p.globalAlpha = 0.38 + 0.62 * smooth(Math.abs(progress - 0.5) * 17)
    text(p, mark, bx + 30, by + (vertical ? 35 : 43), vertical ? 27 : 26, tone, 550, 'left', bw - 59)
    text(p, msg, bx + 30, by + (vertical ? 88 : 98), vertical ? 32 : 33, ink, 580, 'left', bw - 58)
    p.restore()
    const margin = side,
      full = w - 2 * margin,
      track = vertical ? 1421 : 1005
    shots.forEach((f, i) => {
      const r = shots[i + 1]?.[0] || 60
      const x = margin + (full * f[0]) / 60,
        seg = (full * (r - f[0])) / 60 - 7
      rect(p, x, track, seg, 6, 3, '#41607d')
      const len = seg * clamp((t - f[0]) / (r - f[0]))
      if (len > 1) rect(p, x, track, len, 6, 3, i < n ? '#74c9be' : color)
    })
    if (index !== n) {
      index = n
      caption.textContent = chapter + '。' + title.replace('\n', '') + ' ' + body
    }
  }
  function set(t) {
    now = clamp(t, 0, 60)
    paint(now, portrait)
    range.value = String(now)
    const s = Math.floor(now)
    timeLabel.textContent =
      '0' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' / 01:00'
  }
  function stop() {
    running = false
    cancelAnimationFrame(frame)
    play.textContent = now >= 60 ? '重播' : '播放'
  }
  function loop(at) {
    if (!running) return
    if (at - last >= 1000 / 30 - 1) {
      const dt = Math.min((at - last) / 1000, 0.2)
      set(now + dt)
      last = at
    }
    if (now >= 60) stop()
    else frame = requestAnimationFrame(loop)
  }
  function start() {
    if (now >= 60) set(0)
    running = true
    play.textContent = '暂停'
    last = performance.now()
    frame = requestAnimationFrame(loop)
  }
  function fit() {
    portrait = innerWidth < 720 && innerHeight > innerWidth
    dialog.classList.toggle('vertical', portrait)
    set(now)
  }
  $('#movie-open').onclick = () => {
    dialog.showModal()

    stopBackground()
    now = 0
    fit()
    start()
  }
  function toggle() {
    running ? stop() : start()
  }
  play.onclick = toggle
  canvas.onclick = toggle
  range.oninput = () => {
    set(Number(range.value))
    stop()
  }
  $('#movie-close').onclick = () => dialog.close()
  $('#movie-exit').onclick = () => {
    dialog.close()
    location.hash = 'tour'
    $('#tour').scrollIntoView()
  }
  dialog.addEventListener('close', () => {
    stop()
    restoreBackground()
  })
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })
  dialog.addEventListener('keydown', (e) => {
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      toggle()
    }
    if (e.target !== range && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      set(now + (e.key === 'ArrowRight' ? 5 : -5))
    }
  })
  window.addEventListener(
    'resize',
    () => {
      if (dialog.open) fit()
    },
    { signal },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && running) stop()
    },
    { signal },
  )
  signal.addEventListener('abort', () => {
    stop()
    dialog.close()
    model?.dispose?.()
    bgStore.clear()
  })
}
