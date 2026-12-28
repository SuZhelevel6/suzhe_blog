<script setup lang="ts">
import LabFrame from '../../labs/LabFrame.vue'

defineProps<{ title: string; note: string }>()
defineEmits<{ reset: [] }>()
</script>

<template>
  <LabFrame :title="title" :note="note" class="book-lab">
    <template #actions><button type="button" @click="$emit('reset')">恢复初始值</button></template>
    <slot />
  </LabFrame>
</template>

<style lang="scss">
.suzhe-site .vp-doc .ai-lab.book-lab {
  font-family: var(--body-font);
  overflow-wrap: anywhere;
  .lab-title b {
    text-wrap: balance;
  }
  .lab-title,
  b,
  .lab-metrics {
    font-family: var(--sz-font);
  }
  button,
  select {
    font-family: var(--body-font);
  }
  select {
    appearance: auto;
    max-width: 100%;
  }
  .knobs {
    margin: 14px 0;
    display: grid;
    gap: 4px;
  }
  .sheet {
    padding: 14px 16px;
    border-radius: 10px;
    background: var(--panel);
    border: 1px solid var(--rule);
  }
  .duo {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin: 14px 0;
  }
  .logline {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: baseline;
    gap: 6px 12px;
    font-size: 14px;
    padding: 8px 0;
  }
  .logline + .logline {
    border-top: 1px solid var(--rule);
  }
  .muted,
  .hint {
    color: var(--dim);
    font-size: 13px;
  }
  .hint {
    margin-block: 10px;
  }
  .ok {
    color: var(--good);
  }
  .warn {
    color: var(--caution);
  }
  .accent {
    color: var(--blue);
  }
  .mono {
    font-family: ui-monospace, monospace;
    font-size: 13px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.7;
  }
  .lab-feedback,
  .lab-note {
    font-family: var(--body-font);
  }
  .meter {
    display: flex;
    align-items: stretch;
    height: 12px;
    border-radius: 3px;
    background: var(--soft);
    overflow: hidden;
  }
  .meter i {
    background: var(--accent);
    transition: width 0.18s;
  }
  .meter .positive {
    background: var(--good);
  }
  .meter .negative {
    background: var(--caution);
  }
  .field {
    min-width: 0;
    display: grid;
    gap: 6px;
    color: var(--dim);
    font-size: 14px;
  }
  .field input:not([type='range']),
  textarea {
    width: 100%;
    max-width: 100%;
    min-height: 44px;
    border-radius: 8px;
    border: 1px solid var(--rim);
    padding: 9px 12px;
    color: var(--ink);
    background: var(--panel);
    font-size: 15px;
    line-height: 1.6;
  }
  textarea {
    resize: vertical;
    font-family: ui-monospace, monospace;
    font-size: 14px;
  }
  .lab-row select {
    max-width: 100%;
  }
  .lab-check input {
    flex: none;
  }
  .lab-range {
    grid-template-columns: minmax(6.6em, auto) minmax(60px, 1fr) auto;
    font: inherit;
    font-size: 14px;
  }
  .lab-range output {
    min-width: 4em;
  }
  .lab-play {
    margin-bottom: 12px;
  }
  .lab-play button {
    flex: 0 1 auto;
    min-width: 0;
  }
  @container lab (max-width:480px) {
    .duo {
      grid-template-columns: minmax(0, 1fr);
    }
    .lab-range {
      font-size: 13px;
    }
    .lab-metrics b {
      font-family: var(--body-font);
      font-size: 15px;
    }
    .sheet {
      padding: 12px;
    }
    .lab-options button {
      padding-inline: 3px;
    }
  }
}
</style>
