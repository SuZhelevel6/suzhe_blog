// Each annotation follows a real point of the model. Keep only the selected
// hardware in view if two labels would collide on a small phone.
import { Vector3 } from 'three'
const roles = [
  [
    ['编辑器', -1.64, 2.36, 1.05],
    ['你的工作台', 0, 2.36, 0.76],
    ['终端助手', 1.64, 2.36, 1.06],
  ],
  [
    ['流程', -1.7, 0.16, 0.98],
    ['组装简报', 0, 0.14, 1.22],
    ['检查', 1.73, 0.18, 1],
  ],
  [
    ['任务库', -1.24, -2.12, 0.91],
    ['正式笔记', 1.39, -2.13, 0.94],
  ],
]
const focusRole = { 1: 0, 2: 0, 3: 2, 5: 1, 7: 2, 8: 1 }
export function pins(root) {
  if (!root.classList.contains('main-model')) return () => {}
  const items = roles.map((arr, i) =>
    arr.map(([name, x, y, z], j) => {
      const element = document.createElement('span')
      element.setAttribute('aria-hidden', 'true')
      element.className = 'model-pin level' + i
      element.textContent = name
      element.hidden = true
      root.append(element)
      return { element, v: new Vector3(x, y, z), w: name.length * 13 + 14 }
    }),
  )
  const p = new Vector3()
  return (assembly, camera, width, height, level, idx) => {
    for (let row = 0; row < 3; row++) {
      const pins = items[row]
      const active = focusRole[idx] ?? 0
      let cells = []
      for (const [k, item] of pins.entries()) {
        if (row !== level) {
          item.element.hidden = true
          continue
        }
        const a = item.element
        p.copy(item.v).applyMatrix4(assembly.matrixWorld).project(camera)
        const x = ((p.x + 1) * width) / 2,
          y = ((1 - p.y) * height) / 2
        const dx = x - item.w / 2
        if (dx < 1 || dx + item.w > width - 1 || y > height - 25) {
          a.hidden = true
          continue
        }
        a.classList.toggle('chosen', k === active)
        a.style.transform =
          'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,0)'
        cells.push({ k, a, x, y, w: item.w })
      }
      if (!cells.length) continue
      cells.sort((a, b) => Number(b.k === active) - Number(a.k === active))
      const used = []
      for (const box of cells) {
        const ok = !used.some(
          (other) =>
            Math.abs(box.x - other.x) < (other.w + box.w) / 2 + 3 && Math.abs(box.y - other.y) < 26,
        )
        box.a.hidden = !ok
        if (ok) used.push(box)
      }
    }
  }
}
