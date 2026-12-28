<script setup lang="ts">
import { computed } from 'vue'
import { chapters, dependencies, volumes, type Chapter } from './course'

const props = defineProps<{ chapter: Chapter }>()
const emit = defineEmits<{ select: [chapter: Chapter] }>()
const links = computed(() => dependencies(props.chapter))
const relation = (c: Chapter) => {
  if (c === props.chapter) return 'current'
  if (links.value.before.includes(c)) return 'before'
  if (links.value.after.includes(c)) return 'after'
  return ''
}

// The SVG and the HTML buttons share four columns and six horizontal tracks.
// Long edges travel in the gutters so they never run through another chapter.
const width = 600
const pitch = 90
const height = volumes.length * pitch
const nodes = volumes.flatMap((v, row) =>
  v.chapters.map((chapter, col) => ({
    chapter,
    x: (col + (5 - v.chapters.length) / 2) * (width / 4),
    y: row * pitch + pitch / 2,
  })),
)
type Node = (typeof nodes)[number]
function connect(a: Node, b: Node) {
  const dx = b.x - a.x
  if (a.y === b.y) {
    if (dx === 150) return `M${a.x + 63} ${a.y} H${b.x - 66}`
    return `M${a.x} ${a.y - 26} v-6 q0 -7 8 -7 h${dx - 16} q8 0 8 7 v4`
  }
  const top = a.y + 26
  const bottom = b.y - 29
  if (b.y - a.y === pitch) {
    return `M${a.x} ${top} C${a.x} ${top + 28} ${b.x} ${bottom - 28} ${b.x} ${bottom}`
  }
  const lane = Math.min(450, Math.max(150, Math.round((a.x + b.x) / 300) * 150))
  return `M${a.x} ${top} C${a.x} ${top + 25} ${lane} ${top + 4} ${lane} ${top + 31} V${bottom - 31} C${lane} ${bottom - 4} ${b.x} ${bottom - 25} ${b.x} ${bottom}`
}
const edges = nodes.flatMap((to) =>
  to.chapter.requires.map((id) => ({
    from: id,
    to: to.chapter.id,
    path: connect(nodes.find((item) => item.chapter.id === id)!, to),
  })),
)
const active = computed(() =>
  edges.filter((e) => e.from === props.chapter.id || e.to === props.chapter.id),
)
</script>

<template>
  <div class="network">
    <div class="graph-key">
      <span><i class="before" />先修章节</span>
      <span><i class="current" />当前章节</span>
      <span><i class="after" />后续章节</span>
    </div>
    <div class="graph-matrix">
      <div class="part-names">
        <div
          v-for="v in volumes"
          :key="v.number"
          :class="{ highlighted: v.number === chapter.part }"
        >
          <small>第 {{ v.number }} 编</small>{{ v.name }}
        </div>
      </div>
      <div
        class="tracks"
        :style="{ height: height + 'px' }"
        role="group"
        aria-label="全书章节先修关系"
      >
        <svg :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker
              v-for="kind in ['before', 'after']"
              :id="'tip-' + kind"
              :key="kind"
              markerUnits="userSpaceOnUse"
              markerWidth="9"
              markerHeight="10"
              refX="7"
              refY="5"
              orient="auto"
            >
              <path
                d="M1 1L7 5L1 9"
                fill="none"
                stroke-width="1.8"
                :stroke="'var(--' + kind + ')'"
              />
            </marker>
          </defs>
          <path
            v-for="edge in edges"
            :key="edge.from + '-' + edge.to"
            :d="edge.path"
            class="edge"
          />
          <path
            v-for="edge in active"
            :key="'active' + edge.from + '-' + edge.to"
            :d="edge.path"
            class="edge active"
            :stroke="edge.to === chapter.id ? 'var(--before)' : 'var(--after)'"
            :marker-end="edge.to === chapter.id ? 'url(#tip-before)' : 'url(#tip-after)'"
          />
        </svg>
        <button
          type="button"
          v-for="node in nodes"
          :key="node.chapter.id"
          :class="relation(node.chapter)"
          :aria-pressed="node.chapter.id === chapter.id"
          :style="{ left: (node.x / width) * 100 + '%', top: node.y + 'px' }"
          :aria-label="'第 ' + node.chapter.id + ' 章 ' + node.chapter.title"
          @click="emit('select', node.chapter)"
        >
          <small>{{ String(node.chapter.id).padStart(2, '0') }}</small>
          {{ node.chapter.label }}
        </button>
      </div>
    </div>
    <select
      class="chapter-select"
      :value="chapter.id"
      aria-label="选择章节"
      @change="emit('select', chapters[($event.target as HTMLSelectElement).selectedIndex])"
    >
      <optgroup v-for="part in volumes" :key="part.number" :label="part.name">
        <option v-for="item in part.chapters" :key="item.id" :value="item.id">
          第 {{ item.id }} 章　{{ item.label }}
        </option>
      </optgroup>
    </select>
    <div class="neighbors">
      <div v-for="kind in ['before', 'after'] as const" :key="kind" :class="kind">
        <span>{{ kind === 'before' ? '先修' : '后续' }}</span>
        <template v-if="links[kind].length">
          <button
            v-for="item in links[kind]"
            :key="item.id"
            type="button"
            @click="emit('select', item)"
          >
            {{ item.id }} {{ item.label }}
          </button>
        </template>
        <small v-else>{{ kind === 'before' ? '无需前置知识' : '全书综合实践' }}</small>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.network {
  --before: var(--blue);
  --after: #087462;
  --current: var(--pill);
  html.dark & {
    --after: #6cdcc4;
  }
  .before {
    --signal: var(--before);
  }
  .after {
    --signal: var(--after);
  }
  .current {
    --signal: var(--current);
  }
  .graph-key {
    display: flex;
    gap: 20px;
    color: var(--dim);
    font-size: 13px;
    span {
      display: flex;
      align-items: center;
      gap: 7px;
    }
    i {
      display: block;
      width: 10px;
      height: 10px;
      border-radius: 3px;
      border: 1.5px solid var(--signal);
    }
    .current {
      background: var(--pill);
    }
    .after {
      border-radius: 50%;
    }
  }
  .graph-matrix {
    display: grid;
    grid-template-columns: 118px minmax(0, 1fr);
    margin: 12px 0 6px;
  }
  .part-names {
    display: grid;
    grid-template-rows: repeat(6, 1fr);
    div {
      font-family: var(--body-font);
      display: grid;
      align-content: center;
      gap: 4px;
      font-size: 14px;
      font-weight: 550;
    }
    small {
      color: var(--dim);
      font-size: 12px;
      font-weight: 400;
    }
    .highlighted,
    .highlighted small {
      color: var(--blue);
    }
  }
  .tracks {
    position: relative;
    background: radial-gradient(var(--rule) 0.8px, transparent 1px) center / 12px 12px;
    svg {
      width: 100%;
      height: 100%;
      position: absolute;
      inset: 0;
    }
    .edge {
      fill: none;
      stroke-width: 1.2;
      vector-effect: non-scaling-stroke;
      &:not(.active) {
        stroke: color-mix(in srgb, var(--dim) 23%, transparent);
      }
      &.active {
        stroke-width: 1.8;
      }
    }
    button {
      position: absolute;
      transform: translate(-50%, -50%);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      width: 21%;
      height: 52px;
      border-radius: 9px;
      font-family: var(--body-font);
      font-size: 14px;
      font-weight: 550;
      line-height: 1.35;
      background: var(--panel);
      border: 1px solid color-mix(in srgb, var(--dim) 27%, transparent);
      transition:
        background 0.18s,
        border-color 0.18s;
      small {
        font-size: 11px;
        color: var(--dim);
        font-variant-numeric: tabular-nums;
      }
      &:hover {
        border-color: var(--blue);
        box-shadow: 0 3px 10px var(--shadow);
      }
      &.before,
      &.after {
        border-color: var(--signal);
        color: var(--signal);
        background: color-mix(in srgb, var(--signal) 6%, var(--panel));
        small {
          color: inherit;
        }
      }
      &.after {
        border-radius: 30px;
      }
      &[aria-pressed='true'] {
        background: var(--pill);
        color: var(--reverse);
        small {
          color: inherit;
        }
      }
    }
  }
  .chapter-select {
    display: none;
  }
  .neighbors {
    border-top: 1px solid var(--rule);
    padding-top: 10px;
    font-size: 13px;
    div {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0 14px;
      min-height: 34px;
    }
    span {
      font-weight: 600;
      color: var(--signal);
    }
    button {
      min-height: 34px;
    }
    button:hover {
      color: var(--signal);
      text-decoration: underline;
      text-underline-offset: 4px;
    }
    small {
      font-size: inherit;
      color: var(--dim);
    }
  }
}
@media (max-width: 1220px) {
  .network .tracks button {
    flex-direction: column;
    gap: 1px;
    font-size: 13px;
  }
}
@media (max-width: 1000px) and (min-width: 741px) {
  .network .tracks button {
    font-size: 14px;
  }
}
@media (max-width: 740px) {
  .network {
    .graph-key,
    .graph-matrix {
      display: none;
    }
    .neighbors {
      border: none;
      padding-top: 4px;
      button {
        min-height: 44px;
      }
    }
    .chapter-select {
      display: block;
      appearance: auto;
      font-family: var(--body-font);
      width: 100%;
      height: 46px;
      background: var(--panel);
      padding: 0 8px;
      color: var(--ink);
      border: 1px solid var(--rim);
      border-radius: 8px;
      font-size: 15px;
    }
  }
}
</style>
