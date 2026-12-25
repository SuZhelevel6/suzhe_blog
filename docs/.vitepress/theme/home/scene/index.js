import { createSignature } from './glass.js'
import { smooth } from './geometry.js'

const restAngle = -1.28
const emptyScene = { setDark() {}, dispose() {} }

/**
 * Mount only after Vue has created the homepage. All coordinates used by
 * the shader, including the landing point on the first card, are CSS pixels.
 * @param {HTMLElement} host
 * @param {boolean} isDark
 */
export function mountScene(host, isDark) {
  const doc = host?.ownerDocument
  const win = doc?.defaultView
  if (!win) return emptyScene
  const find = (selector) => host.querySelector(selector)
  const canvas = find('#glass')
  const hero = find('.hero')
  const word = find('.signature')
  const text = find('.statement')
  const line = find('.byline')
  const down = find('.down')
  const beam = find('.refraction')
  const heading = find('.primary h2')
  if (!canvas || !hero || !word || !text || !line || !down || !beam || !heading) return emptyScene

  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)')
  const unsubscribers = []
  function listen(target, type, callback, options) {
    target.addEventListener(type, callback, options)
    unsubscribers.push(() => target.removeEventListener(type, callback, options))
  }

  let disposed = false,
    id = 0,
    layoutDirty = true
  let width, height, span, heroTop, cardX, cardY, cardWidth, wordX, wordY, wordWidth
  let targetAngle = restAngle,
    angle = restAngle
  let night = Number(isDark),
    mix = night
  let last = win.performance.now(),
    painted = -Infinity,
    progress = -1,
    elapsed = 0

  function request() {
    if (!disposed && !id && !doc.hidden) id = win.requestAnimationFrame(frame)
  }
  function invalidate() {
    layoutDirty = true
    request()
  }
  const signature = createSignature(canvas, invalidate)

  function measure(scrollY) {
    width = canvas.parentElement.clientWidth || win.innerWidth || 1
    height = canvas.parentElement.clientHeight || win.innerHeight || 1
    span = Math.max(hero.offsetHeight - 105, 1)
    heroTop = hero.getBoundingClientRect().top + scrollY
    const card = heading.getBoundingClientRect()
    cardX = card.left
    cardY = card.top + scrollY + card.height * 0.53
    cardWidth = card.width
    const glyphs = word.getBoundingClientRect()
    wordX = glyphs.left + glyphs.width / 2
    wordY = glyphs.top + scrollY + glyphs.height / 2
    wordWidth = glyphs.width
    signature.resize(width, height, win.devicePixelRatio || 1)
    layoutDirty = false
  }

  function position(p, still, touch, x, y) {
    const opacity = String(1 - smooth(0.025, 0.308, p))
    text.style.opacity = line.style.opacity = down.style.opacity = opacity
    text.style.transform = still ? 'none' : 'translateY(' + p * span * 0.53 + 'px)'
    down.style.visibility = p > 0.308 ? 'hidden' : 'visible'
    const light = still ? 0 : smooth(0.51, 0.66, p) * (1 - smooth(0.79, 0.96, p))
    beam.style.opacity = String(light)
    beam.style.transform =
      'translate(-50%,-50%) translate3d(' + x + 'px,' + y + 'px,0) scaleX(' + (1.1 + touch * 0.2) + ')'
    heading.style.setProperty('--ray-x', 10 + touch * 80 + '%')
    heading.style.setProperty('--ray-opacity', String(light))
  }

  function frame(now) {
    id = 0
    if (disposed || doc.hidden) return
    const dt = Math.max(0, Math.min(70, now - last))
    last = now
    const top = Math.max(win.scrollY, 0)
    const resized = layoutDirty
    if (resized) measure(top)
    const p = Math.max(0, Math.min(1, (top - heroTop) / span))
    const moving = resized || progress !== p
    progress = p
    const still = reduced.matches || !signature.available
    const animate = !still && p < 0.73
    if (animate) elapsed += dt * 0.001

    // Follow the pointer's direction on a ring, preserving the key light's
    // distance. Interpolate across the -pi/pi seam along the shorter arc.
    const delta = Math.atan2(Math.sin(targetAngle - angle), Math.cos(targetAngle - angle))
    angle = still ? restAngle : angle + delta * (1 - Math.exp(-dt / 131))
    const changing = mix !== night
    if (changing) {
      mix += (night - mix) * (still ? 1 : 1 - Math.exp(-dt / 209))
      if (Math.abs(night - mix) < 0.001) mix = night
    }

    const touch = smooth(0.6, 0.92, p)
    const homeX = cardX + touch * cardWidth
    const homeY = cardY - top
    if (moving) position(p, still, touch, homeX, homeY)

    // Idle animation runs at about 30 fps. Scroll and pointer input use the
    // display cadence. Below the hero the backdrop only needs theme/size updates.
    const pointerActive = animate && Math.abs(delta) > 0.001
    if (moving || changing || pointerActive || (animate && now - painted >= 31)) {
      const radius = wordWidth * 0.79
      const lamp = [
        (wordX + Math.cos(angle) * radius) / width,
        (wordY + Math.sin(angle) * radius) / height,
      ]
      signature.paint({
        lamp,
        p,
        t: still ? 0 : elapsed,
        night: mix,
        scroll: top / height,
        still,
        centerX: wordX,
        centerY: wordY - top + (still ? 0 : span * 0.47 * p),
        width: wordWidth,
        homeX,
        homeY,
      })
      painted = now
    }
    if (animate || night !== mix) request()
  }

  function resetLight() {
    targetAngle = restAngle
    request()
  }

  function pointer(event) {
    if (reduced.matches || !signature.available || progress > 0.73 || event.pointerType === 'touch')
      return
    const x = event.clientX - wordX,
      y = event.clientY - wordY
    if (x * x + y * y > 36) targetAngle = Math.atan2(y, x)
    request()
  }

  function release(event) {
    if (reduced.matches || !signature.available || progress < 0 || progress > 0.12) return
    if (event.target.closest?.('a,button,input,select,textarea') || win.getSelection()?.toString())
      return
    signature.release(event.clientX / width, event.clientY / height, elapsed)
    request()
  }

  function stop() {
    if (id) win.cancelAnimationFrame(id)
    id = 0
  }
  function visibility() {
    if (doc.hidden) stop()
    else {
      last = win.performance.now()
      invalidate()
    }
  }
  function setDark(dark) {
    if (disposed) return
    night = Number(dark)
    request()
  }

  listen(win, 'scroll', request, { passive: true })
  listen(win, 'resize', invalidate, { passive: true })
  listen(doc, 'visibilitychange', visibility)
  listen(reduced, 'change', () => {
    targetAngle = restAngle
    invalidate()
  })
  listen(host, 'pointermove', pointer, { passive: true })
  listen(host, 'pointerleave', resetLight)
  listen(hero, 'click', release)
  if (win.ResizeObserver) {
    const observer = new win.ResizeObserver(invalidate)
    for (const element of [hero, word, heading]) observer.observe(element)
    unsubscribers.push(() => observer.disconnect())
  }
  doc.fonts?.ready.then(invalidate)
  request()

  function dispose() {
    if (disposed) return
    disposed = true
    stop()
    for (const unsubscribe of unsubscribers) unsubscribe()
    signature.dispose()
    for (const element of [text, line, down, beam]) element.style.removeProperty('opacity')
    text.style.removeProperty('transform')
    down.style.removeProperty('visibility')
    beam.style.removeProperty('transform')
    heading.style.removeProperty('--ray-x')
    heading.style.removeProperty('--ray-opacity')
  }

  return { setDark, dispose }
}
