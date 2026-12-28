<script setup lang="ts">
import type { Chapter } from './course'

defineProps<{ nodes: Chapter['concepts'] }>()
</script>

<template>
  <div
    class="concept-flow"
    role="img"
    :aria-label="nodes.slice(0, 2).join('') + nodes[4] + '，' + nodes.slice(2).join('')"
  >
    <div class="flow-grid">
      <template v-for="i in [0, 2]" :key="i">
        <span class="source">{{ nodes[i] }}</span>
        <div class="branch">
          {{ nodes[i + 1] }}
          <svg viewBox="0 0 80 22" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 2C45 2 35 18 77 18M70 15L77 18L70 21" />
          </svg>
        </div>
      </template>
      <strong>{{ nodes[4] }}</strong>
      <div class="result">
        {{ nodes[5] }}
        <svg viewBox="0 0 70 12" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2 6H68M61 2L68 6L61 10" />
        </svg>
      </div>
      <span class="target">{{ nodes[6] }}</span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.concept-flow {
  container-type: inline-size;
}
.flow-grid {
  display: grid;
  grid-template-columns: 1fr minmax(52px, 0.77fr) 1fr minmax(44px, 0.66fr) 1fr;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  gap: 12px 4px;
  color: var(--ink);
  font: 500 13px/1.45 var(--sz-font);
  text-align: center;
  svg {
    width: 100%;
    height: 19px;
    stroke: var(--blue);
    fill: none;
    path {
      vector-effect: non-scaling-stroke;
    }
  }
  span,
  strong {
    border-radius: 6px;
    background: var(--frost);
    padding: 7px 3px;
  }
  div {
    font-size: 12px;
    color: var(--dim);
  }
  .branch {
    display: flex;
    flex-direction: column;
    &:nth-child(4) {
      flex-direction: column-reverse;
      svg {
        transform: scaleY(-1);
      }
    }
  }
  strong,
  .result,
  .target {
    grid-row: 1 / 3;
  }
  strong {
    grid-column: 3;
    color: var(--blue);
    font-weight: 600;
    background: var(--wash);
  }
  .result {
    grid-column: 4;
    svg {
      height: 12px;
    }
  }
  .target {
    grid-column: 5;
  }
}
@container (max-width: 372px) {
  .flow-grid {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto;
    gap: 6px;
    .source {
      grid-row: 1;
    }
    .branch,
    .result {
      display: block;
      svg {
        display: none;
      }
      &::after {
        content: ' ↓';
        color: var(--blue);
      }
    }
    .branch {
      grid-row: 2;
    }
    strong,
    .result,
    .target {
      grid-column: 1 / 3;
      grid-row: auto;
      justify-self: center;
      padding: 3px 10px;
    }
    strong {
      min-width: 70%;
    }
  }
}
</style>
