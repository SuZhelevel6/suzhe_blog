import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import './code-tools.scss'

const svgNS = 'http://www.w3.org/2000/svg'

function setLabel(button: HTMLButtonElement, label: string) {
  button.title = label
  button.setAttribute('aria-label', label)
}

function setWrapped(button: HTMLButtonElement, wrapped: boolean) {
  setLabel(button, wrapped ? '恢复横向滚动' : '代码自动换行')
  button.setAttribute('aria-pressed', String(wrapped))
  button
    .querySelector('path')!
    .setAttribute(
      'd',
      wrapped
        ? 'M3 5h13M3 12h18m-3-3 3 3-3 3M3 19h10'
        : 'M3 5h18M3 11h14a3.5 3.5 0 0 1 0 7h-5m3-3-3 3 3 3M3 18h4',
    )
}

function addToggle(pre: HTMLElement, observer: ResizeObserver) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'code-wrap'
  button.setAttribute('data-pagefind-ignore', 'all')
  const icon = document.createElementNS(svgNS, 'svg')
  icon.setAttribute('viewBox', '0 0 24 24')
  icon.setAttribute('aria-hidden', 'true')
  icon.append(document.createElementNS(svgNS, 'path'))
  button.append(icon)
  setWrapped(button, false)

  const block = pre.parentElement!
  button.addEventListener('click', () => {
    const wrapped = block.classList.toggle('wrap-lines')
    setWrapped(button, wrapped)
    // Recheck on restore even if the column widened while the code was wrapped.
    if (wrapped) observer.unobserve(pre)
    else observer.observe(pre)
  })
  // VitePress copies from copy.nextElementSibling.nextElementSibling.
  // Keep its copy → language → pre chain and the original Shiki nodes intact.
  block.prepend(button)
  return button
}

export function useCodeTools(article: Ref<HTMLElement | undefined>) {
  let observer: ResizeObserver | undefined
  const toggles = new Map<HTMLElement, HTMLButtonElement>()

  onMounted(() => {
    const root = article.value
    if (!root) return
    const blocks = root.querySelectorAll<HTMLElement>('.vp-doc div[class*="language-"]')
    if (!blocks.length) return

    // One observer also covers column resizing, code tabs and orientation changes.
    // Batch reads first, then modify only absolutely positioned controls.
    observer = new ResizeObserver((entries, resizeObserver) => {
      const changes: [HTMLElement, boolean][] = []
      for (const { target } of entries) {
        const pre = target as HTMLElement
        if (!pre.clientWidth) continue
        const overflow = pre.scrollWidth > pre.clientWidth + 1
        if (overflow !== toggles.has(pre)) changes.push([pre, overflow])
      }
      for (const [pre, overflow] of changes) {
        if (overflow) toggles.set(pre, addToggle(pre, resizeObserver))
        else {
          toggles.get(pre)?.remove()
          toggles.delete(pre)
        }
      }
    })
    for (const block of blocks) {
      const copy = block.querySelector<HTMLButtonElement>(':scope > button.copy')
      if (!copy) continue
      setLabel(copy, '复制代码')
      const pre = block.querySelector<HTMLElement>(':scope > pre')
      if (pre) observer.observe(pre)
    }
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    for (const [pre, button] of toggles) {
      pre.parentElement?.classList.remove('wrap-lines')
      button.remove()
    }
    toggles.clear()
  })
}
