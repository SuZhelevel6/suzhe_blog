import { createDiagram } from './model.js'
import { annotate } from './targets.js'
import { installTour } from './tour.js'
import { engine } from './engine.js'
import { installManual } from './manual.js'
import { closing } from './closing.js'
import { installMovie } from './movie.js'
import { controls } from './controls.js'
import handoff from '../../../ai/aether.assets/handoff.png'
const pictures = import.meta.glob('./images/*.png', { query: '?url', import: 'default', eager: true })
const imageMap = { anr: handoff }
for (const [path, url] of Object.entries(pictures)) imageMap[path.split('/').pop().split('.')[0]] = url

// The blog is a single-page application. Scope queries and teardown to this visit.
export function mountGuide(root) {
  const { $, $$, choices } = controls(root)
  const controller = new AbortController()
  const { signal } = controller
  const putImage = (img, key, mark = key) => {
    if (imageMap[key]) img.src = imageMap[key]
    if (img.matches('#demo-image,#recipe-img,.lb-surface img')) annotate(img, mark, signal)
  }

  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  let paused = media.matches
  const models = []
  const html = document.documentElement
  function setPause(v) {
    paused = v
    root.classList.toggle('paused', v)
    const word = v ? '播放动画' : '暂停动画'
    $('.motion span').textContent = word
    $('.motion').setAttribute('aria-label', word)
    models.forEach((m) => m.pause(paused))
  }
  $('.motion').onclick = () => setPause(!paused)
  media.addEventListener?.('change', (e) => setPause(e.matches), { signal })
  let level = -1,
    cover
  const hints = [
    '编辑器和终端里的助手做事，你在工作台确认结果。',
    '本机服务按步骤核对产出，需要人决定时会停下来。',
    'SQLite 记住这次的进展，Markdown 存你认可的经验。',
  ]
  function chooseLevel(i) {
    level = i === level ? -1 : i
    $$('.cover-model .tag').forEach((b, j) => b.setAttribute('aria-pressed', String(level === j)))
    cover.set(level, [7, 1, 6][level] ?? 0)
    $('#layer-hint').textContent =
      hints[level] ||
      ($('.cover-model').classList.contains('no-gl')
        ? '点选图上的标注，查看每一层在做什么。'
        : '点选任意一层看说明，左右拖动可以旋转。')
  }
  cover = createDiagram($('.cover-model'), { onPick: chooseLevel, paused })
  models.push(cover)
  $$('.cover-model .tag').forEach((b, i) => (b.onclick = () => chooseLevel(i)))
  $('.cover-fig .model-reset').onclick = () => {
    chooseLevel(-1)
    cover.reset()
  }
  chooseLevel(-1)
  setPause(paused)

  let toastTimer
  function toast(s) {
    $('.toast').textContent = s
    $('.toast').classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => $('.toast').classList.remove('show'), 2800)
  }
  const lb = $('#lightbox')
  function zoom(id, title, desc, mark = id) {
    if (!imageMap[id]) return
    lb.classList.remove('large')
    $('.lb-zoom').textContent = '看原图'
    $('#lb-title').textContent = title
    $('#lb-desc').textContent = desc
    const img = $('img', lb)
    img.alt = title
    putImage(img, id, mark)
    lb.showModal()

    $('.lb-surface').scrollTo(0, 0)
  }
  $('.lb-zoom').onclick = () => {
    $('.lb-zoom').textContent = lb.classList.toggle('large') ? '适应窗口' : '看原图'
  }
  $('.lb-dismiss').onclick = () => lb.close()
  $('.lb-surface img').onclick = () => $('.lb-zoom').click()
  lb.addEventListener('click', (e) => {
    if (e.target === lb) lb.close()
  })

  function addDiagram(node, onPick) {
    const model = createDiagram(node, { paused, onPick })
    models.push(model)
    return model
  }
  const endPlay = installTour({ putImage, zoom, addDiagram, $, $$, choices, signal })
  $('.motion').addEventListener('click', () => {
    if (paused) endPlay()
  })
  $$('[data-shot]').forEach((b) =>
    b.addEventListener('click', () => zoom(b.dataset.shot, b.dataset.title, b.dataset.caption || '')),
  )
  const toggleToc = (on) => {
    $('.toc').setAttribute('aria-expanded', String(on))
    $('.mast').classList.toggle('opened', on)
  }
  $('.toc').onclick = () => toggleToc(!$('.mast').classList.contains('opened'))
  document.addEventListener(
    'click',
    (e) => {
      if (!e.target.closest('.toc')) toggleToc(false)
    },
    { signal },
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') toggleToc(false)
    },
    { signal },
  )
  const chapter = $$('#chapters a').map((a) => [a, $(a.hash)])
  let pending = 0
  function measure() {
    pending = 0
    const h = html.scrollHeight - window.innerHeight
    const y = window.scrollY
    $('#reading').style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / Math.max(1, h))) + ')'
    const candidate = chapter.filter(
      ([a, t]) => t && t.getBoundingClientRect().top < Math.min(300, innerHeight * 0.32),
    )
    const on = y >= h - 6 ? chapter.at(-1) : candidate.at(-1)
    chapter.forEach((entry) => {
      if (entry === on) entry[0].setAttribute('aria-current', 'location')
      else entry[0].removeAttribute('aria-current')
    })
  }
  function queue() {
    if (!pending) {
      pending = requestAnimationFrame(measure)
    }
  }
  window.addEventListener('scroll', queue, { passive: true, signal })
  window.addEventListener('resize', queue, { signal })
  const observer = new ResizeObserver(queue)
  observer.observe(root)
  measure()
  engine({ $, $$, choices })
  installManual({ putImage, zoom, toast, $, $$, choices, signal })
  closing({ $, $$, choices })
  choices('#project-switch', (i) => {
    $('#requirement').textContent = [
      '每条建议都需指明文档章节和修改理由。',
      '每条意见附上接口版本与可复现的调用示例。',
    ][i]
  })
  installMovie({
    signal,
    $,
    still: $('.cover-model .poster'),
    stopBackground() {
      endPlay()
      models.forEach((m) => m.pause(true))
    },
    restoreBackground() {
      models.forEach((m) => m.pause(paused))
    },
  })

  return () => {
    controller.abort()
    observer.disconnect()
    clearTimeout(toastTimer)
    cancelAnimationFrame(pending)
    lb.close()
    models.forEach((model) => model.dispose?.())
  }
}
