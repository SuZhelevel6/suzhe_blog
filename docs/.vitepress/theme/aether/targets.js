// Relative button rectangles recorded from the demonstration UI. The
// screenshot remains unchanged. The overlay follows its object-fit area.
const rects = {
  step1: [71.64, 79.54, 23.36, 10.89],
  step2: [71.64, 81.11, 23.36, 10.05],
  step3: [66.89, 89.41, 28.11, 5.63],
  step4: [73.79, 81.11, 21.21, 10.05],
  step5: [75.95, 89.41, 19.05, 5.63],
  step6: [75.95, 79.54, 19.05, 10.89],
  start: [4.74, 28.71, 9.39, 4],
  create: [72.5, 87.29, 24.22, 8.06],
  note: [75.13, 37.6, 8.95, 3.27],
  copy: [2.76, 23.63, 16.18, 4],
  template: [5.79, 40.4, 88.55, 4],
  graph: [39.57, 20.86, 10.36, 8.03],
  'task-form': [5.52, 74.13, 88.97, 7.2],
  review: [83.56, 29.89, 5.15, 3.27],
  'review-dialog': [75.95, 83.99, 19.05, 8.52],
  auto: [25.45, 30.57, 4.7, 3.27],
  preflight: [5, 85.98, 13.45, 7.46],
}
const observers = new WeakMap()
export function annotate(img, key, signal) {
  let update = observers.get(img)
  if (!update) {
    const host = img.parentElement
    const point = document.createElement('i')
    point.className = 'control-locator'
    point.setAttribute('aria-hidden', 'true')
    host.append(point)
    update = () => {
      const box = rects[img.dataset.mark]
      point.hidden = !box || !img.naturalWidth || !img.offsetWidth || !img.complete
      if (point.hidden) return
      const [x, y, w, h] = box
      const scale = Math.min(img.offsetWidth / img.naturalWidth, img.offsetHeight / img.naturalHeight)
      const iw = scale * img.naturalWidth,
        ih = scale * img.naturalHeight
      const pad = Math.min(5, Math.max(2, iw * 0.006))
      const left = img.offsetLeft + (img.offsetWidth - iw) / 2
      const top = img.offsetTop + (img.offsetHeight - ih) / 2
      point.style.left = left + (iw * x) / 100 - pad + 'px'
      point.style.top = top + (ih * y) / 100 - pad + 'px'
      point.style.width = (iw * w) / 100 + 2 * pad + 'px'
      point.style.height = (ih * h) / 100 + 2 * pad + 'px'
    }
    observers.set(img, update)
    const ro = new ResizeObserver(update)
    ro.observe(img)
    signal.addEventListener('abort', () => ro.disconnect(), { once: true })
    img.addEventListener('load', update)
  }
  img.dataset.mark = key
  requestAnimationFrame(update)
}
