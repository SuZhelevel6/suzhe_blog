<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { getScrollOffset } from 'vitepress'

interface Heading {
  id: string
  title: string
  level: number
  parents: number[]
  node: HTMLElement
  top: number
}

const props = defineProps<{ article?: HTMLElement }>()
const collapsed = defineModel<boolean>('collapsed', { required: true })
const headings = shallowRef<Heading[]>([])
const active = ref(-1)
const percent = ref(0)
const panel = ref<HTMLElement>()
const list = ref<HTMLElement>()
const mobile = ref(false)
const overrides = ref(new Map<number, boolean>())
const allOpen = ref(false)
const expanded = computed(() => {
  const current = headings.value[active.value]
  const items = new Set(current?.parents)
  items.add(active.value)
  return headings.value.map((_, i) => overrides.value.get(i) ?? (allOpen.value || items.has(i)))
})
const branches = computed(() =>
  headings.value.map((item, i) => (headings.value[i + 1]?.level ?? 0) > item.level),
)
function toggleAll() {
  overrides.value.clear()
  allOpen.value = !allOpen.value
  nextTick(reveal)
}
let media: MediaQueryList | undefined
let observer: ResizeObserver | undefined
let frame = 0
let stop = 0
let anchor = 0

function reveal() {
  const container = list.value
  const current = container?.querySelector<HTMLElement>('[aria-current="location"]')?.parentElement
  if (!container || !current) return
  const top = current.offsetTop
  const bottom = top + current.offsetHeight
  if (top < container.scrollTop || bottom > container.scrollTop + container.clientHeight) {
    container.scrollTop = top - (container.clientHeight - current.offsetHeight) / 2
  }
}

function update() {
  frame = 0
  const y = window.scrollY
  percent.value = stop <= 0 ? 0 : Math.round(Math.min(1, Math.max(0, y / stop)) * 100)
  let low = 0
  let high = headings.value.length
  // Very long notes have 400+ headings. Layout is only read on resize, never per item on scroll.
  while (low < high) {
    const mid = (low + high) >> 1
    if (headings.value[mid].top <= y + anchor) low = mid + 1
    else high = mid
  }
  const next = y >= stop && stop > 0 ? headings.value.length - 1 : Math.max(0, low - 1)
  if (active.value !== next) {
    active.value = next
    for (const parent of headings.value[next]?.parents || []) {
      if (overrides.value.get(parent) === false) overrides.value.delete(parent)
    }
    if (!mobile.value && !collapsed.value) nextTick(reveal)
  }
}

function measure() {
  if (!props.article) return
  const y = window.scrollY
  anchor = Math.max(100, getScrollOffset()) + 6
  stop = props.article.getBoundingClientRect().bottom + y - window.innerHeight
  for (const item of headings.value) {
    item.top = item.node.getBoundingClientRect().top + y
  }
  schedule()
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(update)
}

function closeSheet() {
  if (panel.value instanceof HTMLDialogElement) panel.value.close()
}

function breakpoint() {
  closeSheet()
  mobile.value = Boolean(media?.matches)
  nextTick(reveal)
}

function toggle() {
  if (panel.value instanceof HTMLDialogElement) {
    if (panel.value.open) return panel.value.close()
    panel.value.showModal()
  } else {
    collapsed.value = !collapsed.value
  }
  nextTick(reveal)
}

// Keep native modified clicks. A section jump should leave a useful Back target
// and move keyboard focus to the same heading as the visual reading position.
function jump(event: MouseEvent, entry: Heading) {
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  closeSheet()
  const hash = '#' + encodeURIComponent(entry.id)
  if (location.hash !== hash) {
    history.replaceState({ ...history.state, scrollPosition: window.scrollY }, '')
    history.pushState({}, '', hash)
  }
  entry.node.focus({ preventScroll: true })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const close = Math.abs(entry.top - window.scrollY) < window.innerHeight * 2
  entry.node.scrollIntoView({ behavior: !reduced && close ? 'smooth' : 'instant' })
}

onMounted(async () => {
  await nextTick()
  const article = props.article
  if (!article?.isConnected) return
  const nodes = article.querySelectorAll<HTMLElement>(
    '.book-heading, .vp-doc :is(h1,h2,h3,h4,h5,h6)[id]',
  )
  const items: Heading[] = []
  const levels: number[] = []
  const parents: number[] = []
  for (const node of nodes) {
    if (node.matches('.ignore-header') || !node.offsetHeight) continue
    const clone = node.cloneNode(true) as HTMLElement
    clone
      .querySelectorAll('.header-anchor, .VPBadge, .footnote-ref, .book-heading small')
      .forEach((item) => item.remove())
    const title = clone.textContent?.trim()
    if (!title) continue
    const rank = Number(node.tagName[1])
    while (levels.length && levels[levels.length - 1] >= rank) levels.pop()
    parents.length = levels.length
    items.push({ node, id: node.id, title, level: levels.length, top: 0, parents: [...parents] })
    parents.push(items.length - 1)
    levels.push(rank)
  }
  headings.value = items
  allOpen.value = items.length <= 10
  media = matchMedia('(max-width: 980px)')
  media.addEventListener('change', breakpoint)
  breakpoint()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', measure)
  observer = new ResizeObserver(measure)
  observer.observe(article)
  measure()
})

onBeforeUnmount(() => {
  closeSheet()
  media?.removeEventListener('change', breakpoint)
  observer?.disconnect()
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', measure)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div
    class="reading-progress"
    aria-hidden="true"
    :style="{ transform: 'scaleX(' + percent / 100 + ')' }"
  />
  <template v-if="headings.length">
    <Teleport v-if="mobile" to="#reader-tools">
      <button
        class="reader-show"
        title="打开文章目录"
        type="button"
        aria-haspopup="dialog"
        aria-label="打开文章目录"
        @click="toggle"
      >
        <svg viewBox="0 0 24 24" class="icon" aria-hidden="true">
          <path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11" />
        </svg>
      </button>
    </Teleport>
    <component
      :is="mobile ? 'dialog' : 'aside'"
      ref="panel"
      class="reader-outline"
      aria-label="本页目录"
      data-pagefind-ignore="all"
      @click.self="closeSheet"
    >
      <div class="outline-title">
        <strong v-if="mobile || !collapsed">本页目录</strong>
        <button
          type="button"
          class="all-branches"
          v-if="(mobile || !collapsed) && branches.some(Boolean)"
          @click="toggleAll"
          aria-controls="reader-headings"
        >
          {{ allOpen ? '跟随阅读' : '全部展开' }}
        </button>
        <span v-if="mobile || !collapsed">{{ percent }}%</span>
        <button
          type="button"
          :aria-expanded="mobile || !collapsed"
          :aria-label="mobile ? '关闭目录' : collapsed ? '展开目录' : '收起目录'"
          :title="mobile ? '关闭目录' : collapsed ? '展开目录' : '收起目录'"
          aria-controls="reader-headings"
          @click="toggle"
        >
          <svg v-if="mobile" viewBox="0 0 24 24" class="icon" aria-hidden="true">
            <path d="m6 6 12 12M6 18 18 6" />
          </svg>
          <svg v-else viewBox="0 0 24 24" class="icon" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path d="M14 4v16" />
            <path :d="collapsed ? 'm10 9-3 3 3 3' : 'm7 9 3 3-3 3'" />
          </svg>
        </button>
      </div>
      <nav
        v-show="mobile || !collapsed"
        id="reader-headings"
        ref="list"
        class="outline-list"
        aria-label="章节"
      >
        <div
          class="outline-row"
          v-for="(entry, index) in headings"
          :key="entry.id"
          v-show="entry.parents.every((p) => expanded[p])"
          v-memo="[
            entry,
            index === active,
            expanded[index],
            entry.parents.every((p) => expanded[p]),
          ]"
        >
          <a
            :href="'#' + encodeURIComponent(entry.id)"
            class="vp-raw"
            :style="{ '--indent': entry.level }"
            :class="{ 'outline-section': entry.level === 0 }"
            :aria-current="index === active ? 'location' : undefined"
            @click="jump($event, entry)"
            >{{ entry.title }}</a
          >
          <button
            v-if="branches[index]"
            type="button"
            :aria-expanded="expanded[index]"
            :aria-label="(expanded[index] ? '折叠' : '展开') + entry.title"
            @click="overrides.set(index, !expanded[index])"
          >
            <svg class="icon" aria-hidden="true" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" /></svg>
          </button>
        </div>
      </nav>
    </component>
  </template>
</template>
