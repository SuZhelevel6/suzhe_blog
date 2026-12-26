import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

export interface Place {
  percent: number
  heading?: string
  offset?: number
}

const key = 'suzhe.reading.v1'

// The order in the array doubles as recency for the "continue" link on a book.
export function savedPlaces(): [string, Place][] {
  try {
    const items = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(items)
      ? items.filter(
          (entry) =>
            Array.isArray(entry) &&
            typeof entry[0] === 'string' &&
            Number.isFinite(entry[1]?.percent) &&
            entry[1].percent > 0 &&
            entry[1].percent <= 100,
        )
      : []
  } catch {
    return []
  }
}

export function useReadingPosition(article: Ref<HTMLElement | undefined>, route: string) {
  const last = ref<Place>()
  let timer = 0
  let pending: Place | undefined
  let frame = 0
  let headings: HTMLElement[] = []

  function write(place?: Place) {
    try {
      const items = savedPlaces().filter(([path]) => path !== route)
      if (place) items.unshift([route, place])
      localStorage.setItem(key, JSON.stringify(items.slice(0, 80)))
    } catch {
      /* Storage may be disabled. */
    }
  }
  function flush() {
    window.clearTimeout(timer)
    if (pending) write(pending)
    pending = undefined
  }
  function measure() {
    frame = 0
    const root = article.value
    if (!root?.isConnected) return
    const end = root.getBoundingClientRect().bottom + scrollY - innerHeight
    if (end < innerHeight || scrollY < 160) return
    const percent = Math.max(1, Math.min(100, Math.round((100 * scrollY) / end)))
    if (percent < 4) return
    last.value = undefined
    // A heading and a relative offset survive font changes better than pixels.
    let low = 0,
      high = headings.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (headings[mid].getBoundingClientRect().top <= 112) low = mid + 1
      else high = mid
    }
    const current = headings[low - 1]
    pending = { percent }
    if (current) {
      const top = current.getBoundingClientRect().top
      const bottom = (headings[low] || root).getBoundingClientRect()
      const height = (headings[low] ? bottom.top : bottom.bottom) - top
      pending.heading = current.id
      pending.offset = height > 0 ? (112 - top) / height : 0
    }
    window.clearTimeout(timer)
    timer = window.setTimeout(flush, 320)
  }
  function scroll() {
    if (!frame) frame = requestAnimationFrame(measure)
  }
  function resume() {
    const root = article.value
    const place = last.value
    if (!root || !place) return
    const i = headings.findIndex((h) => h.id === place.heading)
    const end = root.getBoundingClientRect().bottom + scrollY
    let y = ((end - innerHeight) * place.percent) / 100
    if (i >= 0 && typeof place.offset === 'number' && place.offset >= 0 && place.offset <= 1) {
      const start = headings[i].getBoundingClientRect().top + scrollY
      const next = headings[i + 1]
      const stop = next ? next.getBoundingClientRect().top + scrollY : end
      y = start - 112 + (stop - start) * place.offset
      headings[i].focus({ preventScroll: true })
    }
    window.scrollTo({ top: y, behavior: 'instant' })
    last.value = undefined
  }
  function dismiss() {
    last.value = undefined
    write()
  }
  onMounted(() => {
    const place = savedPlaces().find(([path]) => path === route)?.[1]
    if (place && place.percent < 100 && !location.hash && !history.state?.scrollPosition) {
      // On reload Chrome may restore scrollY before hydration. Inserting the resume
      // bar then shifts the scroll anchor and immediately clears the saved place.
      // Only normalise this initial reload, never a history traversal or a deep link.
      const nav = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined
      if (nav?.type === 'reload' && new URL(nav.name).pathname === location.pathname && scrollY)
        window.scrollTo({ top: 0, behavior: 'instant' })
      last.value = place
    }
    headings = Array.from(
      article.value?.querySelectorAll<HTMLElement>('.vp-doc :is(h2,h3,h4,h5,h6)[id]') || [],
    ).filter((h) => h.offsetHeight > 0)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('pagehide', flush)
  })
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    flush()
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('pagehide', flush)
  })
  return { last, resume, dismiss }
}
