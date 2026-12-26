import { createGeometry } from './geometry.js'
import { createRenderer } from './glass.js'

const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => x * x * (3 - 2 * x)

export function mountScene(button, isDark) {
  const host = button.closest('.suzhe-site')
  const hero = button.closest('.hero')
  const plate = button.querySelector('.signature-plate')
  const canvas = button.querySelector('canvas')
  const period = hero.querySelector('.period')
  const label = button.querySelector('.tap-label')
  const logo = host.querySelector('.bar .brand img')
  const sparks = [...button.querySelectorAll('.spark')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const mesh = createGeometry()
  const abort = new AbortController()
  const on = (target, type, callback) =>
    target.addEventListener(type, callback, { signal: abort.signal, passive: true })
  let renderer,
    id = 0,
    last = 0,
    shown = true,
    dirty = true,
    progress = -1
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    dark = Number(isDark)
  let started = -Infinity,
    source = 0,
    reach = 0
  let originX, originY, targetX, span
  const duration = 940
  function request() {
    if (!id && !document.hidden && !abort.signal.aborted) id = requestAnimationFrame(frame)
  }
  function setup() {
    try {
      renderer = createRenderer(canvas, mesh)
    } catch (error) {
      console.warn('使用静态玻璃签名', error)
    }
    dirty = true
    request()
  }
  function resize() {
    const box = button.getBoundingClientRect()
    originX = box.left + box.width / 2
    originY = box.top + window.scrollY + box.height / 2
    const brand = logo.getBoundingClientRect()
    targetX = brand.left + brand.width / 2
    span = Math.max(1, originY - 32)
    const dpr = Math.min(3, Math.max(1.5, window.devicePixelRatio || 1), 2340 / box.width)
    const width = Math.max(1, Math.round(box.width * dpr))
    if (canvas.width !== width || canvas.height !== Math.round((width * 660) / 1560)) {
      canvas.width = width
      canvas.height = Math.round((width * 660) / 1560)
    }
    dirty = true
    progress = -1
    request()
  }
  function position() {
    const top = Math.max(0, window.scrollY)
    const p = reduced.matches ? 0 : clamp(top / span)
    if (p === progress) return
    progress = p
    // First compress in place, then carry the last glint to the S in the masthead.
    const shift = ease(clamp((p - 0.38) / 0.62))
    const scale = 1 - 0.96 * ease(p)
    const dx = (targetX - originX) * shift
    const dy = (32 - originY + top) * shift
    plate.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + scale + ')'
    plate.style.opacity = String(1 - ease(clamp((p - 0.75) / 0.25)))
    label.style.opacity = String(1 - ease(clamp(p * 4)))
    logo.style.filter = p > 0.77 && p < 1 ? 'drop-shadow(0 0 6px var(--aqua))' : ''
  }
  function frame(now) {
    id = 0
    if (document.hidden) return
    position()
    if (!shown) return
    const k = reduced.matches ? 1 : 1 - Math.exp(-Math.min(64, now - last) / 95)
    last = now
    const active = Math.abs(tx - x) + Math.abs(ty - y) > 0.001
    x = active ? x + (tx - x) * k : tx
    y = active ? y + (ty - y) * k : ty
    const t = clamp((now - started) / duration)
    const distance = t * (1.37 - 0.37 * t) * reach
    const energy = reduced.matches ? 0 : clamp((1 - t) * 6)
    if (active || dirty || energy) {
      renderer?.paint(x, y, dark, source, distance, energy)
      if (renderer) button.classList.add('rendered')
      for (let i = 0; i < sparks.length; i++) {
        const pos = source + (i ? distance : -distance)
        const point =
          energy && pos >= 0 && pos <= mesh.length && mesh.trail.find((a) => a.length >= pos)
        const el = sparks[i]
        el.style.opacity = point ? String(energy) : '0'
        if (point) {
          el.style.left = ((point.x + 100) / 1560) * 100 + '%'
          el.style.top = ((point.y + 91) / 660) * 100 + '%'
        }
      }
    }
    // One final frame clears the pulse and snaps the light back to rest.
    dirty = Boolean(active || energy)
    if (dirty) request()
  }
  function pointer(event) {
    if (event.pointerType === 'touch' || reduced.matches || progress > 0.1) return
    const box = button.getBoundingClientRect()
    tx = (event.clientX - box.left) / box.width - 0.5
    ty = (event.clientY - box.top) / box.height - 0.5
    request()
  }
  function reset() {
    tx = ty = 0
    request()
  }
  function release(event) {
    const rect = plate.getBoundingClientRect()
    const u = event.detail ? (event.clientX - rect.left) / rect.width : 0.5
    const v = event.detail ? (event.clientY - rect.top) / rect.height : 0.5
    let best = Infinity
    for (const pt of mesh.trail) {
      const d = (pt.x + 104 - u * 1560) ** 2 + (pt.y + 100 - v * 660) ** 2
      if (d < best) {
        source = pt.length
        best = d
      }
    }
    reach = Math.max(source, mesh.length - source) + 45
    started = performance.now()
    period.getAnimations().forEach((a) => a.cancel())
    period.animate(
      reduced.matches
        ? [{ color: 'var(--aqua)' }, { color: 'var(--blue)' }]
        : [
            { transform: 'scale(1)' },
            { transform: 'scale(1.18)', textShadow: '0 0 .26em #47c4ff' },
            { transform: 'scale(1)' },
          ],
      { duration: 320, delay: reduced.matches ? 0 : duration * 0.78 },
    )
    if (reduced.matches) {
      const fallback = button.querySelector('.pen-ink')
      fallback.getAnimations().forEach((a) => a.cancel())
      fallback.animate([{ filter: 'brightness(1.45)' }, { filter: 'none' }], { duration: 350 })
    }
    dirty = true
    request()
  }
  on(button, 'pointermove', pointer)
  on(button, 'pointerleave', reset)
  on(window, 'scroll', request)
  on(window, 'resize', resize)
  on(reduced, 'change', () => {
    started = -Infinity
    dirty = true
    reset()
  })
  on(document, 'visibilitychange', () => {
    cancelAnimationFrame(id)
    id = 0
    reset()
  })
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault()
      renderer = undefined
      button.classList.remove('rendered')
    },
    { signal: abort.signal },
  )
  on(canvas, 'webglcontextrestored', setup)
  const observer = new ResizeObserver(resize)
  observer.observe(button)
  observer.observe(hero)
  const visible = new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting
    dirty = true
    request()
  })
  visible.observe(hero)
  setup()
  resize()
  return {
    release,
    setDark(value) {
      dark = Number(value)
      dirty = true
      // Render before the browser captures the new theme for its transition.
      cancelAnimationFrame(id)
      frame(performance.now())
    },
    dispose() {
      abort.abort()
      cancelAnimationFrame(id)
      observer.disconnect()
      visible.disconnect()
      logo.style.filter = ''
      renderer?.dispose()
    },
  }
}
