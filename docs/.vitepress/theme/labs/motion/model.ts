/** Pure functions shared by the live models and the regression tests. All times are seconds. */
export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (v: number) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
export function frameAt(seconds: number, fps: number, count: number) {
  return clamp(Math.round(seconds * fps), 0, count - 1)
}
export function timeLabel(frame: number, fps: number) {
  return (frame / fps).toFixed(3) + ' s'
}
export interface Handle {
  x: number
  y: number
}
export type Handles = [Handle, Handle]
export const defaultHandles = (): Handles => [
  { x: 0.25, y: 0.1 },
  { x: 0.25, y: 1 },
]
export function cubic(t: number, a: number, b: number) {
  return 3 * t * (1 - t) ** 2 * a + 3 * t * t * (1 - t) * b + t ** 3
}
// The user's clock is the x coordinate of the curve, not its parameter.
export function bezier(x: number, [a, b]: Handles) {
  if (x <= 0 || x >= 1) return clamp(x)
  let min = 0,
    max = 1
  for (let i = 0; i < 22; i++) {
    const t = (min + max) / 2
    if (cubic(t, a.x, b.x) < x) min = t
    else max = t
  }
  return cubic((min + max) / 2, a.y, b.y)
}
export const easeLabels = ['线性', '缓入', '缓出', '缓入缓出', '弹簧', '自定义']
export function eased(index: number, time: number, handles: Handles, damping: number) {
  const t = clamp(time)
  switch (index) {
    case 1:
      return t * t
    case 2:
      return 1 - (1 - t) ** 2
    case 3:
      return smooth(t)
    // Underdamped unit step, with zero initial velocity. It can overshoot.
    case 4:
      return 1 - Math.exp(-damping * t) * (Math.cos(14 * t) + (damping / 14) * Math.sin(14 * t))
    case 5:
      return bezier(t, handles)
    default:
      return t
  }
}

export function evaluateLanding(t: number, hit: number, peak: number) {
  const approach = clamp(t / hit)
  const pinned = t >= hit
  const rebound = clamp((t - hit) / (peak - hit))
  const retract = clamp((t - peak) / (2 - peak))
  const x = pinned ? 660 + 98 * smooth(rebound) - 36 * smooth(retract) : mix(310, 660, approach)
  return {
    x,
    toe: mix(-22, 416, smooth((approach - 0.62) / 0.38) ** 2),
    tip: pinned ? 146 : mix(-204, 146, approach),
    sway: 38 * Math.sin(14 * t) * smooth((hit - t) / 0.18),
    pinned,
    squash: pinned ? 0.11 * Math.sin(Math.PI * rebound) : 0,
    phase: !pinned ? '奔跑' : t < peak ? '尾尖固定，身体前冲' : '回弹并停住',
  }
}

// The atlas has a 16-pose run and eight braking poses. Keep the feet moving
// for one more cycle after contact, including when the reader moves the key.
export function stride(t: number, hit: number) {
  if (t < hit) return Math.round((t / hit) * 64) % 16
  const delta = t - hit
  if (delta <= 0.25) return Math.round(delta * 64) % 16
  const rest = Math.max(0.05, Math.min(0.3, 2 - hit - 0.25 - 0.04))
  return Math.min(23, 16 + Math.floor(((delta - 0.25) / rest) * 8))
}

export type Move = 'slide' | 'lift' | 'pop' | 'fade'
export type Order = 'together' | 'mouse' | 'title'
export interface CardSpec {
  title: string
  subtitle: string
  size: number
  ink: string
  bg: string
  move: Move
  order: Order
  duration: number
  delay: number
}
export const defaults = (): CardSpec => ({
  title: 'Almost.',
  subtitle: '差一点点',
  size: 110,
  ink: '#fff1d3',
  bg: '#0a1c32',
  move: 'slide',
  order: 'mouse',
  duration: 3,
  delay: 0.22,
})
export function entrance(config: CardSpec, time: number, who: 'title' | 'mouse') {
  const offset = config.order === 'together' || config.order === who ? 0 : config.delay
  const t = clamp((time / config.duration - offset) / 0.42)
  const e = smooth(t)
  return {
    x: config.move === 'slide' ? (who === 'mouse' ? 1 : -1) * (1 - e) * 350 : 0,
    y: config.move === 'lift' ? 180 * (1 - e) : 0,
    scale: config.move === 'pop' ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1,
    alpha: config.move === 'fade' ? e : smooth(t * 2.5),
  }
}

// Imported recipes are data, never code. Only accept values the controls can reproduce.
export function readCard(raw: string): CardSpec | null {
  try {
    const d = JSON.parse(raw)
    if (!d || typeof d !== 'object' || d.width !== 960 || d.height !== 540 || d.fps !== 30)
      return null
    if (![d.title, d.subtitle].every((x) => typeof x === 'string' && x.length <= 24)) return null
    if (![d.bg, d.ink].every((x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x))) return null
    if (
      !['slide', 'pop', 'lift', 'fade'].includes(d.move) ||
      !['together', 'mouse', 'title'].includes(d.order)
    )
      return null
    if (!Number.isInteger(d.size) || d.size < 42 || d.size > 168) return null
    if (
      !Number.isFinite(d.duration) ||
      d.duration < 1 ||
      d.duration > 6 ||
      !Number.isInteger(d.duration * 2)
    )
      return null
    if (
      !Number.isFinite(d.delay) ||
      d.delay < 0 ||
      d.delay > 0.45 ||
      Math.round(d.delay * 100) / 100 !== d.delay
    )
      return null
    const { title, subtitle, size, ink, bg, move, order, duration, delay } = d
    return { title, subtitle, size, ink, bg, move, order, duration, delay }
  } catch {
    return null
  }
}
